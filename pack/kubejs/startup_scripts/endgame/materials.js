GTCEuStartupEvents.registry("gtceu:material", event => {
    const powders = {
        titanian_core_ice: 0xA6DAD8,
        oberonian_magnetic_sand: 0x794B86,
        triton_nitride_ice: 0x7DA9E3,
        ferrimagnetic_concentrate: 0x603A72,
        quantium_precursor: 0x62999C,
        proximian_irradiated_regolith: 0xAA674E,
        proximian_isotope_concentrate: 0xDC8754,
        mass_defect_residue: 0x2E233F
    };
    Object.entries(powders).forEach(([name, color]) => event.create(name).dust().color(color));

    const fluids = {
        uranian_cloud_condensate: 0x86CFCE,
        neptunian_cloud_condensate: 0x4865D0,
        superionic_water: 0x5DE2FC,
        superionic_ammonia: 0xC5A4FD,
        metallic_hydrogen: 0xB1F0ED,
        stellar_wind_condensate: 0xDC8B80,
        neutron_rich_plasma: 0xF6B587,
        degenerate_neutron_fluid: 0x34234D
    };
    Object.entries(fluids).forEach(([name, color]) => event.create(name).fluid().color(color));

    const flags = GTMaterialFlags;
    event.create("quantium").ingot().color(0x4CDEC2).iconSet(GTMaterialIconSet.SHINY)
        .flags(flags.GENERATE_PLATE, flags.GENERATE_FOIL, flags.DISABLE_DECOMPOSITION);
    event.create("cosmic_neutronium").ingot().color(0x7766BD).iconSet(GTMaterialIconSet.SHINY)
        .flags(flags.GENERATE_PLATE, flags.GENERATE_FOIL, flags.DISABLE_DECOMPOSITION);
    event.create("stellar_flux_conductor").ingot().color(0xDF8FFC).iconSet(GTMaterialIconSet.SHINY)
        .flags(flags.DISABLE_DECOMPOSITION)
        .cableProperties(GTValues.V[GTValues.UEV], 4, 0, true);
});

StartupEvents.registry("item", event => {
    const items = {
        cryogenic_sampler: ["Cryogenic Sampling Head", "spyglass"],
        stellar_sampling_head: ["Stellar Sampling Head", "ender_eye"],
        phase_lock_cell: ["Phase-Lock Cell", "amethyst_shard"],
        proximian_isotope_target: ["Proximian Isotope Target", "echo_shard"],
        neutron_seed: ["Neutron Condensate Seed", "prismarine_crystals"],
        spin_memory_die: ["Spin Memory Die", "netherite_scrap"],
        cosmic_logic_die: ["Cosmic Logic Die", "nether_star"],
        observatory_aperture: ["Gravitational Observatory Aperture", "heart_of_the_sea"],
        observatory_clock: ["Gravitational Observatory Clock", "clock"],
        observatory_baseline: ["Gravitational Observatory Baseline", "blaze_rod"],
        homeward_ephemeris: ["Homeward Ephemeris", "recovery_compass"]
    };
    Object.entries(items).forEach(([id, [name, icon]]) => {
        event.create(id).displayName(name).texture(`minecraft:item/${icon}`);
    });
});
