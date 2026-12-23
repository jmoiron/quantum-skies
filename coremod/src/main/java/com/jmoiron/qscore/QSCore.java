package com.jmoiron.qscore;

import argent_matter.gcyr.common.data.GCYRNetworking;
import argent_matter.gcyr.common.networking.s2c.PacketSyncDysonSphereStatus;
import argent_matter.gcyr.data.loader.PlanetData;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.network.chat.Component;
import com.gregtechceu.gtceu.api.recipe.condition.RecipeConditionType;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.player.PlayerInteractEvent;
import net.minecraftforge.event.level.BlockEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockBehaviour;

@Mod(QSCore.ID)
public final class QSCore {
    public static final String ID = "qscore";
    public static final ResourceLocation SOL = new ResourceLocation("gcyr", "solar_system");
    public static final ResourceLocation PROXIMA = new ResourceLocation("gcyr", "proxima_centauri");
    public static final ResourceLocation BLACK_HOLE = new ResourceLocation("qscore", "black_hole");
    public static final ResourceLocation DEBRIS = new ResourceLocation("qscore", "home_debris");

    public QSCore() {
        var bus = FMLJavaModLoadingContext.get().getModEventBus();
        DeferredRegister<Block> blocks = DeferredRegister.create(ForgeRegistries.BLOCKS, ID);
        DeferredRegister<Item> items = DeferredRegister.create(ForgeRegistries.ITEMS, ID);
        var terminal = blocks.register("dyson_terminal",
                () -> new DysonTerminal(BlockBehaviour.Properties.of().strength(6).requiresCorrectToolForDrops()));
        items.register("dyson_terminal", () -> new BlockItem(terminal.get(), new Item.Properties()));
        blocks.register(bus);
        items.register(bus);
        bus.addGenericListener(RecipeConditionType.class, DysonCondition::register);
        MinecraftForge.EVENT_BUS.addListener(this::interact);
        MinecraftForge.EVENT_BUS.addListener(this::breakBlock);
        MinecraftForge.EVENT_BUS.addListener(this::placeBlock);
        MinecraftForge.EVENT_BUS.addListener(this::tick);
        MinecraftForge.EVENT_BUS.addListener(this::login);
    }

    public static ResourceLocation system(Level level) {
        if (level.dimension().location().equals(BLACK_HOLE)) return BLACK_HOLE;
        if (level.dimension().location().equals(DEBRIS)) return DEBRIS;
        return PlanetData.getPlanetFromLevelOrOrbit(level.dimension()).map(planet -> planet.solarSystem())
                .orElse(SOL);
    }

    public static boolean sunObscured(ServerLevel level) {
        return DysonNetwork.get(level.getServer()).isOperating(level.getServer(), system(level));
    }

    public static String item(ItemStack stack) {
        return BuiltInRegistries.ITEM.getKey(stack.getItem()).toString();
    }

    public static String block(Level level, BlockPos pos) {
        return BuiltInRegistries.BLOCK.getKey(level.getBlockState(pos).getBlock()).toString();
    }

    private void interact(PlayerInteractEvent.RightClickBlock event) {
        if (!(event.getEntity() instanceof ServerPlayer player)) return;
        ServerLevel level = player.serverLevel();
        BlockPos pos = event.getPos();
        ItemStack stack = event.getItemStack();
        if (WarpTravel.isLocked(level, pos)) {
            player.displayClientMessage(Component.literal("A warp transfer is in progress."), true);
            event.setCanceled(true);
            return;
        }
        String block = block(level, pos);
        boolean handled = switch (block) {
            case "kubejs:warp_core" -> WarpTravel.activate(player, pos, stack);
            case "qscore:dyson_terminal" -> DysonNetwork.get(level.getServer()).interact(player, pos, stack);
            case "gtceu:horizon_receiver" -> DysonNetwork.get(level.getServer()).link(player, pos, stack, true);
            case "gtceu:black_hole_harvester" -> DysonNetwork.get(level.getServer()).link(player, pos, stack, false);
            default -> false;
        };
        if (handled) {
            event.setCancellationResult(InteractionResult.SUCCESS);
            event.setCanceled(true);
        }
    }

    private void breakBlock(BlockEvent.BreakEvent event) {
        if (!(event.getPlayer() instanceof ServerPlayer player) || event.isCanceled()) return;
        var level = player.serverLevel();
        if (WarpTravel.isLocked(level, event.getPos())
                || (block(level, event.getPos()).equals("kubejs:warp_core")
                    && !WarpTravel.dismantle(player, event.getPos()))) {
            event.setCanceled(true);
        }
    }

    private void placeBlock(BlockEvent.EntityPlaceEvent event) {
        if (event.getLevel() instanceof ServerLevel level && WarpTravel.isLocked(level, event.getPos())) {
            event.setCanceled(true);
        }
    }

    private void login(PlayerEvent.PlayerLoggedInEvent event) {
        if (event.getEntity() instanceof ServerPlayer player) WarpTravel.rejoin(player);
    }

    private void tick(TickEvent.ServerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || event.getServer().getTickCount() % 20 != 0) return;
        DysonNetwork network = DysonNetwork.get(event.getServer());
        network.tick(event.getServer());
        WarpTravel.recover(event.getServer());
        // Use the pinned GCYR client packet. Periodic sync also covers late joins and orbit changes.
        for (ServerPlayer player : event.getServer().getPlayerList().getPlayers()) {
            GCYRNetworking.NETWORK.sendToPlayer(new PacketSyncDysonSphereStatus(
                    network.isOperating(event.getServer(), system(player.serverLevel()))), player);
        }
    }
}
