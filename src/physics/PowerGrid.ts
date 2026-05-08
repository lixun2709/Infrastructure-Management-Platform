import { EventEmitter } from 'events';

export interface PowerComponent {
  id: string;
  type: 'utility_feed' | 'ups' | 'branch_panel' | 'pdu' | 'rack_pdu' | 'server_psu';
  name: string;
  parentId: string | null;

  // Electrical specifications
  voltage: number; // Volts (480, 208, 230, 120)
  phase: 1 | 3; // Single or three phase
  amperage: number; // Amps

  // Capacity and load
  capacityKw: number; // Maximum kW
  currentKw: number; // Current load kW
  loadPercent: number; // Percentage load

  // Status
  status: 'normal' | 'overloaded' | 'tripped' | 'bypass' | 'battery' | 'maintenance';
  isTripped: boolean;
  lastTripTime: number | null;

  // For UPS
  batteryCapacityKwh: number | null;
  remainingBatteryMin: number | null;
  batteryHealth: number; // 0-100%

  // Efficiency
  efficiency: number; // 0.85-0.99
  powerFactor: number; // 0.7-1.0

  // Protection
  breakerRating: number;
  tripCurve: 'fast' | 'medium' | 'slow';

  // Measurements
  lastMeasurement: {
    voltage: number;
    current: number;
    power: number;
    temperature: number;
    timestamp: number;
  } | null;
}

export interface PowerMeasurement {
  voltage: number;
  current: number;
  power: number;
  powerFactor: number;
  frequency: number;
  thd: number; // Total Harmonic Distortion
  timestamp: number;
}

export class PowerGrid extends EventEmitter {
  private components: Map<string, PowerComponent> = new Map();
  private utilityFeedActive = true;
  private gridStability = 0.999;

  // Grid power quality
  private voltage = 480; // 480V three-phase
  private frequency = 60;
  private utilityOutages: Array<{start: number, duration: number}> = [];

  // Simulation constants
  private readonly TRIP_LOCKOUT_MS = 30000; // 30 seconds
  private readonly BATTERY_DRAIN_RATE = 0.1; // kW per minute per kW load

  constructor() {
    super();
    this.initializeGrid();
  }

  private initializeGrid() {
    // Create main utility feed
    this.addComponent({
      id: 'utility-main',
      type: 'utility_feed',
      name: 'Main Utility Feed',
      parentId: null,
      voltage: 480,
      phase: 3,
      amperage: 2000,
      capacityKw: 1664, // 480V * 2000A * sqrt(3) / 1000
      currentKw: 0,
      loadPercent: 0,
      status: 'normal',
      isTripped: false,
      lastTripTime: null,
      batteryCapacityKwh: null,
      remainingBatteryMin: null,
      batteryHealth: 100,
      efficiency: 0.98,
      powerFactor: 0.95,
      breakerRating: 2000,
      tripCurve: 'slow',
      lastMeasurement: null
    });
  }

