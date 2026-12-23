package com.jmoiron.qscore.mixin;

import argent_matter.gcyr.GCYRClient;
import argent_matter.gcyr.client.dimension.renderer.ModSkyRenderer;
import argent_matter.gcyr.client.dimension.renderer.SkyUtil;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.resources.ResourceLocation;
import org.joml.Vector3f;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Redirect;

@Mixin(value = ModSkyRenderer.class, remap = false)
abstract class DysonSkyMixin {
    @Redirect(method = "render", at = @At(value = "INVOKE",
            target = "Largent_matter/gcyr/client/dimension/renderer/SkyUtil;render(Lcom/mojang/blaze3d/vertex/PoseStack;Lcom/mojang/blaze3d/vertex/BufferBuilder;Lnet/minecraft/resources/ResourceLocation;ILorg/joml/Vector3f;FZ)V"),
            require = 1)
    private void qscore$hideStar(PoseStack pose, BufferBuilder buffer, ResourceLocation texture,
                                  int colour, Vector3f rotation, float scale, boolean blend) {
        String path = texture.getPath();
        if (GCYRClient.isDysonSphereActive && (path.equals("textures/sky/sun.png")
                || path.equals("textures/sky/proxima_centauri.png"))) return;
        SkyUtil.render(pose, buffer, texture, colour, rotation, scale, blend);
    }
}
