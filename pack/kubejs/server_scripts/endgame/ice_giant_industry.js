ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const extras = event.recipes.gcyrextras;
    const zpm = GTValues.VA[GTValues.ZPM];
    const uv = GTValues.VA[GTValues.UV];

    gt.large_chemical_reactor("qs_saturnian_ceramic")
        .itemInputs("8x gtceu:saturn_ring_silicate_dust")
        .inputFluids("gtceu:oleum 1000")
        .itemOutputs("6x gtceu:saturnian_ceramic_dust", "2x gtceu:silicon_dioxide_dust")
        .outputFluids("gtceu:sulfuric_acid 750").EUt(zpm).duration(260);

    gt.assembler("qs_saturn_ring_composite")
        .itemInputs("4x gtceu:saturnian_ceramic_dust", "2x gtceu:selenium_dust", "4x gtceu:kapton_e_foil")
        .inputFluids("gtceu:hydrocarbon_tholin 1000")
        .itemOutputs("4x kubejs:saturn_ring_composite").EUt(zpm).duration(240);

    gt.assembler("qs_composite_zpm_casing")
        .itemInputs("4x gtceu:naquadah_alloy_plate", "2x kubejs:saturn_ring_composite")
        .inputFluids("gtceu:kapton_e 288")
        .itemOutputs("2x gtceu:zpm_machine_casing").EUt(zpm).duration(120);

    // The gas miner collects the clouds. The survey array handles solid moons.
    [["uranus", 8], ["neptune", 9]].forEach(([planet, circuit]) => {
        extras.orbital_gas_miner(`qs_collect_${planet}_clouds`)
            .dimension(`gcyr:${planet}_orbit`).circuit(circuit)
            .outputFluids(`gtceu:${planet === "uranus" ? "uranian" : "neptunian"}_cloud_condensate 6000`)
            .EUt(uv).duration(360);
    });

    gt.planetary_sampling("qs_triton_sculk_ice")
        .dimension("gcyr:triton").circuit(10).notConsumable("kubejs:cryogenic_sampler")
        .inputFluids("gtceu:liquid_helium 1000")
        .itemOutputs("4x kubejs:triton_sculk_ice")
        .outputFluids("gtceu:helium 1000").EUt(uv).duration(450);

    gt.centrifuge("qs_refine_triton_sculk")
        .itemInputs("4x kubejs:triton_sculk_ice")
        .inputFluids("gtceu:superionic_ammonia 250")
        .itemOutputs("8x minecraft:sculk", "2x minecraft:echo_shard")
        .EUt(uv).duration(360);

    gt.phase_compression("qs_superionic_pressure_liner")
        .itemInputs("4x kubejs:saturn_ring_composite", "4x gtceu:double_naquadah_alloy_plate")
        .inputFluids("gtceu:superionic_water 1000", "gtceu:superionic_ammonia 1000")
        .itemOutputs("4x kubejs:superionic_pressure_liner").EUt(uv).duration(480);

    event.remove({ output: "gtceu:uv_fusion_reactor" });
    gt.assembly_line("qs_fusion_mk3")
        .itemInputs("gtceu:fusion_coil", "4x #gtceu:circuits/uv", "8x kubejs:superionic_pressure_liner",
            "gtceu:quantum_star", "gtceu:double_americium_plate", "2x gtceu:zpm_field_generator",
            "64x gtceu:uhpic_chip", "64x gtceu:uhpic_chip",
            "32x gtceu:enriched_naquadah_trinium_europium_duranide_single_wire")
        .inputFluids("gtceu:soldering_alloy 1152", "gtceu:yttrium_barium_cuprate 1152")
        .itemOutputs("gtceu:uv_fusion_reactor").EUt(uv).duration(1400)
        .stationResearch(b => b.researchStack(Item.of("gtceu:zpm_fusion_reactor")).CWUt(64).EUt(uv));

    // The smallest possible feed of >640 MEU requires Mk III with at least nine UV hatches.
    gt.fusion("qs_dilithium")
        .inputFluids("gtceu:lithium 2304").outputFluids("gtceu:dilithium_melt 576")
        .fusionStartEU(720000000).EUt(uv).duration(480);

    gt.vacuum_freezer("qs_dilithium_crystals")
        .inputFluids("gtceu:dilithium_melt 576", "gtceu:liquid_helium 1000")
        .itemOutputs("4x kubejs:dilithium_crystal").outputFluids("gtceu:helium 1000").EUt(uv).duration(360);

    const refinement = [
        ["duranium", "gtceu:ferrimagnetic_concentrate_dust", "gtceu:superionic_water"],
        ["tritanium", "gtceu:titanian_core_ice_dust", "gtceu:uranian_cloud_condensate"],
        ["neutronium", "gtceu:triton_nitride_ice_dust", "gtceu:neptunian_cloud_condensate"]
    ];
    refinement.forEach(([metal, feed, fluid]) => {
        gt.phase_compression(`qs_ice_giant_${metal}`)
            .itemInputs(`16x ${feed}`, "gtceu:naquadria_dust")
            .notConsumable("kubejs:dilithium_crystal")
            .inputFluids("gtceu:oleum 2000", `${fluid} 2000`)
            .itemOutputs(`4x gtceu:${metal}_dust`)
            .outputFluids("gtceu:sulfuric_acid 1000").EUt(uv).duration(600);
    });
});
