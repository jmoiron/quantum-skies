package com.jmoiron.qscore;

import com.gregtechceu.gtceu.api.machine.trait.RecipeLogic;
import com.gregtechceu.gtceu.api.recipe.GTRecipe;
import com.gregtechceu.gtceu.api.recipe.RecipeCondition;
import com.gregtechceu.gtceu.api.recipe.condition.RecipeConditionType;
import com.gregtechceu.gtceu.api.GTCEuAPI;
import com.mojang.serialization.Codec;
import net.minecraft.network.chat.Component;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.server.level.ServerLevel;

public final class DysonCondition extends RecipeCondition<DysonCondition> {
    private static final Codec<DysonCondition> CODEC = Codec.intRange(0, 2).xmap(DysonCondition::new, c -> c.mode);
    private static final RecipeConditionType<DysonCondition> TYPE =
            new RecipeConditionType<>(() -> new DysonCondition(0), CODEC);
    private final int mode;

    public DysonCondition(boolean harvesting) {
        this(harvesting ? 1 : 0);
    }

    public DysonCondition(int mode) {
        this.mode = mode;
    }

    static void register(GTCEuAPI.RegisterEvent<String, RecipeConditionType<?>> event) {
        event.register("qscore_dyson", TYPE);
    }

    @Override public RecipeConditionType<DysonCondition> getType() {
        return TYPE;
    }

    @Override public Component getTooltips() {
        return Component.literal(switch (mode) {
            case 1 -> "Requires a live Proxima Dyson allocation";
            case 2 -> "Receives the focused Proxima beam in Black Hole orbit";
            default -> "Requires a local Dyson array in generation mode";
        });
    }

    @Override protected boolean testCondition(GTRecipe recipe, RecipeLogic logic) {
        if (!(logic.getMachine().getLevel() instanceof ServerLevel level)) return true;
        boolean running = logic.getLastRecipe() == recipe && logic.isWorkingEnabled();
        BlockPos controller = logic.getMachine().getPos();
        boolean authorized = DysonNetwork.get(level.getServer()).authorize(level, controller, mode, running);
        if (authorized && mode == 1 && running && level.getGameTime() % 20 == 0) {
            BlockPos hub = controller.relative(logic.getMachine().getFrontFacing().getOpposite(), 20);
            double radius = recipe.id.getPath().endsWith("qs_charge") ? 6 : 18;
            for (int point = 0; point < 12; point++) {
                double angle = point * Math.PI / 6 + level.getGameTime() * 0.02;
                level.sendParticles(ParticleTypes.END_ROD, hub.getX() + 0.5 + Math.cos(angle) * radius,
                        hub.getY() + 2 + point % 4, hub.getZ() + 0.5 + Math.sin(angle) * radius,
                        1, 0, 0, 0, 0);
            }
        }
        return authorized;
    }

    @Override public DysonCondition createTemplate() {
        return new DysonCondition(mode);
    }
}