  addComponent(spec: Omit<PowerComponent, 'currentKw' | 'loadPercent' | 'isTripped' | 'lastTripTime'>): PowerComponent {
    const id = spec.id || `pwr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const component: PowerComponent = {
      ...spec,
      id,
      currentKw: 0,
      loadPercent: 0,
      isTripped: false,
      lastTripTime: null
    };

    this.components.set(id, component);
    this.recalculatePowerFlow();
    this.emit('componentAdded', component);
    return component;
  }

  removeComponent(id: string): boolean {
    const comp = this.components.get(id);
    if (!comp) return false;

    // Remove all children first
    for (const [childId, child] of this.components) {
      if (child.parentId === id) {
        this.removeComponent(childId);
      }
    }

    this.components.delete(id);
    this.emit('componentRemoved', { id, parentId: comp.parentId });
    return true;
  }

  private recalculatePowerFlow(): void {
    // Bottom-up power flow calculation
    const updatedComponents = new Map(this.components);

    // Helper to calculate load for a component
    const calculateLoad = (compId: string): number => {
      const comp = updatedComponents.get(compId);
      if (!comp) return 0;

      // Sum children's loads
      let totalLoad = 0;
      for (const [childId, child] of updatedComponents) {
        if (child.parentId === compId) {
          const childLoad = calculateLoad(childId);
          // Apply efficiency loss
          const adjustedLoad = childLoad / child.efficiency;
          totalLoad += adjustedLoad;
          // Update child's calculated load
          const childComp = updatedComponents.get(childId);
          if (childComp) {
            childComp.currentKw = childLoad;
            childComp.loadPercent = (childLoad / childComp.capacityKw) * 100;
          }
        }
      }

      // Add self-consumption for UPS
      if (comp.type === 'ups') {
        totalLoad += comp.efficiency > 0 ? 0.05 * totalLoad : 0.05;
      }

      return totalLoad;
    };

    // Start from utility feeds
    const utilityFeeds = Array.from(updatedComponents.values())
      .filter(c => c.type === 'utility_feed');

    for (const feed of utilityFeeds) {
      const totalLoad = calculateLoad(feed.id);
      feed.currentKw = totalLoad;
      feed.loadPercent = (totalLoad / feed.capacityKw) * 100;
    }

    // Update all components
    this.components = updatedComponents;

    // Check for overloads and potential trips
    this.checkProtectionSystems();

    // Update UPS battery status if on battery
    this.updateUPSStatus();

    // Emit power flow updated event
    this.emit('powerFlowUpdated', {
      totalLoad: this.getTotalLoad(),
      components: Array.from(this.components.values())
    });
  }

  private checkProtectionSystems(): void {
    const now = Date.now();

    for (const [id, comp] of this.components) {
      if (comp.loadPercent > 100 && !comp.isTripped) {
        // Calculate trip probability based on overload amount
        const overloadPercent = comp.loadPercent - 100;
        const tripProbability = Math.min(0.95, Math.pow(overloadPercent / 25, 2));

        if (Math.random() < tripProbability) {
          this.tripBreaker(id, 'thermal_overload');
        }
      }

      // Check if we can reset after lockout period
      if (comp.isTripped && comp.lastTripTime &&
          (now - comp.lastTripTime) > this.TRIP_LOCKOUT_MS) {
        // Auto-reset some types
        if (comp.type === 'rack_pdu' || comp.type === 'server_psu') {
          this.resetBreaker(id);
        }
      }
    }
  }

  private updateUPSStatus(): void {
    if (this.utilityFeedActive) return;

    for (const [id, ups] of this.components) {
      if (ups.type === 'ups' && ups.remainingBatteryMin !== null) {
        // Calculate battery drain based on load
        const drainRate = (ups.currentKw / ups.capacityKw) * this.BATTERY_DRAIN_RATE;
        ups.remainingBatteryMin = Math.max(0, ups.remainingBatteryMin - drainRate);

        if (ups.remainingBatteryMin === 0) {
          // Battery depleted, trip the UPS
          this.tripBreaker(id, 'battery_depleted');
        }
      }
    }
  }

  tripBreaker(breakerId: string, reason: string): void {
    const breaker = this.components.get(breakerId);
    if (!breaker || breaker.isTripped) return;

    // Trip the breaker
    breaker.isTripped = true;
    breaker.status = 'tripped';
    breaker.lastTripTime = Date.now();

    // Trip all downstream components
    for (const [id, comp] of this.components) {
      if (comp.parentId === breakerId) {
        this.tripBreaker(id, 'upstream_trip');
      }
    }

    this.emit('breakerTripped', {
      component: breaker,
      reason,
      affectedCount: this.getDownstreamComponentCount(breakerId)
    });

    this.recalculatePowerFlow();
  }

  resetBreaker(breakerId: string): boolean {
    const breaker = this.components.get(breakerId);
    if (!breaker || !breaker.isTripped) return false;

    const now = Date.now();
    const timeSinceTrip = now - (breaker.lastTripTime || 0);

    // Check lockout period
    if (timeSinceTrip < this.TRIP_LOCKOUT_MS) {
      this.emit('resetFailed', {
        component: breaker,
        remainingTime: this.TRIP_LOCKOUT_MS - timeSinceTrip
      });
      return false;
    }

    // Reset the breaker
    breaker.isTripped = false;
    breaker.status = 'normal';
    breaker.lastTripTime = null;

    // Try to restore power to children sequentially
    this.restorePowerSequentially(breakerId);

    this.emit('breakerReset', { component: breaker });
    this.recalculatePowerFlow();
    return true;
  }

  private restorePowerSequentially(parentId: string): void {
    const children = Array.from(this.components.values())
      .filter(c => c.parentId === parentId && c.isTripped);

    // Restore in order of priority
    children.sort((a, b) => {
      // UPS first, then critical systems
      if (a.type === 'ups') return -1;
      if (b.type === 'ups') return 1;
      return 0;
    });

    children.forEach((child, index) => {
      setTimeout(() => {
        if (this.canRestorePower(child.id)) {
          child.isTripped = false;
          child.status = 'normal';
          this.restorePowerSequentially(child.id);
        }
      }, index * 2000); // 2 second stagger
    });
  }

  private canRestorePower(componentId: string): boolean {
    const comp = this.components.get(componentId);
    if (!comp) return false;

    // Check if parent is powered
    if (comp.parentId) {
      const parent = this.components.get(comp.parentId);
      if (!parent || parent.isTripped) return false;
    }

    // Check if load is still above capacity
    return comp.loadPercent <= 100;
  }

  private getDownstreamComponentCount(componentId: string): number {
    let count = 0;
    for (const [id, comp] of this.components) {
      if (comp.parentId === componentId) {
        count += 1 + this.getDownstreamComponentCount(id);
      }
    }
    return count;
  }

  getTotalLoad(): number {
    return Array.from(this.components.values())
      .filter(c => c.type === 'utility_feed')
      .reduce((sum, feed) => sum + feed.currentKw, 0);
  }

  getComponentPath(componentId: string): PowerComponent[] {
    const path: PowerComponent[] = [];
    let current = this.components.get(componentId);

    while (current && current.parentId) {
      const parent = this.components.get(current.parentId);
      if (!parent) break;
      path.unshift(parent);
      current = parent;
    }

    return path;
  }

  isPowered(componentId: string): boolean {
    const comp = this.components.get(componentId);
    if (!comp) return false;
    if (comp.isTripped) return false;

    // Check entire power path
    const path = this.getComponentPath(componentId);
    return path.every(p => !p.isTripped);
  }

  simulateGridEvent(): void {
    const event = Math.random();

    if (event < 0.05 && this.utilityFeedActive) {
      // Grid outage (5% chance)
      this.utilityFeedActive = false;
      this.gridStability = 0.1;

      // Switch UPS to battery
      for (const [id, ups] of this.components) {
        if (ups.type === 'ups') {
          ups.status = 'battery';
          ups.remainingBatteryMin = (ups.batteryCapacityKwh || 0) / Math.max(1, ups.currentKw);
        }
      }

      this.emit('gridOutage');

    } else if (event > 0.98 && !this.utilityFeedActive) {
      // Grid restoration (2% chance when down)
      this.utilityFeedActive = true;
      this.gridStability = 0.999;

      // Return UPS to normal
      for (const [id, ups] of this.components) {
        if (ups.type === 'ups') {
          ups.status = 'normal';
        }
      }

      this.emit('gridRestored');
    }

    this.recalculatePowerFlow();
  }

  getComponent(id: string): PowerComponent | undefined {
    return this.components.get(id);
  }

  getAllComponents(): PowerComponent[] {
    return Array.from(this.components.values());
  }

  getComponentsByType(type: PowerComponent['type']): PowerComponent[] {
    return Array.from(this.components.values()).filter(c => c.type === type);
  }
}

// Export singleton
export const powerGrid = new PowerGrid();