ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const uhv = GTValues.VA[GTValues.UHV];
    const uev = GTValues.VA[GTValues.UEV];
    const proxima = "gcyr:proxima_centauri_b";
    const orbit = "gcyr:proxima_centauri_b_orbit";
    const metalHydrogen = "gtceu:metallic_hydrogen";

    const galacticParts = [
        ["rocket_motor", "gtceu:uhv_electric_motor", "gtceu:uhv_field_generator"],
        ["fuel_tank", "gtceu:uhv_electric_pump", "gtceu:uhv_machine_hull"]
    ];
    galacticParts.forEach(([part, drive, containment]) => {
        const output = `gcyrextras:galactic_${part}`;
        event.remove({ output: output });
        gt.vehicle_assembly_building(`qs_galactic_${part}`)
            .itemInputs(`gcyrextras:stellar_${part}`, `2x ${drive}`, containment,
                "4x gtnn:optical_assembly", "8x gtceu:quantium_plate", "2x kubejs:phase_lock_cell")
            .inputFluids(`${metalHydrogen} 8000`, "gtceu:kapton_e 2304")
            .itemOutputs(output).EUt(uhv).duration(1800);
    });

    gt.assembler("qs_stellar_sampling_head")
        .itemInputs("kubejs:cryogenic_sampler", "2x gtceu:uhv_sensor", "2x gtceu:quantium_plate",
            "2x kubejs:phase_lock_cell", "2x gtnn:optical_assembly")
        .inputFluids(`${metalHydrogen} 1000`)
        .itemOutputs("kubejs:stellar_sampling_head").EUt(uhv).duration(600);

    gt.planetary_sampling("qs_proximian_regolith").dimension(proxima)
        .notConsumable("kubejs:stellar_sampling_head").inputFluids("gtceu:oleum 1000")
        .itemOutputs("8x gtceu:proximian_irradiated_regolith_dust")
        .outputFluids("gtceu:sulfuric_acid 750").EUt(uhv).duration(500);

    gt.planetary_sampling("qs_proximian_stellar_wind").dimension(orbit)
        .notConsumable("kubejs:stellar_sampling_head").inputFluids(`${metalHydrogen} 500`)
        .outputFluids("gtceu:stellar_wind_condensate 2000").EUt(uhv).duration(500);

    gt.centrifuge("qs_proximian_isotope_separation")
        .itemInputs("8x gtceu:proximian_irradiated_regolith_dust")
        .inputFluids("gtceu:superionic_water 500")
        .itemOutputs("2x gtceu:proximian_isotope_concentrate_dust", "4x gtceu:stone_dust")
        .EUt(uhv).duration(500);

    gt.phase_compression("qs_isotope_target")
        .itemInputs("4x gtceu:proximian_isotope_concentrate_dust", "2x gtceu:quantium_foil")
        .inputFluids("gtceu:superionic_ammonia 1000")
        .itemOutputs("2x kubejs:proximian_isotope_target").EUt(uhv).duration(400);

    gt.assembly_line("qs_stellar_nucleosynthesis_chamber")
        .itemInputs("gtceu:phase_compressor", "4x gtceu:fusion_coil", "4x gtceu:uhv_field_generator",
            "8x kubejs:phase_lock_cell", "8x gtnn:optical_assembly", "16x gtceu:quantium_plate")
        .inputFluids("gtceu:soldering_alloy 4608", `${metalHydrogen} 8000`)
        .itemOutputs("gtceu:stellar_nucleosynthesis_chamber").EUt(uhv).duration(2000)
        .stationResearch(b => b.researchStack(Item.of("kubejs:proximian_isotope_target")).CWUt(64).EUt(uhv));

    gt.stellar_nucleosynthesis("qs_excite_stellar_wind")
        .itemInputs("kubejs:proximian_isotope_target")
        .inputFluids("gtceu:stellar_wind_condensate 4000", `${metalHydrogen} 1000`)
        .outputFluids("gtceu:neutron_rich_plasma 2000", "gtceu:helium 1000").EUt(uhv).duration(600);

    gt.stellar_nucleosynthesis("qs_neutron_seed")
        .itemInputs("2x gtceu:neutronium_ingot", "kubejs:proximian_isotope_target")
        .notConsumable("kubejs:phase_lock_cell")
        .inputFluids("gtceu:neutron_rich_plasma 1000", "gtceu:superionic_water 1000")
        .itemOutputs("2x kubejs:neutron_seed").EUt(uhv).duration(1000);

    gt.phase_compression("qs_stellar_flux_conductor")
        .itemInputs("kubejs:neutron_seed", "4x gtceu:quantium_ingot", "4x gtceu:ruthenium_trinium_americium_neutronate_ingot")
        .inputFluids("gtceu:superionic_ammonia 1000")
        .itemOutputs("8x gtceu:stellar_flux_conductor_ingot").EUt(uhv).duration(800);

    gt.stellar_nucleosynthesis("qs_degenerate_neutron_fluid")
        .itemInputs("2x kubejs:neutron_seed", "2x gtceu:neutronium_ingot")
        .inputFluids("gtceu:neutron_rich_plasma 4000", `${metalHydrogen} 2000`)
        .outputFluids("gtceu:degenerate_neutron_fluid 1152")
        .itemOutputs("2x gtceu:mass_defect_residue_dust").EUt(uev).duration(1000);

    gt.phase_compression("qs_cosmic_neutronium")
        .notConsumable("kubejs:phase_lock_cell")
        .inputFluids("gtceu:degenerate_neutron_fluid 1152", "gtceu:superionic_water 2000",
            "gtceu:superionic_ammonia 2000")
        .itemOutputs("8x gtceu:cosmic_neutronium_ingot")
        .outputFluids("minecraft:water 1500", "gtceu:ammonia 1500").EUt(uev).duration(900);

    gt.centrifuge("qs_recycle_mass_defect_residue")
        .itemInputs("4x gtceu:mass_defect_residue_dust")
        .itemOutputs("gtceu:proximian_isotope_concentrate_dust", "gtceu:neutronium_dust")
        .EUt(uhv).duration(320);
});
