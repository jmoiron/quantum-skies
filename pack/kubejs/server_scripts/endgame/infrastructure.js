ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const uv = GTValues.VA[GTValues.UV];
    const uhv = GTValues.VA[GTValues.UHV];
    const uev = GTValues.VA[GTValues.UEV];
    const solder = "gtceu:soldering_alloy";
    const fluxWire = "gtceu:stellar_flux_conductor_single_wire";
    const rtan = "gtceu:ruthenium_trinium_americium_neutronate_single_wire";

    [
        ["uhv", "uv", "quantium", rtan, "gtnn:optical_assembly", "gtceu:superionic_water", uv],
        ["uev", "uhv", "quantium", fluxWire, "gtnn:spintronic_assembly", "gtceu:metallic_hydrogen", uhv]
    ].forEach(([tier, previous, metal, wire, circuit, coolant, voltage]) => {
        const gtTier = `gtceu:${tier}_`;
        const prev = `gtceu:${previous}_`;
        const outputs = ["machine_casing", "machine_hull", "energy_input_hatch", "energy_output_hatch",
            "circuit_assembler", "assembler"];
        outputs.forEach(part => event.remove({ output: gtTier + part }));

        gt.assembler(`qs_${tier}_machine_casing`)
            .itemInputs(prev + "machine_casing", "4x kubejs:phase_pressure_casing",
                `4x gtceu:${metal}_plate`, `2x ${wire}`)
            .inputFluids(`${coolant} 500`).itemOutputs(`2x ${gtTier}machine_casing`).EUt(voltage).duration(300);

        gt.assembler(`qs_${tier}_machine_hull`)
            .itemInputs(gtTier + "machine_casing", `2x ${wire}`, "4x gtceu:kapton_e_foil")
            .inputFluids(`${solder} 576`).itemOutputs(gtTier + "machine_hull").EUt(voltage).duration(300);

        ["input", "output"].forEach(direction => {
            gt.assembly_line(`qs_${tier}_energy_${direction}_hatch`)
                .itemInputs(gtTier + "machine_hull", prev + `energy_${direction}_hatch`, `4x ${wire}`,
                    `2x ${circuit}`, "4x kubejs:phase_lock_cell")
                .inputFluids(`${solder} 1440`, `${coolant} 4000`)
                .itemOutputs(gtTier + `energy_${direction}_hatch`).EUt(voltage).duration(850)
                .stationResearch(b => b.researchStack(Item.of(prev + `energy_${direction}_hatch`))
                    .CWUt(tier === "uhv" ? 32 : 64).EUt(voltage));
        });

        ["circuit_assembler", "assembler"].forEach(machine => {
            gt.assembler(`qs_${tier}_${machine}`)
                .itemInputs(gtTier + "machine_hull", prev + machine, `4x ${circuit}`,
                    `2x ${prev}robot_arm`, `4x ${wire}`)
                .inputFluids(`${solder} 1152`).itemOutputs(gtTier + machine).EUt(voltage).duration(600);
        });
    });

    event.remove({ output: "gtceu:uhv_transformer_1a" });
    gt.assembler("qs_uhv_step_up_transformer")
        .itemInputs("gtceu:uhv_machine_hull", "gtceu:uv_transformer_1a", "4x gtnn:spintronic_assembly",
            "8x gtceu:stellar_flux_conductor_single_wire", "2x kubejs:phase_lock_cell")
        .inputFluids(`${solder} 1152`).itemOutputs("gtceu:uhv_transformer_1a").EUt(uhv).duration(650);

    const parts = [
        ["electric_motor", "gtceu:trinium_rod", "gtceu:fine_osmium_wire"],
        ["electric_pump", "gtceu:naquadah_normal_fluid_pipe", "gtceu:tritanium_ring"],
        ["conveyor_module", "gtceu:polybenzimidazole_plate", "gtceu:kapton_e_foil"],
        ["electric_piston", "gtceu:tritanium_rod", "gtceu:neutronium_plate"],
        ["robot_arm", "gtceu:long_neutronium_rod", "gtceu:trinium_gear"],
        ["sensor", "gtceu:diamond_lens", "gtceu:neutronium_plate"],
        ["emitter", "gtceu:neutronium_rod", "gtceu:normal_optical_pipe"],
        ["field_generator", "gtceu:gravi_star", "kubejs:phase_lock_cell"]
    ];
    [
        ["uhv", "uv", "quantium", rtan, "gtnn:optical_assembly", "gtceu:metallic_hydrogen", uhv],
        ["uev", "uhv", "cosmic_neutronium", fluxWire, "gtnn:cosmic_processor", "gtceu:degenerate_neutron_fluid", uev]
    ].forEach(([tier, previous, metal, wire, circuit, fluid, voltage]) => {
        parts.forEach(([part, structural, functional]) => {
            const output = `gtceu:${tier}_${part}`;
            const input = `gtceu:${previous}_${part}`;
            event.remove({ output: output });
            gt.assembly_line(`qs_${tier}_${part}`)
                .itemInputs(`2x ${input}`, `4x ${structural}`, `4x ${functional}`,
                    `4x gtceu:${metal}_plate`, `4x ${wire}`, `2x ${circuit}`)
                .inputFluids(`${solder} 1152`, `${fluid} 576`)
                .itemOutputs(`2x ${output}`).EUt(voltage).duration(550)
                .stationResearch(b => b.researchStack(Item.of(input)).CWUt(tier === "uhv" ? 32 : 64).EUt(voltage));
        });
    });
});
