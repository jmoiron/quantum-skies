ServerEvents.recipes(event => {
    const gt = event.recipes.gtceu;
    const uev = GTValues.VA[GTValues.UEV];
    const plasma = "gtceu:neutron_rich_plasma";
    const neutronFluid = "gtceu:degenerate_neutron_fluid";

    gt.assembler("qs_gravitational_casing")
        .itemInputs("4x kubejs:phase_pressure_casing", "6x gtceu:cosmic_neutronium_plate",
            "4x gtceu:stellar_flux_conductor_single_wire")
        .inputFluids(`${neutronFluid} 576`)
        .itemOutputs("4x kubejs:gravitational_casing").EUt(uev).duration(280);

    const modules = [
        ["aperture", "gtceu:uev_sensor", "gtnn:cosmic_smd_diode", "gtceu:fusion_glass"],
        ["clock", "gtceu:uev_emitter", "gtnn:cosmic_smd_resistor", "kubejs:cosmic_logic_die"],
        ["baseline", "gtceu:uev_field_generator", "gtnn:cosmic_smd_inductor", "kubejs:phase_pressure_casing"]
    ];
    modules.forEach(([module, part, smd, structure]) => {
        gt.assembly_line(`qs_observatory_${module}`)
            .itemInputs(`4x ${part}`, `32x ${smd}`, `16x ${structure}`, "8x gtnn:cosmic_processor",
                "16x gtceu:cosmic_neutronium_plate", "16x gtceu:stellar_flux_conductor_single_wire")
            .inputFluids(`${neutronFluid} 2304`, "gtceu:soldering_alloy 4608")
            .itemOutputs(`kubejs:observatory_${module}`).EUt(uev).duration(1600)
            .stationResearch(b => b.researchStack(Item.of(part)).CWUt(64).EUt(uev));
    });

    gt.assembly_line("qs_gravitational_observatory")
        .itemInputs("gtceu:uev_machine_hull", "gtceu:stellar_nucleosynthesis_chamber",
            "kubejs:observatory_aperture", "kubejs:observatory_clock", "kubejs:observatory_baseline",
            "16x gtnn:cosmic_processor", "16x kubejs:gravitational_casing")
        .inputFluids(`${neutronFluid} 4608`, "gtceu:soldering_alloy 9216")
        .itemOutputs("gtceu:gravitational_observatory").EUt(uev).duration(2400)
        .stationResearch(b => b.researchStack(Item.of("kubejs:cosmic_logic_die")).CWUt(96).EUt(uev));

    gt.gravitational_observation("qs_homeward_ephemeris")
        .dimension("gcyr:proxima_centauri_b_orbit")
        .notConsumable("kubejs:observatory_aperture").notConsumable("kubejs:observatory_clock")
        .notConsumable("kubejs:observatory_baseline")
        .itemInputs("gtceu:data_module", "8x gtnn:cosmic_processor")
        .inputFluids(`${plasma} 16000`, "gtceu:superionic_water 16000", "gtceu:superionic_ammonia 16000")
        .itemOutputs("kubejs:homeward_ephemeris").EUt(uev).duration(6000);
});
