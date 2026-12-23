package com.jmoiron.qscore;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.core.GlobalPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.saveddata.SavedData;

final class DysonNetwork extends SavedData {
    private static final String TERMINAL = "qscore:dyson_terminal";
    private static final String[] PAYLOADS = {"collector", "alignment", "relay"};
    private static final int STOCK_CAP = 32;
    private static final int CYCLE_TICKS = 6000;
    private static final int LEASE_TICKS = 100;
    private final Map<ResourceLocation, Array> arrays = new HashMap<>();

    static DysonNetwork get(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(DysonNetwork::load, DysonNetwork::new,
                "qscore_dyson_network");
    }

    private static final class Array {
        final UUID owner;
        final GlobalPos terminal;
        final int[] stock = new int[3];
        boolean harvest;
        int fault = -1;
        int cycles;
        int work;
        GlobalPos receiver;
        long leaseUntil;
        GlobalPos linkedHarvester;
        GlobalPos linkedBeam;
        GlobalPos beam;
        long beamUntil;

        Array(UUID owner, GlobalPos terminal) {
            this.owner = owner;
            this.terminal = terminal;
        }

        boolean operational() {
            return fault < 0;
        }
    }

    boolean interact(ServerPlayer player, BlockPos pos, ItemStack stack) {
        ServerLevel level = player.serverLevel();
        ResourceLocation system = QSCore.system(level);
        GlobalPos terminal = GlobalPos.of(level.dimension(), pos);
        if (!argent_matter.gcyr.data.loader.PlanetData.isOrbitLevel(level.dimension())) {
            return message(player, "Commission Dyson arrays in a registered orbit.");
        }
        Array array = arrays.get(system);
        if (array == null && player.isShiftKeyDown() && stack.isEmpty()) {
            if (legacyOperating(level.getServer(), system)) {
                return message(player, "Deactivate the existing GCYR Dyson controller before commissioning this array.");
            }
            Array commissioned = new Array(player.getUUID(), terminal);
            commissioned.fault = 0;
            arrays.put(system, commissioned);
            setDirty();
            return message(player, "Dyson terminal commissioned. Supply all three satellite payloads to start.");
        }
        if (array == null) return message(player, "Sneak-use with an empty hand to claim this system's terminal.");
        if (!array.terminal.equals(terminal)) return message(player, "This system already has a Dyson terminal.");
        if (!array.owner.equals(player.getUUID()) && !player.hasPermissions(2)) {
            return message(player, "This terminal belongs to another player.");
        }
        int slot = payload(stack);
        if (slot >= 0 && deposit(array, slot, stack)) {
            updated(level, pos);
            return message(player, status(array));
        }
        if (player.isShiftKeyDown() && stack.isEmpty()) {
            array.harvest = !array.harvest;
            array.receiver = null;
            array.leaseUntil = 0;
            array.beam = null;
            array.beamUntil = 0;
            updated(level, pos);
        }
        return message(player, status(array));
    }

    boolean link(ServerPlayer player, BlockPos pos, ItemStack stack, boolean beam) {
        if (!QSCore.item(stack).equals("kubejs:black_hole_wayfinder")) return false;
        ServerLevel level = player.serverLevel();
        if (!level.dimension().location().equals(QSCore.BLACK_HOLE)) {
            return message(player, "Focus the beam from Black Hole orbit.");
        }
        Array array = arrays.get(QSCore.PROXIMA);
        if (array == null) return message(player, "Commission the Proxima array first.");
        if (!array.owner.equals(player.getUUID()) && !player.hasPermissions(2)) {
            return message(player, "Only the Proxima Dyson owner can reassign this beam.");
        }
        GlobalPos target = GlobalPos.of(level.dimension(), pos);
        if (beam) {
            array.linkedBeam = target;
            array.beam = null;
            array.beamUntil = 0;
        } else {
            array.linkedHarvester = target;
            array.receiver = null;
            array.leaseUntil = 0;
        }
        setDirty();
        return message(player, beam ? "Focused Dyson receiver linked." : "Black Hole Harvester linked.");
    }

    boolean isOperating(MinecraftServer server, ResourceLocation system) {
        Array array = arrays.get(system);
        return array == null ? legacyOperating(server, system) : array.operational() && online(server, array);
    }

