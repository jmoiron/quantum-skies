ServerEvents.recipes(event => {
    if (!Platform.isLoaded("qscore")) return;
    const gt = event.recipes.gtceu;
    const orbit = Java.loadClass("argent_matter.gcyr.common.recipe.condition.OrbitCondition").INSTANCE;
    const DysonCondition = Java.loadClass("com.jmoiron.qscore.DysonCondition");
    const uv = GTValues.VA[GTValues.UV];
    const uhv = GTValues.VA[GTValues.UHV];
    const solder = "gtceu:soldering_alloy";

    gt.assembly_line("qs_stellar_observatory")
        .itemInputs("gtceu:phase_compressor", "4x gtnn:optical_assembly", "8x kubejs:superionic_pressure_liner",
            "8x gtceu:fusion_glass", "2x gtceu:computation_receiver_hatch", "4x gtceu:zpm_sensor")
        .inputFluids(`${solder} 2880`, "gtceu:superionic_water 4000")
        .itemOutputs("gtceu:stellar_observatory").EUt(uv).duration(1400)
        .stationResearch(b => b.researchStack(Item.of("gtnn:optical_assembly")).CWUt(48).EUt(uv));

    gt.stellar_navigation("qs_map_proxima").dimension("minecraft:overworld")
        .itemInputs("gtceu:data_module", "4x gtnn:optical_assembly", "2x gtceu:zpm_sensor")
        .inputFluids("gtceu:superionic_water 16000")
        .outputFluids("minecraft:water 12000").itemOutputs("kubejs:proxima_wayfinder")
        .CWUt(32).EUt(uv).duration(2400);

    gt.assembler("qs_warp_hull")
        .itemInputs("4x kubejs:saturn_ring_composite", "4x gtceu:tritanium_plate", "4x gtceu:kapton_e_foil")
        .inputFluids(`${solder} 576`).itemOutputs("8x kubejs:warp_hull").EUt(uv).duration(220);

    gt.assembly_line("qs_warp_core")
        .itemInputs("gtceu:uv_machine_hull", "4x kubejs:dilithium_crystal", "8x kubejs:phase_lock_cell",
            "4x gtceu:uv_field_generator", "8x gtnn:optical_assembly", "16x gtceu:quantium_plate")
        .inputFluids(`${solder} 4608`, "gtceu:superionic_ammonia 8000")
        .itemOutputs("kubejs:warp_core").EUt(uv).duration(1800)
        .stationResearch(b => b.researchStack(Item.of("kubejs:dilithium_crystal")).CWUt(64).EUt(uv));

    gt.assembler("qs_dilithium_charge")
        .itemInputs("2x kubejs:dilithium_crystal", "gtceu:uv_voltage_coil", "gtceu:quantium_plate")
        .inputFluids("gtceu:superionic_water 2000")
        .itemOutputs("2x kubejs:dilithium_charge").EUt(uv).duration(1600);

    // The coremod owns the new Dyson state. Upstream visual/elevator hardware is retained.
    ["build_dyson_sphere", "repair_dyson_sphere", "run_dyson_sphere_space", "run_dyson_sphere_not_space"]
        .forEach(id => event.remove({ id: `gcyr:dyson_controller/${id}` }));

    gt.assembly_line("qs_dyson_terminal")
        .itemInputs("gtceu:uhv_machine_hull", "8x gtnn:spintronic_processor", "8x kubejs:neutron_seed",
            "8x gtceu:uhv_field_generator", "16x gtceu:stellar_flux_conductor_single_wire")
        .inputFluids(`${solder} 4608`, "gtceu:metallic_hydrogen 4000")
        .itemOutputs("qscore:dyson_terminal").EUt(uhv).duration(1900)
        .stationResearch(b => b.researchStack(Item.of("gtnn:spintronic_processor")).CWUt(64).EUt(uhv));

    gt.assembler("qs_dyson_receiver")
        .itemInputs("gtceu:uhv_machine_hull", "2x gtceu:uhv_energy_output_hatch", "4x gtceu:uhv_emitter",
            "8x gtceu:stellar_flux_conductor_single_wire", "4x gtnn:spintronic_processor")
        .inputFluids(`${solder} 2304`).itemOutputs("gtceu:dyson_receiver").EUt(uhv).duration(800);

    // Supply both an ordinary hatch and a craftable four-amp alternative for the receiver.
    gt.assembler("qs_uhv_receiver_output")
        .itemInputs("2x gtceu:uhv_energy_output_hatch", "8x gtceu:stellar_flux_conductor_single_wire",
            "4x gtnn:spintronic_processor")
        .inputFluids(`${solder} 2304`).itemOutputs("gtceu:uhv_energy_output_hatch_4a").EUt(uhv).duration(800);

    const satellites = [
        ["collector", "gtceu:quantium_plate", "gtceu:uhv_electric_pump"],
        ["alignment", "kubejs:phase_lock_cell", "gtceu:uhv_sensor"],
        ["relay", "gtceu:stellar_flux_conductor_single_wire", "gtceu:uhv_emitter"]
    ];
    satellites.forEach(([payload, cargo, hardware], index) => {
        event.recipes.gcyr.space_elevator(`qs_dyson_launch_${payload}`)
            .addCondition(orbit).circuit(20 + index)
            .itemInputs("gcyr:empty_satellite", `4x ${cargo}`, hardware, "2x gtnn:spintronic_processor")
            .inputFluids("gtceu:metallic_hydrogen 1000")
            .itemOutputs(`4x kubejs:dyson_${payload}_satellite`).EUt(uhv).duration(520);
    });

    gt.dyson_receiver("qs_dyson_solar_generation")
        .circuit(1).addCondition(new DysonCondition(0))
        .EUt(-GTValues.V[GTValues.UHV], 4).duration(200);
});
