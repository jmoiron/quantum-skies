ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const uv = GTValues.VA[GTValues.UV];
    const uhv = GTValues.VA[GTValues.UHV];
    const uev = GTValues.VA[GTValues.UEV];
    const water = "gtceu:superionic_water";
    const ammonia = "gtceu:superionic_ammonia";
    const hydrogen = "gtceu:metallic_hydrogen";
    const orbit = Java.loadClass("argent_matter.gcyr.common.recipe.condition.OrbitCondition").INSTANCE;

    // Keep the native GT-- items and circuit tags while giving them pack-specific recipes.
    const outputs = [
        "optical_circuit_board", "optical_printed_circuit_board", "optical_imc_board", "photoelectron_soc",
        "optical_processor", "optical_assembly", "optical_computer",
        "spintronic_circuit_board", "spintronic_printed_circuit_board", "spintronic_processor", "spintronic_assembly",
        "cosmic_processor"
    ];
    const families = [
        ["optical", uv, water, [
            "gtceu:diamond_dust", "gtceu:graphene_foil", "gtceu:quantium_foil",
            "gtceu:selenium_dust", "gtceu:fine_osmium_wire"
        ]],
        ["spintronic", uhv, hydrogen, [
            "gtceu:ferrimagnetic_concentrate_dust", "gtceu:quantium_foil", "gtceu:proximian_isotope_concentrate_dust",
            "gtceu:tellurium_dust", "gtceu:stellar_flux_conductor_single_wire"
        ]],
        ["cosmic", uev, "gtceu:degenerate_neutron_fluid", [
            "gtceu:cosmic_neutronium_foil", "gtceu:mass_defect_residue_dust", "gtceu:cosmic_neutronium_plate",
            "gtceu:proximian_isotope_concentrate_dust", "gtceu:stellar_flux_conductor_single_wire"
        ]]
    ];
    const kinds = ["transistor", "resistor", "capacitor", "diode", "inductor"];
    families.forEach(([family]) => kinds.forEach(kind => outputs.push(`${family}_smd_${kind}`)));
    outputs.forEach(id => event.remove({ output: `gtnn:${id}` }));

    families.forEach(([family, voltage, fluid, materials]) => {
        kinds.forEach((kind, index) => {
            const previous = { optical: "advanced", spintronic: "optical", cosmic: "spintronic" }[family];
            const smd = previous === "advanced" ? "gtceu:advanced_smd" : `gtnn:${previous}_smd`;
            gt.assembler(`qs_${family}_smd_${kind}`)
                .itemInputs(`4x ${materials[index]}`, `4x ${smd}_${kind}`)
                .inputFluids(`${fluid} 288`)
                .itemOutputs(`16x gtnn:${family}_smd_${kind}`).EUt(voltage).duration(240);
        });
    });

    gt.phase_compression("qs_optical_substrate")
        .itemInputs("4x gtceu:quantium_foil", "4x gtceu:silicon_dioxide_dust", "4x gtceu:kapton_e_foil")
        .inputFluids(`${water} 500`).itemOutputs("4x gtnn:optical_circuit_board").EUt(uv).duration(320);

    gt.large_chemical_reactor("qs_etch_optical_substrate")
        .itemInputs("4x gtnn:optical_circuit_board", "8x gtceu:osmium_foil")
        .inputFluids("gtceu:oleum 1000")
        .itemOutputs("4x gtnn:optical_printed_circuit_board").EUt(uv).duration(240);

    gt.assembler("qs_optical_imc")
        .itemInputs("gtnn:optical_printed_circuit_board", "gtnn:intravital_soc",
            "gtnn:gooware_assembly", "4x gtceu:normal_optical_pipe", "4x gtnn:optical_smd_diode")
        .inputFluids("gtceu:kapton_e 144").itemOutputs("2x gtnn:optical_imc_board").EUt(uv).duration(260);

    gt.laser_engraver("qs_photoelectron_soc")
        .itemInputs("gtceu:neutronium_wafer").notConsumable("gtceu:diamond_lens")
        .itemOutputs("4x gtnn:photoelectron_soc").EUt(uv).duration(400);

    gt.circuit_assembler("qs_optical_processor")
        .itemInputs("gtnn:optical_printed_circuit_board", "gtnn:photoelectron_soc", "2x gtnn:optical_smd_transistor",
            "2x gtnn:optical_smd_resistor", "2x gtnn:optical_smd_diode", "2x gtceu:fine_osmium_wire")
        .inputFluids("gtceu:soldering_alloy 144").itemOutputs("2x gtnn:optical_processor").EUt(uv).duration(320);

    gt.circuit_assembler("qs_optical_assembly")
        .addCondition(orbit)
        .itemInputs("4x gtnn:optical_processor", "2x gtnn:optical_imc_board", "8x gtnn:optical_smd_capacitor",
            "8x gtnn:optical_smd_inductor", "4x gtceu:normal_optical_pipe")
        .inputFluids("gtceu:soldering_alloy 576").itemOutputs("2x gtnn:optical_assembly").EUt(uv).duration(600);

    gt.assembly_line("qs_optical_computer")
        .itemInputs("4x gtnn:optical_assembly", "2x gtnn:optical_imc_board", "4x kubejs:phase_lock_cell",
            "16x gtnn:optical_smd_diode", "16x gtceu:normal_optical_pipe", "8x gtceu:quantium_plate")
        .inputFluids("gtceu:soldering_alloy 1152", `${hydrogen} 2000`)
        .itemOutputs("2x gtnn:optical_computer").EUt(uhv).duration(1200)
        .stationResearch(b => b.researchStack(Item.of("gtnn:optical_assembly")).CWUt(64).EUt(uhv));

    gt.phase_compression("qs_spintronic_substrate")
        .itemInputs("4x gtceu:quantium_foil", "4x gtceu:ferrimagnetic_concentrate_dust",
            "4x gtceu:proximian_isotope_concentrate_dust")
        .inputFluids(`${ammonia} 1000`).itemOutputs("4x gtnn:spintronic_circuit_board").EUt(uhv).duration(420);

    gt.large_chemical_reactor("qs_etch_spintronic_substrate")
        .itemInputs("4x gtnn:spintronic_circuit_board", "8x gtceu:quantium_foil")
        .inputFluids("gtceu:oleum 2000")
        .itemOutputs("4x gtnn:spintronic_printed_circuit_board").EUt(uhv).duration(300);

    gt.stellar_nucleosynthesis("qs_spin_memory")
        .itemInputs("kubejs:proximian_isotope_target", "4x gtnn:photoelectron_soc")
        .inputFluids("gtceu:neutron_rich_plasma 1000", `${hydrogen} 500`)
        .itemOutputs("4x kubejs:spin_memory_die").EUt(uhv).duration(420);

    gt.circuit_assembler("qs_spintronic_processor")
        .itemInputs("gtnn:spintronic_printed_circuit_board", "kubejs:spin_memory_die", "4x gtnn:spintronic_smd_transistor",
            "4x gtnn:spintronic_smd_resistor", "4x gtnn:spintronic_smd_diode", "2x gtceu:stellar_flux_conductor_single_wire")
        .inputFluids("gtceu:soldering_alloy 288").itemOutputs("4x gtnn:spintronic_processor").EUt(uhv).duration(360);

    gt.circuit_assembler("qs_spintronic_assembly")
        .addCondition(orbit)
        .itemInputs("4x gtnn:spintronic_processor", "2x kubejs:spin_memory_die", "8x gtnn:spintronic_smd_capacitor",
            "8x gtnn:spintronic_smd_inductor", "4x gtceu:stellar_flux_conductor_single_wire")
        .inputFluids("gtceu:soldering_alloy 576").itemOutputs("4x gtnn:spintronic_assembly").EUt(uhv).duration(600);

    gt.stellar_nucleosynthesis("qs_cosmic_logic_die")
        .itemInputs("2x gtceu:cosmic_neutronium_foil", "2x kubejs:spin_memory_die")
        .inputFluids("gtceu:degenerate_neutron_fluid 288", `${water} 1000`)
        .itemOutputs("4x kubejs:cosmic_logic_die").EUt(uev).duration(480);

    gt.circuit_assembler("qs_cosmic_processor")
        .addCondition(orbit)
        .itemInputs("gtnn:spintronic_printed_circuit_board", "kubejs:cosmic_logic_die",
            "4x gtnn:cosmic_smd_transistor", "4x gtnn:cosmic_smd_resistor",
            "4x gtnn:cosmic_smd_diode", "2x gtceu:stellar_flux_conductor_single_wire")
        .inputFluids("gtceu:soldering_alloy 288").itemOutputs("8x gtnn:cosmic_processor").EUt(uev).duration(420);
});