    private static boolean legacyOperating(MinecraftServer server, ResourceLocation system) {
        for (var planet : argent_matter.gcyr.data.loader.PlanetData.getSolarSystemPlanets(system)) {
            ServerLevel base = server.getLevel(planet.level());
            if (base == null) continue;
            var old = argent_matter.gcyr.api.capability.GCYRCapabilityHelper.getDysonSystem(base);
            if (old != null && old.isDysonSphereActive() && !old.activeDysonSphere().isCollapsed()
                    && old.activeDysonSphere().getControllerPos() != null) return true;
            return false;
        }
        return false;
    }

    boolean authorize(ServerLevel level, BlockPos pos, int mode, boolean running) {
        boolean harvesting = mode != 0;
        ResourceLocation system = harvesting ? QSCore.PROXIMA : QSCore.system(level);
        if (harvesting && !level.dimension().location().equals(QSCore.BLACK_HOLE)) return false;
        Array array = arrays.get(system);
        if (array == null || array.harvest != harvesting || !array.operational()
                || !online(level.getServer(), array)) return false;
        GlobalPos requester = GlobalPos.of(level.dimension(), pos);
        if (!harvesting && (!requester.dimension().equals(array.terminal.dimension())
                || pos.distSqr(array.terminal.pos()) > 64L * 64L)) return false;
        long now = level.getServer().overworld().getGameTime();
        if (mode == 2) {
            if (!requester.equals(array.linkedBeam)) return false;
            if (array.leaseUntil > now && pos.distSqr(array.receiver.pos()) > 64L * 64L) return false;
            if (array.beamUntil > now && !requester.equals(array.beam)) return false;
            if (running && (!requester.equals(array.beam) || array.beamUntil - now < LEASE_TICKS / 2)) {
                array.beam = requester;
                array.beamUntil = now + LEASE_TICKS;
                setDirty();
            }
            return true;
        }
        if (mode == 1 && (!requester.equals(array.linkedHarvester) || array.beamUntil <= now
                || pos.distSqr(array.beam.pos()) > 64L * 64L)) return false;
        if (array.leaseUntil > now && !requester.equals(array.receiver)) return false;
        if (running) {
            // Refresh once per second rather than dirtying world data every recipe tick.
            if (!requester.equals(array.receiver) || array.leaseUntil - now < LEASE_TICKS / 2) {
                array.receiver = requester;
                array.leaseUntil = now + LEASE_TICKS;
                setDirty();
            }
        }
        return true;
    }

    int signal(ServerLevel level, BlockPos pos, Direction side) {
        Array array = arrays.get(QSCore.system(level));
        if (array == null || !array.terminal.equals(GlobalPos.of(level.dimension(), pos))) return 0;
        int channel = switch (side) {
            case NORTH -> 0;
            case EAST -> 1;
            case SOUTH -> 2;
            default -> -1;
        };
        return channel < 0 ? (array.operational() ? 15 : 0)
                : (array.fault == channel || array.stock[channel] < 2 ? 15 : 0);
    }

    void tick(MinecraftServer server) {
        var entries = arrays.entrySet().iterator();
        while (entries.hasNext()) {
            Array array = entries.next().getValue();
            ServerLevel level = server.getLevel(array.terminal.dimension());
            BlockPos pos = array.terminal.pos();
            if (level == null || !level.hasChunkAt(pos)) continue;
            if (!QSCore.block(level, pos).equals(TERMINAL)) {
                entries.remove();
                setDirty();
                continue;
            }
            boolean changed = loadSupply(level, pos.below(), array);
            if (array.operational() && Math.max(array.leaseUntil, array.beamUntil) > server.overworld().getGameTime()) {
                array.work += 20;
                changed = true;
                if (array.work >= CYCLE_TICKS) {
                    array.work = 0;
                    array.cycles++;
                    int upkeep = array.cycles % PAYLOADS.length;
                    if (array.stock[upkeep] > 0) array.stock[upkeep]--;
                    else array.fault = upkeep;
                    if (array.fault < 0 && level.random.nextInt(3) == 0) {
                        array.fault = level.random.nextInt(PAYLOADS.length);
                    }
                }
            }
            if (changed) updated(level, pos);
        }
    }

    private boolean loadSupply(ServerLevel level, BlockPos pos, Array array) {
        if (!(level.getBlockEntity(pos) instanceof Container supply)) return false;
        for (int i = 0; i < supply.getContainerSize(); i++) {
            ItemStack stack = supply.getItem(i);
            int slot = payload(stack);
            if (slot >= 0 && deposit(array, slot, stack)) {
                supply.setChanged();
                return true;
            }
        }
        return false;
    }

