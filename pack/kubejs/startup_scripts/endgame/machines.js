StartupEvents.registry("block", event => {
    event.create("phase_pressure_casing").displayName("Quantium Pressure Casing")
        .textureAll("gtceu:block/casings/solid/machine_casing_stable_titanium")
        .hardness(5).requiresTool(true).tagBlock("minecraft:mineable/pickaxe");
    event.create("gravitational_casing").displayName("Gravitational Containment Casing")
        .textureAll("gtceu:block/casings/solid/machine_casing_robust_tungstensteel")
        .hardness(6).requiresTool(true).tagBlock("minecraft:mineable/pickaxe");
});

GTCEuStartupEvents.registry("gtceu:recipe_type", event => {
    event.create("planetary_sampling").category("planetary_sampling").setEUIO("in")
        .setMaxIOSize(3, 2, 2, 2).setSound(GTSoundEntries.MINER);
    event.create("phase_compression").category("phase_compression").setEUIO("in")
        .setMaxIOSize(4, 2, 3, 2).setSound(GTSoundEntries.ASSEMBLER);
    event.create("stellar_nucleosynthesis").category("stellar_nucleosynthesis").setEUIO("in")
        .setMaxIOSize(5, 2, 3, 2).setSound(GTSoundEntries.ASSEMBLER);
    event.create("gravitational_observation").category("gravitational_observation").setEUIO("in")
        .setMaxIOSize(5, 1, 3, 1).setSound(GTSoundEntries.ASSEMBLER);
});

GTCEuStartupEvents.registry("gtceu:machine", event => {
    const titanium = "gtceu:stable_machine_casing";
    const quantium = "kubejs:phase_pressure_casing";
    const gravity = "kubejs:gravitational_casing";
    const titaniumModel = "gtceu:block/casings/solid/machine_casing_stable_titanium";
    const gravityModel = "gtceu:block/casings/solid/machine_casing_robust_tungstensteel";

    function shell(casing) {
        return Predicates.blocks(casing).setMinGlobalLimited(12)
            .or(Predicates.abilities(PartAbility.IMPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.IMPORT_FLUIDS).setMaxGlobalLimited(4).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_FLUIDS).setMaxGlobalLimited(3).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.INPUT_ENERGY).setMaxGlobalLimited(2).setPreviewCount(1));
    }

    function machine(id, name, recipeType, tier, casing, model, overlay) {
        return event.create(id, "multiblock").langValue(name)
            .rotationState(RotationState.NON_Y_AXIS).recipeType(recipeType).tier(tier)
            .appearanceBlock(casing === gravity ? GTBlocks.CASING_TUNGSTENSTEEL_ROBUST : GTBlocks.CASING_TITANIUM_STABLE)
            .workableCasingModel(model, `gtceu:block/multiblock/${overlay}`);
    }

    machine("planetary_sampling_array", "Planetary Sampling Array", "planetary_sampling",
        GTValues.UV, titanium, titaniumModel, "bedrock_ore_miner")
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("CCC", "CSC", "CCC")
            .aisle("CCC", "RGR", "CCC")
            .aisle("CCC", "CAC", "CCC")
            .aisle("CCC", "CRC", "CCC")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(titanium))
            .where("R", Predicates.blocks("gtceu:titanium_frame"))
            .where("G", Predicates.blocks("gtceu:titanium_gearbox"))
            .where("A", Predicates.air()).build());

    machine("phase_compressor", "Superionic Phase Compressor", "phase_compression",
        GTValues.UV, titanium, titaniumModel, "implosion_compressor")
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("CCCCC", "CCSCC", "CCCCC")
            .aisle("CCCCC", "CGAGC", "CCCCC")
            .aisle("CCCCC", "CGPGC", "CCCCC")
            .aisle("CCCCC", "CGAGC", "CCCCC")
            .aisle("CCCCC", "CCCCC", "CCCCC")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(titanium))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("P", Predicates.blocks("gtceu:fusion_coil"))
            .where("A", Predicates.air()).build());

    machine("stellar_nucleosynthesis_chamber", "Stellar Nucleosynthesis Chamber",
        "stellar_nucleosynthesis", GTValues.UHV, quantium, titaniumModel, "fusion_reactor")
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("CCCCC", "CCSCC", "CCCCC")
            .aisle("CCCCC", "CGPGC", "CCCCC")
            .aisle("CPPPC", "CPAPC", "CPPPC")
            .aisle("CCCCC", "CGPGC", "CCCCC")
            .aisle("CCCCC", "CCCCC", "CCCCC")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(quantium))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("P", Predicates.blocks("gtceu:fusion_coil"))
            .where("A", Predicates.air()).build());

    machine("gravitational_observatory", "Gravitational Observatory", "gravitational_observation",
        GTValues.UEV, gravity, gravityModel, "assembly_line")
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("CCCCC", "CCSCC", "CCCCC")
            .aisle("CCCCC", "GRARG", "CCCCC")
            .aisle("CRRRC", "GRARG", "CRRRC")
            .aisle("CRRRC", "GRARG", "CRRRC")
            .aisle("CRRRC", "GRARG", "CRRRC")
            .aisle("CCCCC", "CGGGC", "CCCCC")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(gravity))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("R", Predicates.blocks("kubejs:phase_pressure_casing"))
            .where("A", Predicates.air()).build());
});
