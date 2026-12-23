StartupEvents.registry("block", event => {
    event.create("phase_pressure_casing").displayName("Quantium Pressure Casing")
        .textureAll("kubejs:block/endgame/phase_pressure_casing")
        .hardness(5).requiresTool(true).tagBlock("minecraft:mineable/pickaxe");
    event.create("gravitational_casing").displayName("Gravitational Containment Casing")
        .textureAll("kubejs:block/endgame/gravitational_casing")
        .hardness(6).requiresTool(true).tagBlock("minecraft:mineable/pickaxe");
});

const QS_ObservationCWU = Java.loadClass("com.gregtechceu.gtceu.api.capability.recipe.CWURecipeCapability").CAP;

GTCEuStartupEvents.registry("gtceu:recipe_type", event => {
    event.create("planetary_sampling").category("planetary_sampling").setEUIO("in")
        .setMaxIOSize(3, 2, 2, 2).setSound(GTSoundEntries.MINER);
    event.create("phase_compression").category("phase_compression").setEUIO("in")
        .setMaxIOSize(4, 2, 3, 2).setSound(GTSoundEntries.ASSEMBLER);
    event.create("stellar_nucleosynthesis").category("stellar_nucleosynthesis").setEUIO("in")
        .setMaxIOSize(5, 2, 3, 2).setSound(GTSoundEntries.ASSEMBLER);
    event.create("gravitational_observation").category("gravitational_observation").setEUIO("in")
        .setMaxIOSize(5, 1, 3, 1).setMaxSize("in", QS_ObservationCWU, 1).setSound(GTSoundEntries.ASSEMBLER);
});