    private boolean deposit(Array array, int stock, ItemStack stack) {
        if (stack.isEmpty() || array.stock[stock] >= STOCK_CAP) return false;
        stack.shrink(1);
        array.stock[stock]++;
        if (array.fault >= 0 && array.stock[array.fault] > 0
                && (array.cycles > 0 || (array.stock[0] > 0 && array.stock[1] > 0 && array.stock[2] > 0))) {
            array.stock[array.fault]--;
            array.fault = -1;
        }
        return true;
    }

    private static boolean online(MinecraftServer server, Array array) {
        ServerLevel level = server.getLevel(array.terminal.dimension());
        return level != null && level.hasChunkAt(array.terminal.pos())
                && QSCore.block(level, array.terminal.pos()).equals(TERMINAL);
    }

    private void updated(ServerLevel level, BlockPos pos) {
        setDirty();
        level.updateNeighborsAt(pos, level.getBlockState(pos).getBlock());
    }

    private static int payload(ItemStack stack) {
        String id = QSCore.item(stack);
        for (int i = 0; i < PAYLOADS.length; i++) {
            if (id.equals("kubejs:dyson_" + PAYLOADS[i] + "_satellite")) return i;
        }
        return -1;
    }

    private static String status(Array array) {
        String mode = array.harvest ? "Harvester allocation" : "Solar generation";
        String condition = array.fault < 0 ? "operational" : "awaiting " + PAYLOADS[array.fault] + " payload";
        return "%s | %s | collector %d, alignment %d, relay %d".formatted(
                mode, condition, array.stock[0], array.stock[1], array.stock[2]);
    }

    private static boolean message(ServerPlayer player, String text) {
        player.displayClientMessage(Component.literal(text), true);
        return true;
    }

    private static DysonNetwork load(CompoundTag tag) {
        DysonNetwork network = new DysonNetwork();
        for (Tag value : tag.getList("arrays", Tag.TAG_COMPOUND)) {
            CompoundTag entry = (CompoundTag) value;
            Array array = new Array(entry.getUUID("owner"), readPos(entry.getCompound("terminal")));
            int[] stock = entry.getIntArray("stock");
            System.arraycopy(stock, 0, array.stock, 0, Math.min(stock.length, array.stock.length));
            array.fault = entry.getInt("fault");
            array.work = entry.getInt("work");
            array.cycles = entry.getInt("cycles");
            array.harvest = entry.getBoolean("harvest");
            array.leaseUntil = entry.getLong("lease");
            if (entry.contains("receiver")) array.receiver = readPos(entry.getCompound("receiver"));
            if (entry.contains("linked_harvester")) array.linkedHarvester = readPos(entry.getCompound("linked_harvester"));
            if (entry.contains("linked_beam")) array.linkedBeam = readPos(entry.getCompound("linked_beam"));
            array.beamUntil = entry.getLong("beam_until");
            if (entry.contains("beam")) array.beam = readPos(entry.getCompound("beam"));
            network.arrays.put(new ResourceLocation(entry.getString("system")), array);
        }
        return network;
    }

    @Override public CompoundTag save(CompoundTag tag) {
        ListTag entries = new ListTag();
        arrays.forEach((system, array) -> {
            CompoundTag entry = new CompoundTag();
            entry.putString("system", system.toString());
            entry.putUUID("owner", array.owner);
            entry.put("terminal", writePos(array.terminal));
            entry.putIntArray("stock", array.stock);
            entry.putInt("fault", array.fault);
            entry.putInt("work", array.work);
            entry.putInt("cycles", array.cycles);
            entry.putBoolean("harvest", array.harvest);
            entry.putLong("lease", array.leaseUntil);
            if (array.receiver != null) entry.put("receiver", writePos(array.receiver));
            if (array.linkedHarvester != null) entry.put("linked_harvester", writePos(array.linkedHarvester));
            if (array.linkedBeam != null) entry.put("linked_beam", writePos(array.linkedBeam));
            entry.putLong("beam_until", array.beamUntil);
            if (array.beam != null) entry.put("beam", writePos(array.beam));
            entries.add(entry);
        });
        tag.putInt("version", 1);
        tag.put("arrays", entries);
        return tag;
    }

    static CompoundTag writePos(GlobalPos pos) {
        CompoundTag tag = new CompoundTag();
        tag.putString("dimension", pos.dimension().location().toString());
        tag.putLong("position", pos.pos().asLong());
        return tag;
    }

    static GlobalPos readPos(CompoundTag tag) {
        return GlobalPos.of(ResourceKey.create(Registries.DIMENSION, new ResourceLocation(tag.getString("dimension"))),
                BlockPos.of(tag.getLong("position")));
    }
}
