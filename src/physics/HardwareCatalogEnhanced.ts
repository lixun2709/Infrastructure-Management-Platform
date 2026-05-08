export type HardwareTier = 'entry' | 'enterprise' | 'carrier'
export type PowerInput = '110v' | '120v' | '208v' | '230v' | '480v' | 'dual'
export type NetworkSpeed = '1g' | '10g' | '25g' | '40g' | '100g' | '400g'

export interface HardwareCatalogSpec {
  // Basic specs
  manufacturer: string
  model: string
  partNumber: string
  uHeight: number                  // Rack units
  weightLbs: number                 // Weight in pounds
  dimensions: {                     // Inches
    width: number
    depth: number
    height: number
  }

  // Power specifications
  power: {
    type: PowerInput
    redundancy: 'none' | '1+1' | '2+1' | 'n+n'
    typicalWattage: number
    maxWattage: number
    btuIdle: number
    btuMax: number
    electricLoad: number           // Amps at 208V
  }

  // Application tiering
  tier: HardwareTier
  useCase: string
  bestFor: string[]               // Workloads this excels at

  // Performance specs
  performance: {
    cpu?: {                       // For compute nodes
      sockets: number
      cores: number
      baseGHz: number
      boostGHz: number
      tdpW: number
    }
    ram?: {                       // Memory specs
      dimmSlots: number
      maxGb: number
      type: string               // DDR4, DDR5, etc
    }
    storage?: {                   // For storage nodes
      bays: number
      type: '2.5' | '3.5'         // Drive bay form factor
      maxTb: number
      protocol: 'SAS' | 'SATA' | 'NVMe' | 'mixed'
    }
    network?: {                   // Embedded network ports
      basePorts: number
      speeds: NetworkSpeed[]
      pcieSlots: number
    }
  }

  // Networking ports (physical connectors)
  networkPorts: {
    ethernet: {                   // RJ45/Copper ports
      count: number
      speed: NetworkSpeed
      poe: boolean
    }
    sfpPlus?: {                   // SFP+ fiber ports
      count: number
      speed: '10g' | '25g' | '40g'
    }
    qsfpPlus?: {                  // QSFP+ for spine switches
      count: number
      speed: '40g' | '100g' | '400g'
    }
    mgmtPort: boolean
  }

  // Storage connectivity
  storagePorts?: {
    fc?: {                       // Fiber Channel
      count: number
      speed: '16gb' | '32gb' | '64gb'
    }
    sas?: {                      // SAS expansion
      count: number
      speed: '12gb' | '24gb'
    }
    nvmeof?: number              // NVMe-oF ports
  }

  // Environmental requirements
  environmental: {
    minTempC: number
    maxTempC: number
    minHumidity: number
    maxHumidity: number
    altitudeLimitM: number
    frontClearanceMm: number
    rearClearanceMm: number
  }

  // Compliance and certifications
  certifications: {
    safety: string[]             // UL, CE, etc
    network: string[]            // NEBS, FCC
    efficiency: string[]         // 80+, ENERGY STAR
  }

  // Operational specs
  operational: {
    mtbfHours: number            // Mean Time Between Failures
    mttrHours: number            // Mean Time To Repair
    soundDb: number              // Acoustic noise
    shockGs: number              // Shock rating
  }

  // Financial metrics
  cost: {
    purchasePrice: number
    annualMaintenance: number    // Support contract
    powerCostPerYear40C: number // At 40% capacity
    fiveYearTCO: number
  }
}

