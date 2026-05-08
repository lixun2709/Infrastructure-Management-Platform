import { useEffect, useState } from 'react';
import { EnhancedScene } from './components/world/EnhancedScene';
import { useInfrastructureStore } from './store/useCompleteStore';
import { HARDWARE_CATALOG } from './physics/HardwareCatalogEnhanced';
import { powerGrid, PowerComponent } from './physics/PowerGrid';
import { thermalEngine } from './physics/ThermalEngine';

export default function App() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedHardware, setSelectedHardware] = useState<string>('COMPUTE_1U');

  // Test scenario: Build mini datacenter
  const initializeDatacenter = () => {
    // Create utility infrastructure
    powerGrid.addComponent({
      type: 'utility_feed',
      name: 'Utility Source A',
      parentId: null,
      voltage: 480,
      phase: 3,
      amperage: 400,
      capacityKw: 332.8,
      batteryCapacityKwh: null,
      efficiency: 0.98,
      breakerRating: 600,
      tripCurve: 'medium'
    });

    // Add UPS
    const ups = powerGrid.addComponent({
      type: 'ups',
      name: 'UPS System 1',
      parentId: 'utility-main', // First utility feed gets auto-assigned ID
      voltage: 480,
      phase: 3,
      amperage: 200,
      capacityKw: 166.4,
      batteryCapacityKwh: 500, // 500 kWh battery
      efficiency: 0.95,
      breakerRating: 300,
      tripCurve: 'medium'
    });

    // Add branch panel
    const panel = powerGrid.addComponent({
      type: 'branch_panel',
      name: 'Branch Panel Row A',
      parentId: ups.id,
      voltage: 208,
      phase: 3,
      amperage: 200,
      capacityKw: 72.2,
      batteryCapacityKwh: null,
      efficiency: 0.98,
      breakerRating: 200,
      tripCurve: 'fast'
    });

    // Create rack with configuration
    powerGrid.addComponent({
      type: 'rack_pdu',
      name: 'Rack A PDU',
      parentId: panel.id,
      voltage: 208,
      phase: 3,
      amperage: 80,
      capacityKw: 28.8,
      batteryCapacityKwh: null,
      efficiency: 0.92,
      breakerRating: 80,
      tripCurve: 'fast'
    });

    // Initialize thermal zones
    thermalEngine.addThermalZone({
      id: 'zone-a',
      name: 'Hot Aisle A',
      bounds: {
        min: { x: 0, y: 0, z: 0 },
        max: { x: 20, y: 10, z: 30 }
      },
      sensors: [],
      coolingUnits: [],
      designCapacityBtu: 500000
    });

    // Set initialized
    setIsInitialized(true);
  };

  // Add sample hardware to datacenter
  const addTestHardware = async (hardwareType: string) => {
    const hardwareKey = hardwareType as keyof typeof HARDWARE_CATALOG;
    const spec = HARDWARE_CATALOG[hardwareKey];

    if (!spec) {
      alert(`Unknown hardware: ${hardwareType} check console`);
      return;
    }

    const store = useInfrastructureStore.getState();

    // Auto-rack it
    const rackId = 'rack-1';
    const rack = store.racks.get(rackId);

    if (!rack) {
      // Create rack if doesn't exist
      const newRack: Omit<EnhancedRack, 'nodes'> = {
        id: rackId,
        position: { x: 0, y: 0, z: 0 },
        model: 'Rack-42U',
        weightCapacityLbs: 2500,
        currentWeightLbs: 0,
        pdus: [{
          id: 'pdu-1',
          totalCapacityKw: 15,
          currentLoadKw: 0,
          phaseBalance: { a: 0, b: 0, c: 0 }
        }],
        topOfRackSwitch: 'switch-1',
        airflowDirection: 'frontToBack',
        temperature: 68
      };

      store.racks.set(rackId, { ...newRack, nodes: [] });
    }

    const nodeId = store.addNode({
      catalogKey: hardwareKey,
      name: `${spec.manufacturer} ${spec.model}`,
      position: { x: Math.random() * 20 - 10, y: 0, z: Math.random() * 20 - 10 }
    });

    if (nodeId) {
      store.rackNode(nodeId, rackId, 1); // Rack at U1
    }
  };

  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <button
          onClick={initializeDatacenter}
          className="bg-gradient-to-r from-purple-600 to-blue-600 px-8 py-4 rounded-lg text-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all"
        >
          🚀 Initialize Enhanced Datacenter
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-slate-900 text-white flex flex-col">
      {/* Header with power stats */}
      <div className="bg-slate-800 border-b border-slate-700 px-6 py-3 flex items-center justify-between min-h-[80px]">
        <div className="flex items-center gap-6">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
            Infra-Tycoon Enhanced v2.0
          </h1>

          {/* Power Summary */}
          <div className="flex gap-8 text-sm">
            <div>
              <span className="text-slate-400">Total Load:</span>
              <span className="ml-2 font-mono">
                {useInfrastructureStore(state => state.powerGrid.getTotalLoad()).toFixed(1)} kW
              </span>
            </div>
            <div>
              <span className="text-slate-400">Status:</span>
              <span className="ml-2 text-green-400 font-bold">NOMINAL</span>
            </div>
            <div>
              <span className="text-slate-400">Grid:</span>
              <span className="ml-2 text-green-400">ONLINE</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex gap-4">
          <Button onClick={simulateGridOutage} variant="danger">
            ⚡ Simulate Outage
          </Button>
          <Button onClick={testThermal} variant="warning">
            🌡️ Thermal Event
          </Button>
          <Button onClick={resetSystem} variant="secondary">
            🔄 Reset System
          </Button>
        </div>
      </div>

      {/* Layout: Sidebar + Scene */}
      <div className="flex-1 flex">
        {/* Hardware addon panel */}
        {sidebarOpen && (
          <div className="w-80 bg-slate-800 border-r border-slate-700 p-4 overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4 text-blue-400">Hardware Catalog</h2>

            {/* Category filter */}
            <div className="space-y-2 mb-6">
              {Object.keys(HARDWARE_CATALOG).map(key => {
                const spec = HARDWARE_CATALOG[key as keyof typeof HARDWARE_CATALOG];
                return (
                  <button
                    key={key}
                    onClick={() => setSelectedHardware(key)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedHardware === key
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                    }`}
                  >
                    <div className="font-semibold">{spec.manufacturer} {spec.model}</div>
                    <div className="text-xs text-slate-400">
                      {spec.uHeight}U | {spec.power.typicalWattage}W | ${spec.cost.purchasePrice.toLocaleString()}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Add button */}
            <button
              onClick={() => addTestHardware(selectedHardware)}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all"
            >
              Add {HARDWARE_CATALOG[selectedHardware as keyof typeof HARDWARE_CATALOG].manufacturer} {HARDWARE_CATALOG[selectedHardware as keyof typeof HARDWARE_CATALOG].model}
            </button>
          </div>
        )}

        {/* Main 3D view */}
        <div className="flex-1 relative">
          <EnhancedScene />

          {/* Sidebar toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="absolute top-4 left-4 bg-slate-800 hover:bg-slate-700 text-white px-3 py-2 rounded-lg transition-colors z-10"
          >
            {sidebarOpen ? '←' : '→'}
          </button>
        </div>
      </div>

      {/* Footer with status */}
      <div className="bg-slate-800 border-t border-slate-700 px-6 py-2 text-sm flex justify-between items-center min-h-[40px]">
        <div className="flex gap-6">
          <div>Nodes: {useInfrastructureStore(state => state.nodes.size)}</div>
          <div>Racks: {useInfrastructureStore(state => state.racks.size)}</div>
          <div>Physics Engines: 2 Active</div>
        </div>
        <div className="text-green-400">
          All Systems Operational
        </div>
      </div>
    </div>
  );
}

// Simple button component
function Button({ children, onClick, variant = 'primary' }: {
  children: React.ReactNode;
  onClick: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'warning';
}) {
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700',
    secondary: 'bg-slate-600 hover:bg-slate-700',
    danger: 'bg-red-600 hover:bg-red-700',
    warning: 'bg-amber-600 hover:bg-amber-700'
  };

  return (
    <button
      onClick={onClick}
      className={`${variants[variant]} text-white px-4 py-2 rounded-lg font-medium transition-colors`}
    >
      {children}
    </button>
  );
}

// Test functions
function simulateGridOutage() {
  powerGrid.simulateGridEvent();
  alert('Grid outage simulated! UPS systems activated.');
}

function testThermal() {
  thermalEngine.simulateAmbientVariation();
  alert('Thermal event simulated! Check room temperature readings.');
}

function resetSystem() {
  location.reload();
}
