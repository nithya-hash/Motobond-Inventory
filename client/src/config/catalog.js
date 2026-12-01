/**
 * Static public catalog, industry applications, and capability definitions.
 * Kept static on the client so the public website loads with zero API dependency.
 */

export const TAPE_CATEGORIES = [
  {
    id: 'double-sided-foam',
    code: 'DF',
    name: 'Double-Sided Foam Tape',
    backing: 'Conformable PE / PU foam carrier',
    summary:
      'Cushioned structural bonding that absorbs vibration and bridges minor surface gaps on vehicle body panels.',
    uses: [
      'OEM emblem, badge, and nameplate mounting',
      'Body side mouldings and wheel-arch cladding',
      'Interior trim bezels and decorative garnishes',
    ],
  },
  {
    id: 'double-sided-acrylic',
    code: 'DA',
    name: 'Double-Sided Acrylic Tape',
    backing: 'Viscoelastic solid acrylic core',
    summary:
      'High-bond acrylic attachment engineered for demanding exterior weathering, UV exposure, and temperature cycling.',
    uses: [
      'Exterior brand badges and model lettering',
      'Spoilers, roof rails, and wind-deflector trims',
      'Heavy-duty decal and scuff-plate bonding',
    ],
  },
  {
    id: 'masking',
    code: 'MK',
    name: 'Masking Tape',
    backing: 'Crepe paper with clean-release adhesive',
    summary:
      'Crisp paint-edge separation and reliable conformability around contours with clean removal after baking.',
    uses: [
      'Two-tone OEM paint lines and bumper masking',
      'Body-shop refinishing and primer zones',
      'Temporary stencil and decal alignment',
    ],
  },
  {
    id: 'pet-film',
    code: 'PT',
    name: 'PET Film Tape',
    backing: 'Dimensionally stable polyester film',
    summary:
      'Thin, high-tensile film carrier offering crisp die-cut edges and strong shear resistance under heat.',
    uses: [
      'Graphic overlay and emblem carrier lamination',
      'Instrument cluster and sensor masking',
      'Splicing and flat trim component mounting',
    ],
  },
  {
    id: 'aluminium-foil',
    code: 'AF',
    name: 'Aluminium Foil Tape',
    backing: 'Dead-soft aluminium foil with acrylic adhesive',
    summary:
      'Reflective metallic barrier designed for radiant heat deflection, moisture sealing, and EMI/RFI shielding.',
    uses: [
      'Under-hood heat-shield wrapping and firewall protection',
      'HVAC duct sealing and evaporator insulation',
      'Selective masking during chemical stripping or blasting',
    ],
  },
  {
    id: 'reflective',
    code: 'RF',
    name: 'Reflective Tape',
    backing: 'Micro-prismatic / glass-bead retroreflective film',
    summary:
      'High-visibility optical film formulated for long-range night conspicuity on commercial and utility vehicles.',
    uses: [
      'Commercial truck and trailer conspicuity striping',
      'Fleet safety markings and door-edge reflectors',
      'Aftermarket hazard and emergency vehicle graphics',
    ],
  },
  {
    id: 'pvc-insulation',
    code: 'PV',
    name: 'PVC Insulation Tape',
    backing: 'Flexible plasticised vinyl film',
    summary:
      'Conformable electrical-grade insulation tape with dielectric strength and colour-coding flexibility.',
    uses: [
      'Wire-bundle colour coding and harness end-taping',
      'Secondary electrical insulation in cabin looms',
      'Moisture-resistant branch-point wrapping',
    ],
  },
  {
    id: 'cloth-gaffer',
    code: 'CG',
    name: 'Cloth (Gaffer) Tape',
    backing: 'Matte woven fabric with clean-peel adhesive',
    summary:
      'Hand-tearable heavy-duty cloth tape that holds firmly on shop fixtures and lifts cleanly from finished parts.',
    uses: [
      'Non-reflective protection during assembly trials',
      'Temporary cable and hose routing on line jigs',
      'Surface-safe bundling of pre-painted components',
    ],
  },
  {
    id: 'surface-protection-film',
    code: 'SP',
    name: 'Surface Protection Film',
    backing: 'Low-tack PE / polyolefin protective film',
    summary:
      'Peelable protective layer shielding high-gloss, chrome, and painted finishes from scratches during transit.',
    uses: [
      'Chrome emblems, piano-black pillars, and brightwork',
      'Painted bumper fascias and door sills in transit',
      'Touchscreen and instrument lens protection',
    ],
  },
  {
    id: 'transfer',
    code: 'TT',
    name: 'Transfer Tape',
    backing: 'Unsupported pressure-sensitive adhesive film',
    summary:
      'Carrier-free adhesive transfer layer on release liner for ultra-thin, conformable graphic lamination.',
    uses: [
      'Die-cut automotive brand decals and stickering',
      'Membrane switches, overlays, and metallic foils',
      'Acoustic foam and gasket pre-lamination',
    ],
  },
  {
    id: 'kapton-polyimide',
    code: 'KP',
    name: 'Kapton (Polyimide) Tape',
    backing: 'Polyimide film with silicone adhesive',
    summary:
      'High-temperature insulating film that resists thermal deformation and leaves zero residue after curing.',
    uses: [
      'Powder-coating masking on brackets and trims',
      'EV battery module and power-electronics insulation',
      'Wave-soldering and automotive PCB protection',
    ],
  },
  {
    id: 'cloth-harness',
    code: 'CH',
    name: 'Cloth Harness Tape',
    backing: 'PET fleece / woven polyester cloth',
    summary:
      'Flexible, abrasion-resistant harness wrap engineered to suppress rattle and withstand engine-bay routing.',
    uses: [
      'Cabin wiring harness NVH (noise-vibration-harshness) wrap',
      'Engine-bay loom abrasion and heat protection',
      'Flexible branch-off bundling for Tier 1 harness makers',
    ],
  },
];

