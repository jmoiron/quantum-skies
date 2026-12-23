ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const zpm = GTValues.VA[GTValues.ZPM];
    const uv = GTValues.VA[GTValues.UV];
    const uhv = GTValues.VA[GTValues.UHV];
    const gel = "gtceu:protoplasmic_gel";
    const solder = "gtceu:soldering_alloy";

    ["gooware_circuit_board", "gooware_printed_circuit_board", "intravital_soc", "gooware_processor",
        "gooware_assembly", "gooware_computer", "gooware_mainframe"].forEach(id => {
        event.remove({ output: `gtnn:${id}` });
    });

    gt.large_chemical_reactor("qs_protoplasmic_gel")
        .itemInputs("8x gtceu:stem_cells", "4x gtceu:saturn_ring_silicate_dust", "4x minecraft:sculk")
        .inputFluids("gtceu:sterilized_growth_medium 2000", "gtceu:hydrocarbon_tholin 2000")
        .outputFluids(`${gel} 4000`).EUt(zpm).duration(500);

    gt.assembler("qs_gooware_substrate")
        .itemInputs("4x gtceu:wetware_circuit_board", "8x gtceu:kapton_e_foil", "4x gtceu:graphene_foil")
        .inputFluids(`${gel} 1000`).itemOutputs("4x gtnn:gooware_circuit_board").EUt(zpm).duration(320);

    gt.large_chemical_reactor("qs_etch_gooware")
        .itemInputs("4x gtnn:gooware_circuit_board", "8x gtceu:osmium_foil")
        .inputFluids("gtceu:oleum 1000").itemOutputs("4x gtnn:gooware_printed_circuit_board")
        .outputFluids("gtceu:sulfuric_acid 750").EUt(zpm).duration(300);

    gt.assembler("qs_intravital_soc")
        .itemInputs("4x gtceu:advanced_soc", "4x minecraft:echo_shard", "4x gtceu:stem_cells", "4x gtceu:silicon_carbide_plate")
        .inputFluids(`${gel} 1000`).itemOutputs("4x gtnn:intravital_soc").EUt(zpm).duration(400);

    gt.circuit_assembler("qs_gooware_processor")
        .itemInputs("gtnn:gooware_printed_circuit_board", "2x gtnn:intravital_soc", "gtceu:wetware_processor",
            "4x gtceu:advanced_smd_transistor", "4x gtceu:advanced_smd_diode", "2x gtceu:fine_osmium_wire")
        .inputFluids(`${solder} 288`).itemOutputs("4x gtnn:gooware_processor").EUt(zpm).duration(360);

    gt.circuit_assembler("qs_gooware_assembly")
        .itemInputs("4x gtnn:gooware_processor", "2x gtnn:gooware_printed_circuit_board", "8x gtceu:advanced_smd_capacitor",
            "8x gtceu:advanced_smd_inductor", "4x gtceu:normal_optical_pipe")
        .inputFluids(`${gel} 1000`).itemOutputs("2x gtnn:gooware_assembly").EUt(zpm).duration(560);

    gt.assembly_line("qs_gooware_computer")
        .itemInputs("4x gtnn:gooware_assembly", "8x gtnn:intravital_soc", "4x gtceu:normal_optical_pipe",
            "8x gtceu:neutronium_plate", "16x gtceu:advanced_smd_resistor")
        .inputFluids(`${gel} 2000`, `${solder} 1152`).itemOutputs("2x gtnn:gooware_computer")
        .EUt(uv).duration(1000)
        .stationResearch(b => b.researchStack(Item.of("gtnn:gooware_assembly")).CWUt(32).EUt(uv));

    gt.assembly_line("qs_gooware_mainframe")
        .itemInputs("8x gtnn:gooware_computer", "16x gtnn:intravital_soc", "8x kubejs:phase_lock_cell",
            "16x gtceu:quantium_plate", "16x gtceu:normal_optical_pipe", "16x gtceu:uhpic_chip")
        .inputFluids(`${gel} 4000`, `${solder} 2304`).itemOutputs("2x gtnn:gooware_mainframe")
        .EUt(uhv).duration(1500)
        .stationResearch(b => b.researchStack(Item.of("gtnn:gooware_computer")).CWUt(64).EUt(uhv));
});
