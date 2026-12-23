package com.jmoiron.qscore.mixin;

import argent_matter.gcyr.api.space.planet.Planet;
import argent_matter.gcyr.common.entity.RocketEntity;
import com.jmoiron.qscore.QSCore;
import net.minecraft.network.chat.Component;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.level.Level;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

@Mixin(value = RocketEntity.class, remap = false)
abstract class RocketRouteMixin {
    @Shadow public abstract Planet getDestination();

    @Inject(method = "startRocket", at = @At(value = "INVOKE",
            target = "Largent_matter/gcyr/common/entity/RocketEntity;getDestination()Largent_matter/gcyr/api/space/planet/Planet;",
            ordinal = 0), cancellable = true, require = 1)
    private void qscore$keepRocketsLocal(CallbackInfo ci) {
        RocketEntity rocket = (RocketEntity) (Object) this;
        Level level = rocket.level();
        Planet planet = getDestination();
        if (planet != null && QSCore.system(level).equals(planet.solarSystem())) return;
        if (rocket.getFirstPassenger() instanceof Player player) {
            player.displayClientMessage(Component.literal("Ordinary rockets stay within their star system. Use a Warp Core."), true);
        }
        ci.cancel();
    }
}