export const INDUSTRIES_LIST = [
  {
    id: 'tier-1-suppliers',
    title: 'Tier 1 Automotive Suppliers',
    summary:
      'Consistent bulk roll supply and cut-to-length tape formats aligned to direct-to-OEM assembly schedules.',
    applications: [
      'Exterior trim, fascia, and lighting sub-assemblies',
      'Multi-width availability across high-volume lines',
      'Roll-level batch tracking from receipt to dispatch',
    ],
  },
  {
    id: 'tier-2-suppliers',
    title: 'Tier 2 Component & Converting Suppliers',
    summary:
      'Flexible order quantities, slit widths, and custom-cut roll lengths for specialised part makers and die-cutters.',
    applications: [
      'Moulded plastic, rubber, and metal bracket bonding',
      'Die-cut foam and transfer lamination feedstock',
      'Multi-vendor sourcing to keep alternate grades ready',
    ],
  },
  {
    id: 'oem-branding',
    title: 'OEM Branding & Badging',
    summary:
      'High-shear acrylic, foam, and transfer adhesives tailored for crisp emblem placement and long-term durability.',
    applications: [
      'Model nameplates, grilles, and rear decklid badges',
      'Protective masking over chrome and satin finishes',
      'Clean-edge carrier films for automated application',
    ],
  },
  {
    id: 'aftermarket-stickering',
    title: 'Aftermarket Stickering & Fleet Graphics',
    summary:
      'Reliable transfer tapes, reflective films, and masking media for commercial vehicle graphics and body-shop kits.',
    applications: [
      'Fleet livery decals and safety striping',
      'Retroreflective conspicuity markings',
      'Two-tone refinishing and graphic alignment masking',
    ],
  },
  {
    id: 'wiring-harness',
    title: 'Wiring Harness & Electrical Assemblies',
    summary:
      'Fleece, woven cloth, PVC, and polyimide tapes that protect vehicle wiring looms from abrasion, heat, and rattle.',
    applications: [
      'Cabin NVH fleece wrapping and branch bundling',
      'High-abrasion engine-bay loom protection',
      'EV battery and sensor thermal/electrical insulation',
    ],
  },
  {
    id: 'interior-trim',
    title: 'Interior Trim & Cockpit Modules',
    summary:
      'Low-profile bonding, surface protection, and anti-squeak tapes for dashboards, consoles, and door panels.',
    applications: [
      'Bezel, acoustic pad, and garnish attachment',
      'Transit protection for gloss trims and displays',
      'Fixture hold-down during sub-assembly handling',
    ],
  },
];

export const CAPABILITIES_LIST = [
  {
    id: 'bulk-roll-supply',
    title: 'Bulk Roll Supply',
    summary:
      'Ready inventory across standard master and production roll lengths to support ongoing automotive manufacturing runs.',
  },
  {
    id: 'custom-length-cutting',
    title: 'Custom Length Cutting',
    summary:
      'Precision roll-to-roll length cutting to match exact job-card requirements, reducing waste and shelf clutter.',
  },
  {
    id: 'widths-thicknesses',
    title: 'Wide Range of Widths & Thicknesses',
    summary:
      'From narrow 6 mm harness and badge strips to 50 mm protective and foil tapes, across micron-to-millimetre gauges.',
  },
  {
    id: 'roll-traceability',
    title: 'Roll-Level Traceability',
    summary:
      'Every incoming and cut roll is logged with a unique Roll ID, batch reference, vendor link, and remaining metre balance.',
  },
  {
    id: 'reliable-availability',
    title: 'Reliable Availability',
    summary:
      'Proactive minimum-stock monitoring across active SKUs helps keep high-turn automotive tape grades ready for dispatch.',
  },
  {
    id: 'multi-vendor-sourcing',
    title: 'Multi-Vendor Sourcing',
    summary:
      'Established procurement relationships across multiple industrial tape manufacturers ensure supply continuity and grade options.',
  },
];
