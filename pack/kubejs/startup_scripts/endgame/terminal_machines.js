const QS_HarvesterShape = Platform.isLoaded("qscore")
    ? Java.loadClass("com.jmoiron.qscore.HarvesterShape") : null;
const QS_CWU = Java.loadClass("com.gregtechceu.gtceu.api.capability.recipe.CWURecipeCapability").CAP;

StartupEvents.registry("block", event => {
    [
        ["warp_core", "Warp Core", "warp_core"],
        ["warp_hull", "Warp Hull", "warp_hull"],
        ["horizon_casing", "Horizon Casing", "horizon_casing"]
    ].forEach(([id, name, texture]) => {
        event.create(id).displayName(name).textureAll(`kubejs:block/endgame/${texture}`)
            .hardness(6).requiresTool(true).tagBlock("minecraft:mineable/pickaxe");
    });
});

GTCEuStartupEvents.registry("gtceu:recipe_type", event => {
    event.create("stellar_navigation").category("stellar_navigation").setEUIO("in")
        .setMaxIOSize(4, 1, 2, 1).setMaxSize("in", QS_CWU, 1).setSound(GTSoundEntries.ASSEMBLER);
    event.create("dyson_receiver").category("dyson_receiver").setEUIO("out").setMaxIOSize(1, 0, 0, 0);
    event.create("horizon_receiver").category("horizon_receiver").setEUIO("out").setMaxIOSize(1, 0, 0, 0);
    event.create("horizon_harvesting").category("horizon_harvesting").setEUIO("in")
        .setMaxIOSize(8, 2, 4, 2).setMaxSize("in", QS_CWU, 1).setSound(GTSoundEntries.ASSEMBLER);
});

GTCEuStartupEvents.registry("gtceu:machine", event => {
    if (!QS_HarvesterShape) return;

    const gravity = "kubejs:gravitational_casing";
    const horizon = "kubejs:horizon_casing";
    const pressure = "kubejs:phase_pressure_casing";
    const glass = "gtceu:fusion_glass";
    const coil = "gtceu:fusion_coil";

    function activeCasing(casing, power) {
        return Predicates.blocks(casing).setMinGlobalLimited(12)
            .or(Predicates.abilities(power).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.IMPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.IMPORT_FLUIDS).setMaxGlobalLimited(4).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_FLUIDS).setMaxGlobalLimited(2).setPreviewCount(1));
    }

    function machine(id, name, recipe, tier, casing, texture, overlay) {
        return event.create(id, "multiblock").langValue(name).rotationState(RotationState.NON_Y_AXIS)
            .recipeType(recipe).tier(tier).appearanceBlock(() => Block.getBlock(casing))
            .workableCasingModel(`kubejs:block/endgame/${texture}`, `kubejs:block/endgame/${overlay}`);
    }

    machine("stellar_observatory", "Stellar Observatory", "stellar_navigation", GTValues.UV,
        pressure, "phase_pressure_casing", "observatory")
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("  CCC  ", "   S   ", "       ", "       ")
            .aisle(" CCCCC ", "  GHG  ", "   P   ", "       ")
            .aisle("CCCCCCC", " C   C ", "  G G  ", "   G   ")
            .aisle("CC   CC", " G   G ", "  G G  ", "   G   ")
            .aisle(" CCCCC ", "  G G  ", "   G   ", "       ")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", activeCasing(pressure, PartAbility.INPUT_ENERGY))
            .where("G", Predicates.blocks(glass))
            .where("P", Predicates.blocks(coil))
            .where("H", Predicates.abilities(PartAbility.COMPUTATION_DATA_RECEPTION).setExactLimit(1))
            .where(" ", Predicates.any()).build());

    [
        ["dyson_receiver", "Dyson Power Receiver", GTValues.UHV],
        ["horizon_receiver", "Focused Dyson Receiver", GTValues.UXV]
    ].forEach(([id, name, tier]) => {
        const focused = tier === GTValues.UXV;
        machine(id, name, focused ? "horizon_receiver" : "dyson_receiver", tier,
            pressure, "phase_pressure_casing", "sampler").generator(true)
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("  CCC  ", "   S   ", "       ", "       ")
            .aisle(" CCCCC ", " C P C ", "   P   ", "       ")
            .aisle("CCCCCCC", "CC G CC", "  GGG  ", " GGGGG ")
            .aisle(" CCCCC ", " C   C ", " G   G ", "GG   GG")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", activeCasing(pressure, PartAbility.OUTPUT_ENERGY))
            .where("G", Predicates.blocks(glass))
            .where("P", Predicates.blocks(coil))
            .where(" ", Predicates.any()).build());
    });

    machine("black_hole_harvester", "Black Hole Harvester", "horizon_harvesting", GTValues.UXV,
        horizon, "horizon_casing", "nucleosynthesis")
        .pattern(definition => QS_HarvesterShape.aisles()
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", activeCasing(horizon, PartAbility.INPUT_ENERGY))
            .where("H", Predicates.blocks(gravity)
                .or(Predicates.abilities(PartAbility.COMPUTATION_DATA_RECEPTION).setMaxGlobalLimited(1).setPreviewCount(1)))
            .where("G", Predicates.blocks(glass))
            .where("P", Predicates.blocks(coil))
            .where(" ", Predicates.any()).build());
});
