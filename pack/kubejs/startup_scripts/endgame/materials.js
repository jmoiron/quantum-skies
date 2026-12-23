const EndgameMaterialIconSet = Java.loadClass("com.gregtechceu.gtceu.api.data.chemical.material.info.MaterialIconSet");

GTCEuStartupEvents.registry("gtceu:material", event => {
    const ice = new EndgameMaterialIconSet("qs_cryogenic", GTMaterialIconSet.DULL);
    const regolith = new EndgameMaterialIconSet("qs_regolith", GTMaterialIconSet.DULL);
    const residue = new EndgameMaterialIconSet("qs_residue", GTMaterialIconSet.DULL);
    const metal = new EndgameMaterialIconSet("qs_phase_metal", GTMaterialIconSet.SHINY);
    const lattice = new EndgameMaterialIconSet("qs_neutron_lattice", GTMaterialIconSet.SHINY);
    const conductor = new EndgameMaterialIconSet("qs_flux_metal", GTMaterialIconSet.SHINY);
    const powders = {
        titanian_core_ice: [0xA6DAD8, ice],
        oberonian_magnetic_sand: [0x794B86, regolith],
        triton_nitride_ice: [0x7DA9E3, ice],
        ferrimagnetic_concentrate: [0x603A72, residue],
        quantium_precursor: [0x62999C, residue],
        proximian_irradiated_regolith: [0xAA674E, regolith],
        proximian_isotope_concentrate: [0xDC8754, residue],
        mass_defect_residue: [0x2E233F, residue]
    };
    Object.entries(powders).forEach(([name, [color, icon]]) => {
        event.create(name).dust().color(color).iconSet(icon);
    });

    const fluids = {
        uranian_cloud_condensate: 0x86CFCE,
        neptunian_cloud_condensate: 0x4865D0,
        superionic_water: 0x5DE2FC,
        superionic_ammonia: 0xC5A4FD,
        metallic_hydrogen: 0xB1F0ED,
        stellar_wind_condensate: 0xDC8B80,
        neutron_rich_plasma: 0xF6B587,
        degenerate_neutron_fluid: 0x645083,
        protoplasmic_gel: 0x92CF70
    };
    Object.entries(fluids).forEach(([name, color]) => {
        event.create(name).liquid(new $FluidBuilder().customStill()).color(color);
    });

    const flags = GTMaterialFlags;
    event.create("quantium").ingot().color(0x4CDEC2).iconSet(metal)
        .flags(flags.GENERATE_PLATE, flags.GENERATE_FOIL, flags.DISABLE_DECOMPOSITION);
    event.create("cosmic_neutronium").ingot().color(0x7766BD).iconSet(lattice)
        .flags(flags.GENERATE_PLATE, flags.GENERATE_FOIL, flags.DISABLE_DECOMPOSITION);
    event.create("stellar_flux_conductor").ingot().color(0xDF8FFC).iconSet(conductor)
        .flags(flags.DISABLE_DECOMPOSITION)
        .cableProperties(GTValues.V[GTValues.UIV], 4, 0, true);
});

StartupEvents.registry("item", event => {
    const items = {
        cryogenic_sampler: "Cryogenic Sampling Head",
        stellar_sampling_head: "Stellar Sampling Head",
        phase_lock_cell: "Phase-Lock Cell",
        proximian_isotope_target: "Proximian Isotope Target",
        neutron_seed: "Neutron Condensate Seed",
        spin_memory_die: "Spin Memory Die",
        cosmic_logic_die: "Cosmic Logic Die",
        observatory_aperture: "Gravitational Observatory Aperture",
        observatory_clock: "Gravitational Observatory Clock",
        observatory_baseline: "Gravitational Observatory Baseline",
        homeward_ephemeris: "Homeward Ephemeris"
    };
    Object.entries(items).forEach(([id, name]) => {
        event.create(id).displayName(name).texture(`kubejs:item/endgame/${id}`);
    });
});
