ServerEvents.recipes(event => {
    if (!Platform.isLoaded("qscore")) return;
    const gt = event.recipes.gtceu;
    const DysonCondition = Java.loadClass("com.jmoiron.qscore.DysonCondition");
    const orbit = Java.loadClass("argent_matter.gcyr.common.recipe.condition.OrbitCondition").INSTANCE;
    const uev = GTValues.VA[GTValues.UEV];
    const uiv = GTValues.VA[GTValues.UIV];
    const uxv = GTValues.VA[GTValues.UXV];
    const blackHole = "qscore:black_hole";
    const fluxWire = "gtceu:stellar_flux_conductor_single_wire";
    const horizonWire = "gtceu:horizon_superconductor_single_wire";
    const solder = "gtceu:soldering_alloy";

    gt.gravitational_observation("qs_hubble_black_hole")
        .dimension("gcyr:proxima_centauri_b_orbit").addCondition(orbit)
        .notConsumable("kubejs:observatory_aperture").notConsumable("kubejs:observatory_clock")
        .notConsumable("kubejs:observatory_baseline")
        .itemInputs("kubejs:homeward_ephemeris", "8x gtnn:cosmic_processor")
        .inputFluids("gtceu:superionic_water 16000", "gtceu:superionic_ammonia 16000")
        .outputFluids("minecraft:water 12000").itemOutputs("kubejs:black_hole_wayfinder")
        .CWUt(64).EUt(uev).duration(4800);

    event.remove({ output: "gtnn:cosmic_assembly" });
    gt.circuit_assembler("qs_cosmic_assembly").addCondition(orbit)
        .itemInputs("4x gtnn:cosmic_processor", "4x kubejs:cosmic_logic_die", "8x gtnn:cosmic_smd_inductor",
            "8x gtnn:cosmic_smd_capacitor", "4x gtceu:cosmic_neutronium_foil")
        .inputFluids(`${solder} 1152`).itemOutputs("4x gtnn:cosmic_assembly").EUt(uev).duration(850);

    gt.phase_compression("qs_horizon_superconductor")
        .itemInputs("4x gtceu:cosmic_neutronium_ingot", "4x gtceu:stellar_flux_conductor_ingot")
        .inputFluids("gtceu:degenerate_neutron_fluid 2000", "gtceu:superionic_ammonia 2000")
        .itemOutputs("8x gtceu:horizon_superconductor_ingot").EUt(uiv).duration(1050);

    [
        ["uev", "uiv", fluxWire, uev],
        ["uiv", "uxv", horizonWire, uiv]
    ].forEach(([previous, tier, wire, voltage]) => {
        const prev = `gtceu:${previous}_`;
        const next = `gtceu:${tier}_`;
        ["machine_casing", "machine_hull", "energy_input_hatch", "energy_output_hatch"].forEach(part => {
            event.remove({ output: next + part });
        });
        event.remove({ output: prev + "transformer_1a" });

        // High-tier hulls and their first distribution parts are built at the preceding voltage.
        gt.assembler(`qs_${tier}_casing`)
            .itemInputs(prev + "machine_casing", "4x kubejs:gravitational_casing", "4x gtceu:cosmic_neutronium_plate")
            .inputFluids("gtceu:degenerate_neutron_fluid 1000")
            .itemOutputs(`2x ${next}machine_casing`).EUt(voltage).duration(480);
        gt.assembly_line(`qs_${tier}_hull`)
            .itemInputs(next + "machine_casing", `4x ${wire}`, "2x gtnn:cosmic_assembly", "4x gtceu:kapton_e_foil")
            .inputFluids(`${solder} 1152`).itemOutputs(next + "machine_hull").EUt(voltage).duration(900);

        ["input", "output"].forEach(direction => {
            gt.assembly_line(`qs_${tier}_energy_${direction}_hatch`)
                .itemInputs(next + "machine_hull", prev + `energy_${direction}_hatch`,
                    "2x gtnn:cosmic_assembly", `4x ${wire}`, "4x kubejs:phase_lock_cell")
                .inputFluids(`${solder} 2304`, "gtceu:degenerate_neutron_fluid 2000")
                .itemOutputs(next + `energy_${direction}_hatch`).EUt(voltage).duration(1200)
                .stationResearch(b => b.researchStack(Item.of(prev + `energy_${direction}_hatch`))
                    .CWUt(64).EUt(voltage));
        });
        gt.assembler(`qs_${previous}_step_up`)
            .itemInputs(prev + "machine_hull", "4x gtnn:cosmic_assembly",
                "4x gtceu:cosmic_neutronium_plate", `8x ${wire}`)
            .inputFluids(`${solder} 2304`).itemOutputs(prev + "transformer_1a").EUt(voltage).duration(840);
    });

    gt.assembly_line("qs_horizon_receiver")
        .itemInputs("gtceu:uxv_machine_hull", "gtceu:dyson_receiver", "2x gtceu:uxv_energy_output_hatch",
            "8x gtnn:cosmic_assembly", `16x ${horizonWire}`, "8x gtceu:cosmic_neutronium_plate")
        .inputFluids(`${solder} 4608`, "gtceu:degenerate_neutron_fluid 4000")
        .itemOutputs("gtceu:horizon_receiver").EUt(uiv).duration(1600);

    gt.horizon_receiver("qs_focused_dyson_beam").dimension(blackHole)
        .circuit(1).addCondition(new DysonCondition(2)).EUt(-GTValues.V[GTValues.UXV], 1).duration(200);

    gt.planetary_sampling("qs_horizon_condensate").dimension(blackHole).circuit(12)
        .notConsumable("kubejs:stellar_sampling_head").inputFluids("gtceu:superionic_ammonia 3000")
        .outputFluids("gtceu:horizon_condensate 4000").EUt(uiv).duration(700);

    gt.stellar_nucleosynthesis("qs_horizon_concentrate").dimension(blackHole)
        .itemInputs("4x gtceu:cosmic_neutronium_ingot", "4x kubejs:neutron_seed")
        .inputFluids("gtceu:horizon_condensate 4000", "gtceu:metallic_hydrogen 2000")
        .itemOutputs("4x gtceu:horizon_concentrate_dust").EUt(uiv).duration(850);

    gt.stellar_nucleosynthesis("qs_infinity_catalyst").dimension(blackHole)
        .itemInputs("4x gtceu:horizon_concentrate_dust", "2x gtceu:naquadria_dust", "2x gtceu:neutronium_dust")
        .inputFluids("gtceu:horizon_condensate 2000")
        .itemOutputs("4x gtceu:infinity_catalyst_dust").EUt(uiv).duration(600);

    // Existing ore and catalyst can still be collected. The first usable ingot requires the local feed.
    event.remove({ output: "gtceu:infinity_ingot", type: "gtceu:electric_blast_furnace" });
    event.remove({ output: "gtceu:hot_infinity_ingot", type: "gtceu:electric_blast_furnace" });
    event.remove({ output: "gtceu:infinity_ingot", type: "gtceu:alloy_smelter" });
    event.remove({ output: "gtceu:infinity_ingot", type: "minecraft:smelting" });
    event.remove({ output: "gtceu:infinity_ingot", type: "minecraft:blasting" });
    gt.phase_compression("qs_infinity").dimension(blackHole)
        .itemInputs("4x gtceu:horizon_concentrate_dust", "2x gtceu:cosmic_neutronium_ingot",
            "2x gtceu:infinity_catalyst_dust").notConsumable("kubejs:phase_lock_cell")
        .inputFluids("gtceu:degenerate_neutron_fluid 4000", "gtceu:superionic_water 3000",
            "gtceu:superionic_ammonia 3000")
        .itemOutputs("4x gtceu:infinity_ingot").EUt(uxv).duration(1400);

    gt.assembler("qs_horizon_casing")
        .itemInputs("8x kubejs:gravitational_casing", "4x gtceu:cosmic_neutronium_plate",
            `4x ${horizonWire}`, "2x gtceu:infinity_plate")
        .inputFluids("gtceu:degenerate_neutron_fluid 2000")
        .itemOutputs("16x kubejs:horizon_casing").EUt(uxv).duration(450);

    gt.assembly_line("qs_singularity_lens")
        .itemInputs("8x gtceu:infinity_plate", "16x gtceu:fusion_glass", "8x gtnn:cosmic_assembly",
            "4x kubejs:observatory_aperture", `16x ${horizonWire}`)
        .inputFluids("gtceu:horizon_condensate 8000", `${solder} 4608`)
        .itemOutputs("kubejs:singularity_lens").EUt(uxv).duration(1800);

    gt.assembly_line("qs_black_hole_harvester")
        .itemInputs("gtceu:uxv_machine_hull", "gtceu:stellar_nucleosynthesis_chamber", "kubejs:singularity_lens",
            "32x kubejs:horizon_casing", "16x gtceu:infinity_plate", "16x gtnn:cosmic_assembly",
            "8x gtceu:computation_receiver_hatch")
        .inputFluids(`${solder} 9216`, "gtceu:degenerate_neutron_fluid 8000")
        .itemOutputs("gtceu:black_hole_harvester").EUt(uxv).duration(2800)
        .stationResearch(b => b.researchStack(Item.of("kubejs:singularity_lens")).CWUt(96).EUt(uxv));

    const stages = [
        ["charge", "kubejs:singularity_lens", "kubejs:horizon_seed", 3600, 64, 1],
        ["harvest", "kubejs:horizon_seed", "kubejs:horizon_matrix", 12000, 96, 2],
        ["homeward_wayfinder", "kubejs:horizon_matrix", "kubejs:homeward_wayfinder", 8400, 96, 3]
    ];
    stages.forEach(([stage, input, output, duration, cwu, circuit]) => {
        gt.horizon_harvesting(`qs_${stage}`).dimension(blackHole)
            .addCondition(new DysonCondition(1)).circuit(circuit)
            .itemInputs(input, "4x gtceu:infinity_plate", "4x gtnn:cosmic_assembly", "gtceu:data_module")
            .inputFluids("gtceu:horizon_condensate 16000", "gtceu:degenerate_neutron_fluid 8000",
                "gtceu:superionic_water 16000", "gtceu:superionic_ammonia 16000")
            .outputFluids("minecraft:water 12000", "gtceu:ammonia 12000")
            .itemOutputs(output).CWUt(cwu).EUt(uxv).duration(duration);
    });
});