GTCEuStartupEvents.registry("gtceu:machine", event => {
    const titanium = "gtceu:stable_machine_casing";
    const quantium = "kubejs:phase_pressure_casing";
    const gravity = "kubejs:gravitational_casing";
    const casingTextures = "kubejs:block/endgame/";

    function shell(casing) {
        return Predicates.blocks(casing).setMinGlobalLimited(12)
            .or(Predicates.abilities(PartAbility.IMPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_ITEMS).setMaxGlobalLimited(2).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.IMPORT_FLUIDS).setMaxGlobalLimited(4).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.EXPORT_FLUIDS).setMaxGlobalLimited(3).setPreviewCount(1))
            .or(Predicates.abilities(PartAbility.INPUT_ENERGY).setMaxGlobalLimited(2).setPreviewCount(1));
    }

    function machine(id, name, recipeType, tier, texture, overlay, appearance) {
        return event.create(id, "multiblock").langValue(name)
            .rotationState(RotationState.NON_Y_AXIS).recipeType(recipeType).tier(tier)
            .appearanceBlock(appearance)
            .workableCasingModel(casingTextures + texture, `kubejs:block/endgame/${overlay}`);
    }

    // Tripod intake with a raised boom and twin outboard intakes.
    machine("planetary_sampling_array", "Planetary Sampling Array", "planetary_sampling",
        GTValues.UV, "sampling_array", "sampler", GTBlocks.CASING_TITANIUM_STABLE)
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("  CCC  ", "   S   ", "       ", "       ", "       ")
            .aisle(" CCCCC ", "  CGC  ", "   R   ", "       ", "       ")
            .aisle("CC   CC", "RC . CR", " R G R ", "  RRR  ", "   R   ")
            .aisle("CC   CC", " C . C ", "R  G  R", "RRRRRRR", "  GGG  ")
            .aisle("  CCC  ", "   R   ", "   R   ", "   R   ", "       ")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(titanium))
            .where("R", Predicates.blocks("gtceu:titanium_frame"))
            .where("G", Predicates.blocks("gtceu:titanium_gearbox"))
            .where(".", Predicates.air()).where(" ", Predicates.any()).build());

    // Two pressure columns with an open service bay and a crosshead above it.
    machine("phase_compressor", "Superionic Phase Compressor", "phase_compression",
        GTValues.UV, "phase_compressor", "compressor", GTBlocks.CASING_TITANIUM_STABLE)
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("  CCC  ", "   S   ", "       ", "       ", "       ", "       ")
            .aisle("CCCCCCC", "CC . CC", "CG . GC", "CP . PC", "CCC CCC", "  CCC  ")
            .aisle("CC   CC", "CG . GC", "CP . PC", "CP . PC", "CR . RC", "CCCCCCC")
            .aisle("CC   CC", "CC . CC", "CG . GC", "CP . PC", "CR . RC", " R   R ")
            .aisle(" C   C ", " R   R ", " R   R ", "       ", "       ", "       ")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(titanium))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("P", Predicates.blocks("gtceu:fusion_coil"))
            .where("R", Predicates.blocks("gtceu:titanium_frame"))
            .where(".", Predicates.air()).where(" ", Predicates.any()).build());

    // A horizontal fusion ring around an open core, with injector and service spurs.
    machine("stellar_nucleosynthesis_chamber", "Stellar Nucleosynthesis Chamber",
        "stellar_nucleosynthesis", GTValues.UHV, "phase_pressure_casing", "nucleosynthesis",
        () => Block.getBlock(quantium))
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("   CCC   ", "    S    ", "         ", "         ", "         ")
            .aisle("  CCCCC  ", "   CGC   ", "    P    ", "         ", "         ")
            .aisle(" CC   CC ", " CG...GC ", "  P...P  ", "  R   R  ", "         ")
            .aisle("CC     CC", "CG.....GC", "PP.....PP", " R     R ", " R     R ")
            .aisle("CC     CC", "CG.....GC", "PP.....PP", " R     R ", " R     R ")
            .aisle(" CC   CC ", " CG...GC ", "  P...P  ", "  R   R  ", "         ")
            .aisle("  CCCCC  ", "   CGC   ", "    P    ", "         ", "         ")
            .aisle("    C    ", "    R    ", "    R    ", "    R    ", "         ")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(quantium))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("P", Predicates.blocks("gtceu:fusion_coil"))
            .where("R", Predicates.blocks("gtceu:neutronium_frame"))
            .where(".", Predicates.air()).where(" ", Predicates.any()).build());

    // An open interferometer with a transverse baseline and two elevated end stations.
    machine("gravitational_observatory", "Gravitational Observatory", "gravitational_observation",
        GTValues.UEV, "gravitational_casing", "observatory", () => Block.getBlock(gravity))
        .pattern(definition => FactoryBlockPattern.start()
            .aisle("    CCC    ", "     S     ", "           ", "           ", "           ", "           ")
            .aisle("   CCCCC   ", "    CGC    ", "     G     ", "           ", "           ", "           ")
            .aisle("CC   C   CC", "CC   G   CC", "RG   .   GR", "GG   .   GG", " R   G   R ", " G       G ")
            .aisle("CCCCCCCCCCC", "CRRRRGRRRRC", "RG...G...GR", "GG...G...GG", "GG   G   GG", " G   G   G ")
            .aisle("CC   C   CC", "CC   G   CC", "RG   .   GR", "GG   .   GG", " R   G   R ", " G       G ")
            .aisle("    CCC    ", "     H     ", "     R     ", "     G     ", "     G     ", "           ")
            .where("S", Predicates.controller(Predicates.blocks(definition.get())))
            .where("C", shell(gravity))
            .where("G", Predicates.blocks("gtceu:fusion_glass"))
            .where("R", Predicates.blocks(quantium))
            .where("H", Predicates.blocks(gravity)
                .or(Predicates.abilities(PartAbility.COMPUTATION_DATA_RECEPTION).setMaxGlobalLimited(1).setPreviewCount(1)))
            .where(".", Predicates.air()).where(" ", Predicates.any()).build());
});
