import { EventEmitter } from 'events';

export interface EnvironmentalSensor {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  type: 'temperature' | 'humidity' | 'pressure' | 'airflow';
  reading: number;
  accuracy: number; // ±%
  lastUpdate: number;
}

export interface CoolingUnit {
  id: string;
  name: string;
  position: { x: number; y: number; z: number };
  type: 'crac' | 'inrow' | 'rear_door' | 'chiller';
  coolingCapacityBtu: number; // BTU/hr cooling
  airflowCfm: number; // Cubic feet per minute

  // Operational parameters
  currentBtu: number; // Current cooling output
  setPoint: number; // Target temperature (°F)
  deadBand: number; // ±°F from setpoint

  // Efficiency
  eer: number; // Energy Efficiency Ratio
  cop: number; // Coefficient of Performance

  // Status
  status: 'running' | 'standby' | 'alarm' | 'maintenance';
  efficiencyMode: 'economizer' | 'normal' | 'full';

  // Refrigerant monitoring
  suctionPressure: number;
  dischargePressure: number;
  refrigerantTemp: number;

  // Power consumption
  compressorKw: number;
  fanKw: number;
  totalKw: number;
}

export interface AirflowPattern {
  rackId: string;
  airflowDirection: 'front_to_back' | 'back_to_front' | 'side_to_side';
  supplyTemp: number; // Supply air temperature
  returnTemp: number; // Return air temperature
  temperatureDelta: number;
  cfm: number; // Airflow rate
  pressureDrop: number; // Pressure drop across rack
}

export interface ThermalZone {
  id: string;
  name: string;
  bounds: {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
  };
  sensors: string[]; // Sensor IDs
  coolingUnits: string[]; // Cooling unit IDs
  designCapacityBtu: number;
  currentLoadBtu: number;
  currentLoadPercent: number;
  status: 'normal' | 'warning' | 'critical';
}

export class ThermalEngine extends EventEmitter {
  private sensors: Map<string, EnvironmentalSensor> = new Map();
  private coolingUnits: Map<string, CoolingUnit> = new Map();
  private thermalZones: Map<string, ThermalZone> = new Map();

  // Atmospheric conditions
  private ambientTemp = 68; // °F
  private ambientHumidity = 45; // %

  // Constants
  private readonly CRITICAL_TEMP = 85; // °F
  private readonly WARNING_TEMP = 78; // °F
  private readonly DEW_POINT_LIMIT = 55; // °F

  constructor() {
    super();
    this.initializeBaseLineTemperatures();
  }

  private initializeBaseLineTemperatures() {
    // Set baseline temperatures for empty room
    this.ambientTemp = 68 + (Math.random() - 0.5) * 4;
  }

  // Sensor management
  addSensor(sensor: Omit<EnvironmentalSensor, 'lastUpdate'>): string {
    const id = sensor.id || `sensor-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const newSensor: EnvironmentalSensor = {
      ...sensor,
      id,
      lastUpdate: Date.now()
    };
    this.sensors.set(id, newSensor);
    this.emit('sensorAdded', newSensor);
    return id;
  }

  updateSensorReading(sensorId: string, reading: number): boolean {
    const sensor = this.sensors.get(sensorId);
    if (!sensor) return false;

    sensor.reading = reading;
    sensor.lastUpdate = Date.now();

    this.emit('sensorUpdated', { sensorId, reading });
    this.recalculateThermalBalance();
    return true;
  }

  removeSensor(sensorId: string): boolean {
    const sensor = this.sensors.get(sensorId);
    if (!sensor) return false;

    this.sensors.delete(sensorId);
    this.emit('sensorRemoved', { sensorId });
    this.recalculateThermalBalance();
    return true;
  }

  // Cooling unit management
  addCoolingUnit(spec: Omit<CoolingUnit, 'currentBtu' | 'totalKw'>): void {
    const id = spec.id || `cool-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const unit: CoolingUnit = {
      ...spec,
      id,
      currentBtu: 0,
      totalKw: spec.compressorKw + spec.fanKw
    };

    this.coolingUnits.set(id, unit);
    this.emit('coolingUnitAdded', unit);
    this.recalculateThermalBalance();
  }

  updateCoolingUnit(id: string, updates: Partial<CoolingUnit>): void {
    const unit = this.coolingUnits.get(id);
    if (!unit) return;

    Object.assign(unit, updates);
    unit.totalKw = unit.compressorKw + unit.fanKw;

    this.emit('coolingUnitUpdated', { unitId: id, updates });
    this.recalculateThermalBalance();
  }

