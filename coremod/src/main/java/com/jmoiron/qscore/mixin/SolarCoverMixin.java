package com.jmoiron.qscore.mixin;

import com.gregtechceu.gtceu.common.cover.CoverSolarPanel;
import com.jmoiron.qscore.QSCore;
import net.minecraft.server.level.ServerLevel;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = CoverSolarPanel.class, remap = false)
abstract class SolarCoverMixin {
    @Inject(method = "update", at = @At("HEAD"), cancellable = true)
    private void qscore$stopCoveredSolarInput(CallbackInfo ci) {
        CoverSolarPanel panel = (CoverSolarPanel) (Object) this;
        if (panel.coverHolder.getLevel() instanceof ServerLevel level && QSCore.sunObscured(level)) ci.cancel();
    }
}
