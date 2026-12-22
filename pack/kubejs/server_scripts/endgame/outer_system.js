ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const uv = GTValues.VA[GTValues.UV];
    const uhv = GTValues.VA[GTValues.UHV];

    gt.assembler("qs_planetary_sampling_array")
        .itemInputs("gtceu:planetary_core_drill", "2x gtceu:uv_sensor", "2x gtceu:uv_electric_pump",
            "4x #gtceu:circuits/uv", "8x gtceu:kapton_e_foil")
        .inputFluids("gtceu:soldering_alloy 2304")
        .itemOutputs("gtceu:planetary_sampling_array").EUt(uv).duration(1200);

    gt.assembler("qs_cryogenic_sampler")
        .itemInputs("4x kubejs:titan_dirty_ice", "2x gtceu:uv_electric_pump", "8x gtceu:kapton_e_foil",
            "4x gtceu:neutronium_plate")
        .inputFluids("gtceu:soldering_alloy 576")
        .itemOutputs("kubejs:cryogenic_sampler").EUt(uv).duration(600);

    const surveys = [
        ["uranus_orbit", "gtceu:uranian_cloud_condensate 4000", null],
        ["titania", null, "8x gtceu:titanian_core_ice_dust"],
        ["oberon", null, "8x gtceu:oberonian_magnetic_sand_dust"],
        ["neptune_orbit", "gtceu:neptunian_cloud_condensate 4000", null],
        ["triton", null, "8x gtceu:triton_nitride_ice_dust"]
    ];
    surveys.forEach(([world, fluid, powder]) => {
        const recipe = gt.planetary_sampling(`qs_sample_${world}`).dimension(`gcyr:${world}`)
            .notConsumable("kubejs:cryogenic_sampler")
            .inputFluids("gtceu:liquid_helium 1000")
            .outputFluids("gtceu:helium 1000").EUt(uv).duration(400);
        if (fluid) recipe.outputFluids(fluid);
        if (powder) recipe.itemOutputs(powder);
    });

    gt.assembly_line("qs_phase_compressor")
        .itemInputs("gtceu:vacuum_freezer", "gtceu:uv_machine_hull", "4x gtceu:uv_electric_piston",
            "4x gtceu:uv_field_generator", "4x #gtceu:circuits/uv", "8x gtceu:fusion_glass",
            "16x gtceu:neutronium_plate")
        .inputFluids("gtceu:kapton_e 2304", "gtceu:soldering_alloy 2880")
        .itemOutputs("gtceu:phase_compressor").EUt(uv).duration(1600)
        .stationResearch(b => b.researchStack(Item.of("gtceu:planetary_sampling_array")).CWUt(32).EUt(uv));

    gt.phase_compression("qs_superionic_water")
        .itemInputs("4x gtceu:titanian_core_ice_dust")
        .inputFluids("gtceu:uranian_cloud_condensate 2000", "minecraft:water 2000")
        .outputFluids("gtceu:superionic_water 2000", "gtceu:hydrogen 1000").EUt(uv).duration(400);

    gt.phase_compression("qs_superionic_ammonia")
        .itemInputs("4x gtceu:triton_nitride_ice_dust")
        .inputFluids("gtceu:neptunian_cloud_condensate 2000", "gtceu:ammonia 2000",
            "gtceu:ammonium_hydrosulfide 500")
        .outputFluids("gtceu:superionic_ammonia 2000", "gtceu:hydrogen_sulfide 500").EUt(uv).duration(500);

    gt.large_chemical_reactor("qs_oberonian_leach")
        .itemInputs("8x gtceu:oberonian_magnetic_sand_dust")
        .inputFluids("gtceu:oleum 2000")
        .itemOutputs("4x gtceu:ferrimagnetic_concentrate_dust", "2x gtceu:rutile_dust")
        .outputFluids("gtceu:sulfuric_acid 1500").EUt(uv).duration(400);

    gt.mixer("qs_quantium_precursor")
        .itemInputs("4x gtceu:ferrimagnetic_concentrate_dust", "4x gtceu:saturn_ring_silicate_dust",
            "4x gtceu:trinium_dust", "4x gtceu:naquadria_dust")
        .itemOutputs("8x gtceu:quantium_precursor_dust").EUt(uv).duration(400);

    gt.phase_compression("qs_quantium_lattice")
        .itemInputs("8x gtceu:quantium_precursor_dust")
        .inputFluids("gtceu:superionic_water 1000", "gtceu:superionic_ammonia 1000")
        .itemOutputs("8x gtceu:quantium_ingot")
        .outputFluids("minecraft:water 750", "gtceu:ammonia 750").EUt(uv).duration(800);

    gt.assembler("qs_phase_casing")
        .itemInputs("gtceu:neutronium_frame", "6x gtceu:quantium_plate", "4x gtceu:kapton_e_foil")
        .inputFluids("gtceu:superionic_water 500")
        .itemOutputs("4x kubejs:phase_pressure_casing").EUt(uv).duration(200);

    gt.phase_compression("qs_phase_lock_cell")
        .itemInputs("2x gtceu:quantium_plate", "2x gtceu:uv_field_generator", "4x gtceu:uhpic_chip")
        .inputFluids("gtceu:superionic_water 1000", "gtceu:superionic_ammonia 1000")
        .itemOutputs("2x kubejs:phase_lock_cell").EUt(uv).duration(350);

    gt.phase_compression("qs_metallic_hydrogen")
        .notConsumable("kubejs:phase_lock_cell")
        .inputFluids("gtceu:hydrogen 8000", "gtceu:superionic_ammonia 1000")
        .outputFluids("gtceu:metallic_hydrogen 2000", "gtceu:ammonia 750").EUt(uhv).duration(600);
});