  // Thermal zone management
  addThermalZone(spec: Omit<ThermalZone, 'currentLoadBtu' | 'currentLoadPercent' | 'status'>): void {
    const id = spec.id || `zone-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const zone: ThermalZone = {
      ...spec,
      id,
      currentLoadBtu: 0,
      currentLoadPercent: 0,
      status: 'normal'
    };

    this.thermalZones.set(id, zone);
    this.emit('zoneAdded', zone);
    this.recalculateThermalBalance();
  }

  // Core thermal calculation
  private recalculateThermalBalance(): void {
    // 1. Calculate heat generation from servers
    const heatLoad = this.calculateEquipmentHeatLoad();

    // 2. Calculate cooling capacity and current output
    const coolingOutput = this.calculateCoolingOutput();

    // 3. Determine if cooling can meet demand
    const coolingDeficit = heatLoad - coolingOutput.totalBtu;

    // 4. Calculate resulting temperatures
    const roomTemp = this.calculateRoomTemperature(heatLoad, coolingOutput);

    // 5. Update zone status
    this.updateZoneStatus(heatLoad, coolingOutput);

    // 6. Check for thermal issues
    this.checkThermalIssues(roomTemp, coolingDeficit);

    // 7. Emit thermal update event
    this.emit('thermalBalanceUpdated', {
      roomTemp,
      heatLoad,
      cooling: coolingOutput,
      deficit: coolingDeficit,
      zones: Array.from(this.thermalZones.values())
    });
  }

  private calculateEquipmentHeatLoad(): number {
    // This would typically integrate with inventory system
    // For simulation, we'll use a placeholder that can be updated
    const servers = Array.from(this.sensors.values()).filter(s => s.type === 'temperature');
    return servers.length * 5000; // 5000 BTU per server as baseline
  }

  private calculateCoolingOutput(): {
    totalBtu: number;
    cfM: number;
    kW: number;
    units: Array<{ id: string, btu: number, efficiency: number }>
  } {
    let totalBtu = 0;
    let totalCfm = 0;
    let totalKw = 0;
    const units: Array<{ id: string, btu: number, efficiency: number }> = [];

    for (const [id, unit] of this.coolingUnits) {
      if (unit.status !== 'running') continue;

      let effectiveBtu = unit.coolingCapacityBtu;
      let effectiveKw = unit.totalKw;

      // Apply efficiency mode modifier
      switch (unit.efficiencyMode) {
        case 'economizer':
          effectiveBtu *= 0.8;
          effectiveKw *= 0.5;
          break;
        case 'full':
          effectiveBtu *= 1.0;
          break;
        default:
          effectiveBtu *= 0.9;
      }

      totalBtu += effectiveBtu;
      totalCfm += unit.airflowCfm;
      totalKw += effectiveKw;

      units.push({
        id,
        btu: effectiveBtu,
        efficiency: effectiveBtu / (effectiveKw * 3412) // COP
      });
    }

    return {
      totalBtu,
      cfM: totalCfm,
      kW: totalKw,
      units
    };
  }

  private calculateRoomTemperature(heatLoad: number, cooling: ReturnType<typeof this.calculateCoolingOutput>): number {
    // Simplified heat transfer calculation
    // Delta T = Heat / (Mass Flow Rate * Specific Heat)

    const roomVolume = 50 * 50 * 10; // 50x50x10 ft room
    const airChangesPerHour = cooling.cfM > 0 ? (cooling.cfM * 60) / roomVolume : 1;
    const specificHeatAir = 0.24; // BTU/lb·°F
    const airDensity = 0.075; // lbs/ft³

    // Calculate if cooling can maintain temperature
    if (cooling.totalBtu >= heatLoad) {
      // Cooling can meet load, calculate supply temp
      const temperatureDrop = heatLoad / (cooling.cfM * specificHeatAir * airDensity * 60);
      return Math.max(this.ambientTemp, 65 + temperatureDrop);
    } else {
      // Cooling cannot meet load, temperature rises
      const excessHeat = heatLoad - cooling.totalBtu;
      const massFlowRate = cooling.cfM > 0 ? cooling.cfM * airDensity * 60 : roomVolume * airChangesPerHour * airDensity;
      const temperatureRise = excessHeat / (massFlowRate * specificHeatAir);
      return this.ambientTemp + temperatureRise;
    }
  }

  private updateZoneStatus(heatLoad: number, cooling: ReturnType<typeof this.calculateCoolingOutput>): void {
    for (const [zoneId, zone] of this.thermalZones) {
      zone.currentLoadBtu = heatLoad / this.thermalZones.size; // Simplified distribution
      zone.currentLoadPercent = (zone.currentLoadBtu / zone.designCapacityBtu) * 100;

      if (zone.currentLoadPercent > 100) {
        zone.status = 'critical';
      } else if (zone.currentLoadPercent > 85) {
        zone.status = 'warning';
      } else {
        zone.status = 'normal';
      }
    }
  }

  private checkThermalIssues(roomTemp: number, coolingDeficit: number): void {
    // Check for high temperature
    if (roomTemp >= this.CRITICAL_TEMP) {
      this.emit('criticalTemperature', {
        temp: roomTemp,
        threshold: this.CRITICAL_TEMP,
        coolingDeficit
      });
    } else if (roomTemp >= this.WARNING_TEMP) {
      this.emit('temperatureWarning', {
        temp: roomTemp,
        threshold: this.WARNING_TEMP,
        coolingDeficit
      });
    }

    // Check for cooling failure
    if (coolingDeficit > 50000) { // 50000 BTU deficit
      this.emit('coolingFailure', {
        deficit: coolingDeficit,
        message: `Cooling system cannot meet demand! Deficit: ${(coolingDeficit / 1000).toFixed(1)}k BTU/hr`
      });
    }

    // Check for thermal imbalance
    this.checkThermalImbalance();

    // Update dew point calculations
    this.updateDewPointCalculations(roomTemp);
  }

  private checkThermalImbalance(): void {
    const temps: Array<{ sensorId: string, temp: number, pos: string }> = [];

    for (const [id, sensor] of this.sensors) {
      if (sensor.type === 'temperature') {
        temps.push({
          sensorId: id,
          temp: sensor.reading,
          pos: `${sensor.position.x.toFixed(1)},${sensor.position.y.toFixed(1)},${sensor.position.z.toFixed(1)}`
        });
      }
    }

    if (temps.length < 2) return;

    const avgTemp = temps.reduce((sum, t) => sum + t.temp, 0) / temps.length;
    const maxDeviation = Math.max(...temps.map(t => Math.abs(t.temp - avgTemp)));

    if (maxDeviation > 15) { // 15°F variance
      this.emit('thermalImbalance', {
        avgTemp,
        maxDeviation,
        sensorCount: temps.length,
        hotspots: temps.filter(t => t.temp > avgTemp + 10)
      });
    }
  }

  private updateDewPointCalculations(roomTemp: number): void {
    // Simplified dew point calculation
    const dewPoint = this.ambientTemp - ((100 - this.ambientHumidity) / 5);

    if (dewPoint > this.DEW_POINT_LIMIT) {
      this.emit('condensationRisk', {
        dewPoint,
        humidity: this.ambientHumidity,
        message: `Condensation risk! Dew point is ${dewPoint.toFixed(1)}°F`
      });
    }
  }

  // Simulate ambient temperature changes
  simulateAmbientVariation(): void {
    // Daily temperature variation
    const hour = new Date().getHours();
    const dailyVariation = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 10; // ±10°F daily
    this.ambientTemp = 68 + dailyVariation + (Math.random() - 0.5) * 2;

    // Seasonal variation
    const month = new Date().getMonth();
    const seasonalVariation = Math.sin((month / 12) * Math.PI * 2) * 20; // ±20°F seasonal
    this.ambientTemp += seasonalVariation;

    // Humidity changes with temperature
    this.ambientHumidity = 45 + (68 - this.ambientTemp) * 0.5 + (Math.random() - 0.5) * 5;
    this.ambientHumidity = Math.max(30, Math.min(70, this.ambientHumidity));

    this.emit('ambientChanged', {
      temperature: this.ambientTemp,
      humidity: this.ambientHumidity
    });

    this.recalculateThermalBalance();
  }

  // Public getters
  getSensor(id: string): EnvironmentalSensor | undefined {
    return this.sensors.get(id);
  }

  getCoolingUnit(id: string): CoolingUnit | undefined {
    return this.coolingUnits.get(id);
  }

  getZone(id: string): ThermalZone | undefined {
    return this.thermalZones.get(id);
  }

  getSensors(): EnvironmentalSensor[] {
    return Array.from(this.sensors.values());
  }

  getCoolingUnits(): CoolingUnit[] {
    return Array.from(this.coolingUnits.values());
  }

  getZones(): ThermalZone[] {
    return Array.from(this.thermalZones.values());
  }

  getRoomTemperature(): number {
    // Calculate current room temperature
    return this.calculateRoomTemperature(
      this.calculateEquipmentHeatLoad(),
      this.calculateCoolingOutput()
    );
  }
}

// Export singleton
export const thermalEngine = new ThermalEngine();