// Hardware catalog organized by type
export const HARDWARE_CATALOG = {
  // ==== COMPUTE SYSTEMS ==== //------------------------------------------------------------------------
  // Compute / Application Servers
  COMPUTE_1U_DUAL_GOLD: {
    manufacturer: 'Dell',
    model: 'PowerEdge R650',
    partNumber: 'R650-2G-32R',
    uHeight: 1,
    weightLbs: 47,
    dimensions: { width: 19, depth: 30, height: 1.75 },
    power: {
      type: 'dual',
      redundancy: '1+1',
      typicalWattage: 450,
      maxWattage: 850,
      btuIdle: 1537,
      btuMax: 2905,
      electricLoad: 4.1
    },
    tier: 'enterprise',
    useCase: 'General purpose virtualization host',
    bestFor: ['Virtualization', 'Containers', 'Web Apps'],
    performance: {
      cpu: {
        sockets: 2,
        cores: 32,
        baseGHz: 2.0,
        boostGHz: 3.8,
        tdpW: 185
      },
      ram: {
        dimmSlots: 32,
        maxGb: 2048,
        type: 'DDR4'
      },
      network: {
        basePorts: 4,
        speeds: ['1g', '10g'],
        pcieSlots: 4
      }
    },
    networkPorts: {
      ethernet: { count: 4, speed: '10g', poe: false },
      mgmtPort: true
    },
    environmental: {
      minTempC: 10,
      maxTempC: 35,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 3000,
      frontClearanceMm: 600,
      rearClearanceMm: 600
    },
    certifications: {
      safety: ['UL', 'CE', 'FCC'],
      network: ['NEBS'],
      efficiency: ['80+ Gold']
    },
    operational: {
      mtbfHours: 876000,
      mttrHours: 2,
      soundDb: 35,
      shockGs: 30
    },
    cost: {
      purchasePrice: 8500,
      annualMaintenance: 1700,
      powerCostPerYear40C: 2100,
      fiveYearTCO: 28700
    }
  },

  COMPUTE_2U_QUAD_GPU: {
    manufacturer: 'HPE',
    model: 'ProLiant DL380 Gen11',
    partNumber: 'P56946-B21',
    uHeight: 2,
    weightLbs: 89,
    dimensions: { width: 19, depth: 30.5, height: 3.5 },
    power: {
      type: 'dual',
      redundancy: '2+2',
      typicalWattage: 3200,
      maxWattage: 5800,
      btuIdle: 10912,
      btuMax: 19832,
      electricLoad: 27.9
    },
    tier: 'carrier',
    useCase: 'AI/ML training and inference',
    bestFor: ['AI Training', 'GPU Rendering', 'HPC'],
    performance: {
      cpu: {
        sockets: 2,
        cores: 64,
        baseGHz: 2.4,
        boostGHz: 4.1,
        tdpW: 270
      },
      ram: {
        dimmSlots: 32,
        maxGb: 4096,
        type: 'DDR5'
      },
      network: {
        basePorts: 2,
        speeds: ['10g', '25g'],
        pcieSlots: 8
      }
    },
    networkPorts: {
      ethernet: { count: 2, speed: '25g', poe: false },
      sfpPlus: { count: 4, speed: '10g' },
      mgmtPort: true
    },
    environmental: {
      minTempC: 10,
      maxTempC: 30,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 2000,
      frontClearanceMm: 750,
      rearClearanceMm: 750
    },
    certifications: {
      safety: ['UL', 'CE', 'FCC'],
      network: ['NEBS'],
      efficiency: ['80+ Titanium']
    },
    operational: {
      mtbfHours: 438000,
      mttrHours: 4,
      soundDb: 45,
      shockGs: 25
    },
    cost: {
      purchasePrice: 52000,
      annualMaintenance: 7800,
      powerCostPerYear40C: 11200,
      fiveYearTCO: 101800
    }
  },

  // Blade Chassis
  BLADE_CHASSIS_10U: {
    manufacturer: 'Cisco',
    model: 'UCS 5108 Blade Chassis',
    partNumber: 'UCSC-C240-M5SN',
    uHeight: 10,
    weightLbs: 22,
    dimensions: { width: 17.5, depth: 30, height: 17.5 },
    power: {
      type: 'dual',
      redundancy: '4+4',
      typicalWattage: 800,
      maxWattage: 5000,
      btuIdle: 2737,
      btuMax: 17100,
      electricLoad: 24.1
    },
    tier: 'carrier',
    useCase: 'High-density compute consolidation',
    bestFor: ['Cloud Infrastructure', 'Private Cloud'],
    performance: {
      network: {
        basePorts: 8,
        speeds: ['10g', '40g'],
        pcieSlots: 0
      }
    },
    networkPorts: {
      ethernet: { count: 8, speed: '10g', poe: false },
      qsfpPlus: { count: 2, speed: '40g', speed: undefined },
      mgmtPort: true
    },
    environmental: {
      minTempC: 10,
      maxTempC: 35,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 3000,
      frontClearanceMm: 600,
      rearClearanceMm: 600
    },
    certifications: {
      safety: ['UL', 'CE'],
      network: ['NEBS'],
      efficiency: []
    },
    operational: {
      mtbfHours: 1000000,
      mttrHours: 1,
      soundDb: 40,
      shockGs: 35
    },
    cost: {
      purchasePrice: 12000,
      annualMaintenance: 2400,
      powerCostPerYear40C: 8600,
      fiveYearTCO: 43400
    },
    bladeServers: {
      capacity: 8,
      supportedTypes: ['B200_M5', 'B480_M5'],
      powerPerBlade: 350
    }
  },

  // ==== STORAGE SYSTEMS ==== //
  // All-Flash Array
  AF_ARRAY_2U: {
    manufacturer: 'Pure Storage',
    model: 'FlashArray//C40',
    partNumber: 'FA-C40',
    uHeight: 2,
    weightLbs: 65,
    dimensions: { width: 19, depth: 29, height: 3.5 },
    power: {
      type: 'dual',
      redundancy: '1+1',
      typicalWattage: 850,
      maxWattage: 1200,
      btuIdle: 2905,
      btuMax: 4100,
      electricLoad: 5.8
    },
    tier: 'enterprise',
    useCase: 'Low-latency primary storage',
    bestFor: ['Database', 'Virtualization'],
    performance: {
      storage: {
        bays: 24,
        type: '2.5',
        maxTb: 184,
        protocol: 'NVMe'
      },
      network: {
        basePorts: 4,
        speeds: ['10g', '25g'],
        pcieSlots: 2
      }
    },
    networkPorts: {
      ethernet: { count: 4, speed: '25g', poe: false },
      mgmtPort: true
    },
    storagePorts: {
      fc: { count: 8, speed: '32gb' }
    },
    environmental: {
      minTempC: 10,
      maxTempC: 35,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 3000,
      frontClearanceMm: 600,
      rearClearanceMm: 800
    },
    certifications: {
      safety: ['UL', 'CE', 'FCC'],
      network: ['NEBS'],
      efficiency: ['Energy Star']
    },
    operational: {
      mtbfHours: 1200000,
      mttrHours: 0.5,
      soundDb: 42,
      shockGs: 40
    },
    cost: {
      purchasePrice: 125000,
      annualMaintenance: 25000,
      powerCostPerYear40C: 2900,
      fiveYearTCO: 258000
    }
  },

  // Unified Storage
  UNIFIED_ARRAY_4U: {
    manufacturer: 'NetApp',
    model: 'AFF A400',
    partNumber: 'AFF-A400-1260-001',
    uHeight: 4,
    weightLbs: 220,
    dimensions: { width: 19, depth: 30, height: 7 },
    power: {
      type: 'dual',
      redundancy: '1+1',
      typicalWattage: 1200,
      maxWattage: 1800,
      btuIdle: 4100,
      btuMax: 6145,
      electricLoad: 8.7
    },
    tier: 'carrier',
    useCase: 'Unified NAS/SAN with tiering',
    bestFor: ['Multi-Protocol', 'Tiering'],
    performance: {
      storage: {
        bays: 48,
        type: '2.5',
        maxTb: 1200,
        protocol: 'mixed'
      },
      network: {
        basePorts: 4,
        speeds: ['25g', '40g'],
        pcieSlots: 4
      }
    },
    networkPorts: {
      ethernet: { count: 4, speed: '40g', poe: false },
      mgmtPort: true
    },
    storagePorts: {
      fc: { count: 8, speed: '32gb' },
      sas: { count: 4, speed: '24gb' }
    },
    environmental: {
      minTempC: 10,
      maxTempC: 40,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 4000,
      frontClearanceMm: 600,
      rearClearanceMm: 800
    },
    certifications: {
      safety: ['UL', 'CE'],
      network: ['NEBS'],
      efficiency: ['80+ Gold']
    },
    operational: {
      mtbfHours: 1000000,
      mttrHours: 1,
      soundDb: 45,
      shockGs: 35
    },
    cost: {
      purchasePrice: 245000,
      annualMaintenance: 49000,
      powerCostPerYear40C: 4100,
      fiveYearTCO: 490000
    }
  },

  // Object Scale-Out
  OBJECT_STORAGE_2U: {
    manufacturer: 'Scality',
    model: 'RING Object',
    partNumber: 'RING-XL',
    uHeight: 2,
    weightLbs: 75,
    dimensions: { width: 19, depth: 36, height: 3.5 },
    power: {
      type: 'dual',
      redundancy: '1+1',
      typicalWattage: 680,
      maxWattage: 950,
      btuIdle: 2322,
      btuMax: 3250,
      electricLoad: 4.6
    },
    tier: 'enterprise',
    useCase: 'Web-scale object storage',
    bestFor: ['Archive', 'CDN', 'S3'],
    performance: {
      storage: {
        bays: 18,
        type: '3.5',
        maxTb: 360,
        protocol: 'SATA'
      },
      network: {
        basePorts: 2,
        speeds: ['10g', '25g'],
        pcieSlots: 2
      }
    },
    networkPorts: {
      ethernet: { count: 2, speed: '10g', poe: false },
      mgmtPort: true
    },
    environmental: {
      minTempC: 5,
      maxTempC: 35,
      minHumidity: 20,
      maxHumidity: 80,
      altitudeLimitM: 4000,
      frontClearanceMm: 600,
      rearClearanceMm: 600
    },
    certifications: {
      safety: ['UL', 'CE'],
      network: ['NEBS'],
      efficiency: []
    },
    operational: {
      mtbfHours: 876000,
      mttrHours: 0.5,
      soundDb: 40,
      shockGs: 30
    },
    cost: {
      purchasePrice: 35000,
      annualMaintenance: 7000,
      powerCostPerYear40C: 2900,
      fiveYearTCO: 72000
    }
  },

  // ==== NETWORKING SYSTEMS ==== //
  // Top-of-Rack Switch
  TOR_SWITCH_1U_48P: {
    manufacturer: 'Cisco',
    model: 'Catalyst 9300',
    partNumber: 'C9300-48UXM-A',
    uHeight: 1,
    weightLbs: 28,
    dimensions: { width: 17.5, depth: 18.5, height: 1.75 },
    power: {
      type: '110v',
      redundancy: '1+1',
      typicalWattage: 280,
      maxWattage: 400,
      btuIdle: 957,
      btuMax: 1366,
      electricLoad: 1.9
    },
    tier: 'enterprise',
    useCase: 'Top-of-rack leaf switch in single rack',
    bestFor: ['Server Access', '10G Aggregation'],
    performance: {
      network: {
        basePorts: 48,
        speeds: ['1g', '10g', '25g'],
        pcieSlots: 0
      }
    },
    networkPorts: {
      ethernet: { count: 48, speed: '25g', poe: false },
      sfpPlus: { count: 4, speed: '10g' },
      mgmtPort: true
    },
    environmental: {
      minTempC: 10,
      maxTempC: 45,
      minHumidity: 10,
      maxHumidity: 95,
      altitudeLimitM: 4000,
      frontClearanceMm: 150,
      rearClearanceMm: 150
    },
    certifications: {
      safety: ['UL', 'CE'],
      network: ['NEBS', 'IRIS'],
      efficiency: ['Energy Efficient']
    },
    operational: {
      mtbfHours: 2000000,
      mttrHours: 0.25,
      soundDb: 38,
      shockGs: 20
    },
    cost: {
      purchasePrice: 22000,
      annualMaintenance: 4400,
      powerCostPerYear40C: 1000,
      fiveYearTCO: 41000
    }
  },

  // Spine Switch
  SPINE_SWITCH_2U_32Q: {
    manufacturer: 'Arista',
    model: 'DCS-7280CR3-32P4',
    partNumber: '7280CR3-32',
    uHeight: 2,
    weightLbs: 68,
    dimensions: { width: 19, depth: 21.5, height: 3.5 },
    power: {
      type: '208v',
      redundancy: '1+1',
      typicalWattage: 650,
      maxWattage: 980,
      btuIdle: 2222,
      btuMax: 3351,
      electricLoad: 4.7
    },
    tier: 'carrier',
    useCase: 'Data center spine aggregation',
    bestFor: ['100G Uplinks', 'Inter-Rack Fabric'],
    performance: {
      network: {
        basePorts: 32,
        speeds: ['100g', '400g'],
        pcieSlots: 0
      }
    },
    networkPorts: {
      qsfpPlus: { count: 32, speed: '100g' },
      mgmtPort: true
    },
    environmental: {
      minTempC: 5,
      maxTempC: 50,
      minHumidity: 5,
      maxHumidity: 95,
      altitudeLimitM: 5000,
      frontClearanceMm: 150,
      rearClearanceMm: 150
    },
    certifications: {
      safety: ['UL', 'CE'],
      network: ['NEBS', 'BGP'],
      efficiency: ['Energy Efficient']
    },
    operational: {
      mtbfHours: 3500000,
      mttrHours: 0.25,
      soundDb: 42,
      shockGs: 25
    },
    cost: {
      purchasePrice: 85000,
      annualMaintenance: 17000,
      powerCostPerYear40C: 2300,
      fiveYearTCO: 114200
    }
  },

  // ==== SECURITY SYSTEMS ==== //
  // Next-Gen Firewall
  NGFW_2U: {
    manufacturer: 'Palo Alto Networks',
    model: 'PA-5220',
    partNumber: 'PA-5220-AC',
    uHeight: 2,
    weightLbs: 58,
    dimensions: { width: 19, depth: 25, height: 3.5 },
    power: {
      type: 'dual',
      redundancy: '1+1',
      typicalWattage: 380,
      maxWattage: 650,
      btuIdle: 1297,
      btuMax: 2222,
      electricLoad: 3.1
    },
    tier: 'carrier',
    useCase: 'Perimeter and internal segmentation',
    bestFor: ['Network Security', 'Zero Trust'],
    networkPorts: {
      ethernet: { count: 12, speed: '10g', poe: false },
      sfpPlus: { count: 8, speed: '10g' },
      qsfpPlus: { count: 4, speed: '40g' },
      mgmtPort: true
    },
    environmental: {
      minTempC: 10,
      maxTempC: 40,
      minHumidity: 10,
      maxHumidity: 90,
      altitudeLimitM: 4000,
      frontClearanceMm: 150,
      rearClearanceMm: 150
    },
    certifications: {
      safety: ['UL', 'CE', 'FCC'],
      network: ['FIPS', 'Common Criteria'],
      efficiency: ['80+ Bronze']
    },
    operational: {
      mtbfHours: 1500000,
      mttrHours: 1,
      soundDb: 39,
      shockGs: 25
    },
    cost: {
      purchasePrice: 125000,
      annualMaintenance: 25000,
      powerCostPerYear40C: 1250,
      fiveYearTCO: 177500
    }
  }

  // ==== FACILITY INFRASTRUCTURE ==== //
  // We'll add PDUs, UPS, Cooling units in facilities catalog
} as const satisfies Record<string, HardwareCatalogSpec>

// Calculate derived properties
export function calculateHardwareTotals(spec: HardwareCatalogSpec) {
  return {
    // Watts per U
    wPerU: spec.power.maxWattage / spec.uHeight,

    // Cents per GB (memory)
    centsPerGb: spec.performance.ram ? (spec.cost.purchasePrice / spec.performance.ram.maxGb) * 100 : 0,

    // Performance per Watt (for CPU systems)
    ghzPerW: spec.performance.cpu ?
      (spec.performance.cpu.sockets * spec.performance.cpu.cores * spec.performance.cpu.boostGHz) /
      spec.power.maxWattage : 0,

    // Weight density
    lbsPerU: spec.weightLbs / spec.uHeight,

    // Cost per BTU hour
    costPerBtuHr: spec.cost.purchasePrice / spec.power.btuMax
  }
}

// Export for use
export type HardwareCatalogKey = keyof typeof HARDWARE_CATALOG