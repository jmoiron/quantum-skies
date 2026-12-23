package com.jmoiron.qscore;

import argent_matter.gcyr.data.loader.PlanetData;
import argent_matter.gcyr.api.capability.GCYRCapabilityHelper;
import argent_matter.gcyr.api.capability.ISpaceStationHolder;
import argent_matter.gcyr.api.space.station.SpaceStation;
import argent_matter.gcyr.common.item.PlanetIdChipBehaviour;
import com.mojang.logging.LogUtils;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.core.GlobalPos;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.nbt.ListTag;
import net.minecraft.nbt.NbtUtils;
import net.minecraft.nbt.Tag;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.block.entity.SignBlockEntity;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.saveddata.SavedData;
import net.minecraft.world.phys.AABB;
import org.slf4j.Logger;

final class WarpTravel extends SavedData {
    private static final Logger LOGGER = LogUtils.getLogger();
    private static final String HULL = "kubejs:warp_hull";
    private static final String CORE = "kubejs:warp_core";
    private static final String CHARGE = "kubejs:dilithium_charge";
    private static final String STATION = "gcyrextras:spacestation_core";
    private static final Set<String> SHIP = Set.of(HULL, CORE, STATION, "minecraft:barrel",
            "minecraft:glass", "minecraft:tinted_glass", "minecraft:sea_lantern", "gtceu:fusion_glass");
    private static final BlockPos CHARGE_BAY = new BlockPos(0, 0, 1);
    private static final int SHIFT = 256;

    private final Map<GlobalPos, UUID> owners = new HashMap<>();
    private final Map<UUID, Map<ResourceKey<net.minecraft.world.level.Level>, GlobalPos>> berths = new HashMap<>();
    private final Set<GlobalPos> wrecks = new HashSet<>();
    private CompoundTag pending;
    private int nextBerth;

    private static WarpTravel get(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(WarpTravel::load, WarpTravel::new,
                "qscore_warp_travel");
    }

    static boolean activate(ServerPlayer player, BlockPos core, ItemStack card) {
        ServerLevel source = player.serverLevel();
        MinecraftServer server = source.getServer();
        WarpTravel travel = get(server);
        if (travel.pending != null) {
            return message(player, "A warp transaction is recovering. Wait for its destination to clear.");
        }
        if (!canDepart(source)) return message(player, "The Warp Core can operate from orbit or a warp anchorage.");
        GlobalPos origin = GlobalPos.of(source.dimension(), core);
        UUID owner = travel.owners.get(origin);
        if (card.isEmpty() && player.isShiftKeyDown() && owner == null) {
            travel.owners.put(origin, player.getUUID());
            travel.setDirty();
            return message(player, "Warp Core claimed. Install a dilithium charge barrel one block south.");
        }
        if (!player.getUUID().equals(owner) && !player.hasPermissions(2)) {
            return message(player, "Sneak-use an unclaimed core with an empty hand. Only its owner can activate it.");
        }
        if (QSCore.item(card).equals("gcyr:id_chip")) {
            int station = stationAt(source, core);
            if (station == SpaceStation.ID_EMPTY) return message(player, "This berth has no local rocket docking slot.");
            // Aim the local rocket beside the hull rather than at its controller.
            PlanetIdChipBehaviour.setSavedPosition(card, source.dimension(), core.offset(0, 3, -8));
            PlanetIdChipBehaviour.setSpaceStation(card, station);
            return message(player, "ID chip set to this ship's registered orbital berth.");
        }
        if (QSCore.system(source).equals(QSCore.SOL) && stationAt(source, core) == SpaceStation.ID_EMPTY) {
            return message(player, "Deploy the ship at a registered GCYR station berth first.");
        }
        ResourceLocation destinationId = route(source, QSCore.item(card));
        if (destinationId == null) return message(player, "This wayfinder does not connect to the current orbit.");
        ServerLevel destination = server.getLevel(ResourceKey.create(Registries.DIMENSION, destinationId));
        if (destination == null) return message(player, "The destination dimension is unavailable.");

        // Refuse before charging. Read the entire envelope, including air, and require a continuous deck.
        ListTag blocks = new ListTag();
        boolean stationCoreFound = false;
        int chargeSlot = -1;
        for (BlockPos offset : offsets()) {
            BlockPos pos = core.offset(offset);
            if (!source.hasChunkAt(pos)) return message(player, "Load all chunks occupied by the ship.");
            BlockState state = source.getBlockState(pos);
            String name = QSCore.block(source, pos);
            if (offset.getY() == -1 && !name.equals(HULL)) {
                return message(player, "A solid 7 × 9 Warp Hull deck must be one block below the core.");
            }
            if (Math.abs(offset.getX()) == 3 && Math.abs(offset.getZ()) == 4 && offset.getY() >= 0
                    && offset.getY() <= 2 && !name.equals(HULL)) {
                return message(player, "Each of the deck's four corners needs three Warp Hull blocks above it.");
            }
            if (name.equals(STATION)) stationCoreFound = true;
            if (state.isAir()) continue;
            if ((!SHIP.contains(name) || (name.equals(CORE) && !offset.equals(BlockPos.ZERO)))
                    || !state.getFluidState().isEmpty()) {
                return message(player, "Unsupported ship block at " + pos.toShortString() + ": " + name);
            }
            CompoundTag entry = new CompoundTag();
            entry.putLong("offset", offset.asLong());
            entry.put("state", NbtUtils.writeBlockState(state));
            BlockEntity tile = source.getBlockEntity(pos);
            if (tile != null) {
                if (!name.equals("minecraft:barrel")) return message(player, "Only barrel cargo can move in this hull.");
                entry.put("tile", tile.saveWithFullMetadata());
                if (offset.equals(CHARGE_BAY) && tile instanceof Container container) {
                    for (int slot = 0; slot < container.getContainerSize(); slot++) {
                        if (QSCore.item(container.getItem(slot)).equals(CHARGE)) {
                            chargeSlot = slot;
                            break;
                        }
                    }
                    if (chargeSlot >= 0) consumeCapturedCharge(entry.getCompound("tile"), chargeSlot);
                }
            }
            blocks.add(entry);
        }
        if (!stationCoreFound) return message(player, "Place a GCYR Extras station core inside the hull.");
        if (chargeSlot < 0) return message(player, "Load a charged dilithium cartridge into the barrel south of the core.");

        AABB cabin = new AABB(core.offset(-3, 0, -4), core.offset(4, 3, 5));
        List<ServerPlayer> passengers = source.getEntitiesOfClass(ServerPlayer.class, cabin, Entity::isAlive);
        if (!passengers.contains(player)) return message(player, "Stand on the deck inside the hull to warp.");
        if (!source.getEntities(player, cabin, e -> !(e instanceof ServerPlayer)
                && !(e instanceof net.minecraft.world.entity.item.ItemEntity)).isEmpty()) {
            return message(player, "Clear non-passenger entities from the cabin before warping.");
        }

        UUID shipOwner = owner == null ? player.getUUID() : owner;
        var ownerBerths = travel.berths.computeIfAbsent(shipOwner, ignored -> new HashMap<>());
        GlobalPos savedBerth = ownerBerths.get(destination.dimension());
        BlockPos arrival = savedBerth != null && emptyBerth(destination, savedBerth.pos()) ? savedBerth.pos() : null;
        if (arrival == null && (QSCore.system(destination).equals(QSCore.SOL)
                || QSCore.system(destination).equals(QSCore.PROXIMA))) {
            arrival = allocateStation(destination);
            if (arrival == null) return message(player, "There is no free GCYR docking berth in that orbit.");
        }
        for (int attempts = 0; arrival == null && attempts < 8; attempts++) {
            int slot = travel.nextBerth++;
            BlockPos candidate = new BlockPos(16384 + (slot % 128) * SHIFT, 132, 16384 + (slot / 128) * SHIFT);
            if (emptyBerth(destination, candidate)) arrival = candidate;
        }
        if (arrival == null) return message(player, "No clear berth found. The charge is still in its barrel.");
        ownerBerths.put(source.dimension(), origin);
        ownerBerths.put(destination.dimension(), GlobalPos.of(destination.dimension(), arrival));

        ListTag travelers = new ListTag();
        for (ServerPlayer passenger : passengers) {
            CompoundTag record = new CompoundTag();
            record.putUUID("player", passenger.getUUID());
            record.putDouble("x", passenger.getX() - core.getX());
            record.putDouble("y", passenger.getY() - core.getY());
            record.putDouble("z", passenger.getZ() - core.getZ());
            travelers.add(record);
        }

        CompoundTag trip = new CompoundTag();
        trip.putUUID("id", UUID.randomUUID());
        trip.putUUID("owner", shipOwner);
        trip.put("origin", DysonNetwork.writePos(origin));
        trip.put("destination", DysonNetwork.writePos(GlobalPos.of(destination.dimension(), arrival)));
        trip.put("blocks", blocks);
        trip.put("travelers", travelers);
        travel.pending = trip;
        travel.flush(server);
        travel.finish(server);
        return true;
    }

    private static int stationAt(ServerLevel level, BlockPos pos) {
        ISpaceStationHolder stations = GCYRCapabilityHelper.getSpaceStations(level);
        if (stations == null) return SpaceStation.ID_EMPTY;
        int best = SpaceStation.ID_EMPTY;
        double bestDistance = Math.pow(SpaceStation.BLOCK_MULTIPLIER / 2.0, 2);
        for (int station : stations.getStations().keySet()) {
            BlockPos center = stations.getStationWorldPos(station);
            if (center == null) continue;
            double distance = Math.hypot(center.getX() - pos.getX(), center.getZ() - pos.getZ());
            if (distance * distance <= bestDistance) {
                bestDistance = distance * distance;
                best = station;
            }
        }
        return best;
    }

    private static BlockPos allocateStation(ServerLevel level) {
        var planet = PlanetData.getPlanetFromOrbit(level.dimension()).orElse(null);
        ISpaceStationHolder stations = GCYRCapabilityHelper.getSpaceStations(level);
        if (planet == null || stations == null) return null;
        var slot = stations.allocateStation(planet);
        if (slot == null) return null;
        stations.addStation(slot.getFirst(), slot.getSecond());
        BlockPos station = stations.getStationWorldPos(slot.getFirst());
        if (station != null) {
            BlockPos candidate = new BlockPos(station.getX(), 132, station.getZ());
            if (emptyBerth(level, candidate)) return candidate;
        }
        stations.destroyStation(slot.getFirst());
        return null;
    }

    private static boolean canDepart(ServerLevel level) {
        ResourceLocation dimension = level.dimension().location();
        return PlanetData.isOrbitLevel(level.dimension()) || dimension.equals(QSCore.BLACK_HOLE)
                || dimension.equals(QSCore.DEBRIS);
    }

    private static ResourceLocation route(ServerLevel source, String key) {
        ResourceLocation dimension = source.dimension().location();
        ResourceLocation system = QSCore.system(source);
        return switch (key) {
            case "kubejs:proxima_wayfinder" -> system.equals(QSCore.SOL)
                    ? new ResourceLocation("gcyr", "proxima_centauri_b_orbit")
                    : system.equals(QSCore.PROXIMA) ? new ResourceLocation("gcyr", "overworld_orbit") : null;
            case "kubejs:black_hole_wayfinder" -> system.equals(QSCore.PROXIMA) ? QSCore.BLACK_HOLE
                    : dimension.equals(QSCore.BLACK_HOLE) ? new ResourceLocation("gcyr", "proxima_centauri_b_orbit") : null;
            case "kubejs:homeward_wayfinder" -> dimension.equals(QSCore.BLACK_HOLE) ? QSCore.DEBRIS
                    : dimension.equals(QSCore.DEBRIS) ? QSCore.BLACK_HOLE : null;
            default -> null;
        };
    }

    static boolean isLocked(ServerLevel level, BlockPos pos) {
        CompoundTag trip = get(level.getServer()).pending;
        if (trip == null) return false;
        for (String location : List.of("origin", "destination")) {
            GlobalPos anchor = DysonNetwork.readPos(trip.getCompound(location));
            if (!anchor.dimension().equals(level.dimension())) continue;
            int x = pos.getX() - anchor.pos().getX();
            int y = pos.getY() - anchor.pos().getY();
            int z = pos.getZ() - anchor.pos().getZ();
            if (Math.abs(x) <= 3 && y >= -1 && y <= 2 && Math.abs(z) <= 4) return true;
        }
        return false;
    }

    static boolean dismantle(ServerPlayer player, BlockPos pos) {
        WarpTravel travel = get(player.serverLevel().getServer());
        GlobalPos target = GlobalPos.of(player.serverLevel().dimension(), pos);
        UUID owner = travel.owners.get(target);
        if (owner != null && !owner.equals(player.getUUID()) && !player.hasPermissions(2)) return false;
        if (travel.owners.remove(target) != null) travel.setDirty();
        return true;
    }

    static void recover(MinecraftServer server) {
        WarpTravel travel = get(server);
        if (travel.pending != null) travel.finish(server);
    }

    private void finish(MinecraftServer server) {
        CompoundTag trip = pending;
        GlobalPos from = DysonNetwork.readPos(trip.getCompound("origin"));
        GlobalPos to = DysonNetwork.readPos(trip.getCompound("destination"));
        ServerLevel source = server.getLevel(from.dimension());
        ServerLevel destination = server.getLevel(to.dimension());
        if (source == null || destination == null) return;
        ListTag blocks = trip.getList("blocks", Tag.TAG_COMPOUND);
        if (!trip.getBoolean("placed")) {
            // A retry after a partial placement may encounter exactly its own blocks.
            for (Tag value : blocks) {
                CompoundTag entry = (CompoundTag) value;
                BlockPos pos = to.pos().offset(BlockPos.of(entry.getLong("offset")));
                BlockState expected = NbtUtils.readBlockState(destination.holderLookup(Registries.BLOCK), entry.getCompound("state"));
                BlockState state = destination.getBlockState(pos);
                if (!state.isAir() && !state.equals(expected)) return;
            }
            for (Tag value : blocks) {
                CompoundTag entry = (CompoundTag) value;
                BlockPos pos = to.pos().offset(BlockPos.of(entry.getLong("offset")));
                BlockState state = NbtUtils.readBlockState(destination.holderLookup(Registries.BLOCK), entry.getCompound("state"));
                destination.setBlock(pos, state, Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
                if (entry.contains("tile") && destination.getBlockEntity(pos) != null) {
                    CompoundTag tile = entry.getCompound("tile").copy();
                    tile.putInt("x", pos.getX());
                    tile.putInt("y", pos.getY());
                    tile.putInt("z", pos.getZ());
                    destination.getBlockEntity(pos).load(tile);
                    destination.getBlockEntity(pos).setChanged();
                }
            }
            if (to.dimension().location().equals(QSCore.DEBRIS) && wrecks.add(to)) placeWreck(destination, to.pos());
            destination.save(null, true, false);
            trip.putBoolean("placed", true);
            flush(server);
        }

        if (!trip.getBoolean("departed")) {
            // Remove cargo without dropping it. Clearing original blocks is safe to repeat.
            for (Tag value : blocks) {
                CompoundTag entry = (CompoundTag) value;
                BlockPos pos = from.pos().offset(BlockPos.of(entry.getLong("offset")));
                BlockState expected = NbtUtils.readBlockState(source.holderLookup(Registries.BLOCK), entry.getCompound("state"));
                if (!source.getBlockState(pos).equals(expected)) continue;
                if (source.getBlockEntity(pos) instanceof Container container) container.clearContent();
                source.setBlock(pos, Blocks.AIR.defaultBlockState(), Block.UPDATE_CLIENTS | Block.UPDATE_KNOWN_SHAPE);
            }
            source.save(null, true, false);
            owners.remove(from);
            owners.put(to, trip.getUUID("owner"));
            trip.putBoolean("departed", true);
            flush(server);
        }

        ListTag travelers = trip.getList("travelers", Tag.TAG_COMPOUND);
        List<CompoundTag> offline = new ArrayList<>();
        for (Tag value : travelers) {
            CompoundTag record = (CompoundTag) value;
            ServerPlayer player = server.getPlayerList().getPlayer(record.getUUID("player"));
            if (player == null) {
                offline.add(record.copy());
                continue;
            }
            if (!player.serverLevel().dimension().equals(to.dimension())) {
                player.stopRiding();
                player.teleportTo(destination, to.pos().getX() + record.getDouble("x"),
                        to.pos().getY() + record.getDouble("y"), to.pos().getZ() + record.getDouble("z"),
                        player.getYRot(), player.getXRot());
                server.getPlayerList().saveAll();
            }
        }
        if (offline.isEmpty()) {
            LOGGER.info("Warp {} arrived in {}", trip.getUUID("id"), to.dimension().location());
            pending = null;
            flush(server);
        } else {
            // Pending passengers are recovered separately so they cannot monopolize the warp system.
            for (CompoundTag record : offline) {
                record.put("destination", DysonNetwork.writePos(to));
                awaiting.put(record.getUUID("player"), record);
            }
            pending = null;
            flush(server);
        }
    }

    private final Map<UUID, CompoundTag> awaiting = new HashMap<>();

    static void rejoin(ServerPlayer player) {
        WarpTravel travel = get(player.serverLevel().getServer());
        CompoundTag record = travel.awaiting.get(player.getUUID());
        if (record == null) return;
        GlobalPos target = DysonNetwork.readPos(record.getCompound("destination"));
        ServerLevel destination = player.serverLevel().getServer().getLevel(target.dimension());
        if (destination == null) return;
        BlockPos pos = target.pos();
        if (QSCore.block(destination, pos).equals(CORE)) {
            player.teleportTo(destination, pos.getX() + record.getDouble("x"), pos.getY() + record.getDouble("y"),
                    pos.getZ() + record.getDouble("z"), player.getYRot(), player.getXRot());
        } else {
            // A ship that departed before this passenger logged in must not leave them in vacuum.
            player.teleportTo(player.serverLevel().getServer().overworld(),
                    player.serverLevel().getServer().overworld().getSharedSpawnPos().getX() + 0.5,
                    player.serverLevel().getServer().overworld().getSharedSpawnPos().getY() + 1,
                    player.serverLevel().getServer().overworld().getSharedSpawnPos().getZ() + 0.5, 0, 0);
        }
        travel.awaiting.remove(player.getUUID());
        travel.flush(player.serverLevel().getServer());
    }

    private static void consumeCapturedCharge(CompoundTag barrel, int slot) {
        ListTag items = barrel.getList("Items", Tag.TAG_COMPOUND);
        for (int index = 0; index < items.size(); index++) {
            CompoundTag item = items.getCompound(index);
            if (item.getByte("Slot") != slot) continue;
            byte remaining = (byte) (item.getByte("Count") - 1);
            if (remaining > 0) item.putByte("Count", remaining);
            else items.remove(index);
            return;
        }
    }

    private static Iterable<BlockPos> offsets() {
        return BlockPos.betweenClosed(-3, -1, -4, 3, 2, 4);
    }

    private static boolean emptyBerth(ServerLevel level, BlockPos anchor) {
        for (BlockPos offset : offsets()) {
            if (!level.getBlockState(anchor.offset(offset)).isAir()) return false;
        }
        return true;
    }

    private static void placeWreck(ServerLevel level, BlockPos anchor) {
        // Leave a route from the ship to the damaged observatory and its last log.
        for (BlockPos offset : BlockPos.betweenClosed(-2, -1, 5, 2, -1, 18)) {
            int x = offset.getX(), z = offset.getZ();
            if ((Math.abs(x) > 0 && z < 9) || (z == 13 && x == 2)) continue;
            ruinsBlock(level, anchor.offset(offset),
                    (z + x) % 5 == 0 ? Blocks.CRYING_OBSIDIAN : Blocks.DEEPSLATE_TILES);
        }
        for (BlockPos offset : BlockPos.betweenClosed(-5, -1, 18, 5, 4, 29)) {
            int x = offset.getX(), y = offset.getY(), z = offset.getZ();
            if (y == -1 && (x + 2 * z) % 7 != 0) {
                ruinsBlock(level, anchor.offset(offset), Blocks.DEEPSLATE_BRICKS);
            } else if ((Math.abs(x) == 5 || z == 29) && y >= 0 && 2 * y < (x + z) % 9) {
                ruinsBlock(level, anchor.offset(offset), y == 2 ? Blocks.TINTED_GLASS : Blocks.DEEPSLATE_BRICK_WALL);
            }
        }
        for (int fragment = 0; fragment < 14; fragment++) {
            int x = (fragment % 2 == 0 ? -1 : 1) * (8 + fragment % 9);
            int y = -4 + fragment % 7;
            int z = 8 + (fragment * 11) % 26;
            BlockPos debris = anchor.offset(x, y, z);
            ruinsBlock(level, debris, Blocks.DEEPSLATE_TILES);
            if (fragment % 3 == 1) ruinsBlock(level, debris.above(), Blocks.TINTED_GLASS);
        }
        ruinsBlock(level, anchor.offset(1, 0, 11), Blocks.SEA_LANTERN);
        ruinsBlock(level, anchor.offset(-2, 0, 22), Blocks.SEA_LANTERN);
        logSign(level, anchor.offset(0, 0, 12), "RETURN BEACON", "Site 00", "Observatory east", "Keep suit sealed");
        logSign(level, anchor.offset(0, 0, 25), "LAST OBSERVATION", "The test broke", "The sky held", "We could not");
    }

    private static void ruinsBlock(ServerLevel level, BlockPos pos, Block block) {
        if (level.getBlockState(pos).isAir()) level.setBlock(pos, block.defaultBlockState(), Block.UPDATE_ALL);
    }

    private static void logSign(ServerLevel level, BlockPos pos, String... lines) {
        if (!level.getBlockState(pos).isAir()) return;
        ruinsBlock(level, pos, Blocks.OAK_SIGN);
        if (level.getBlockEntity(pos) instanceof SignBlockEntity sign) {
            var text = sign.getFrontText();
            for (int index = 0; index < lines.length; index++) {
                text = text.setMessage(index, Component.literal(lines[index]));
            }
            sign.setText(text, true);
        }
    }

    private void flush(MinecraftServer server) {
        setDirty();
        server.overworld().getDataStorage().save();
    }

    private static boolean message(ServerPlayer player, String message) {
        player.displayClientMessage(Component.literal(message), true);
        return true;
    }

    private static WarpTravel load(CompoundTag tag) {
        WarpTravel travel = new WarpTravel();
        travel.nextBerth = tag.getInt("next_berth");
        if (tag.contains("pending")) travel.pending = tag.getCompound("pending");
        for (Tag value : tag.getList("owners", Tag.TAG_COMPOUND)) {
            CompoundTag entry = (CompoundTag) value;
            travel.owners.put(DysonNetwork.readPos(entry), entry.getUUID("owner"));
        }
        for (Tag value : tag.getList("wrecks", Tag.TAG_COMPOUND)) {
            travel.wrecks.add(DysonNetwork.readPos((CompoundTag) value));
        }
        for (Tag value : tag.getList("berths", Tag.TAG_COMPOUND)) {
            CompoundTag entry = (CompoundTag) value;
            GlobalPos berth = DysonNetwork.readPos(entry);
            travel.berths.computeIfAbsent(entry.getUUID("owner"), ignored -> new HashMap<>()).put(berth.dimension(), berth);
        }
        for (Tag value : tag.getList("awaiting", Tag.TAG_COMPOUND)) {
            CompoundTag entry = (CompoundTag) value;
            travel.awaiting.put(entry.getUUID("player"), entry);
        }
        return travel;
    }

    @Override public CompoundTag save(CompoundTag tag) {
        tag.putInt("version", 1);
        tag.putInt("next_berth", nextBerth);
        if (pending != null) tag.put("pending", pending);
        ListTag records = new ListTag();
        owners.forEach((position, owner) -> {
            CompoundTag record = DysonNetwork.writePos(position);
            record.putUUID("owner", owner);
            records.add(record);
        });
        tag.put("owners", records);
        ListTag berthRecords = new ListTag();
        berths.forEach((owner, destinations) -> destinations.values().forEach(berth -> {
            CompoundTag record = DysonNetwork.writePos(berth);
            record.putUUID("owner", owner);
            berthRecords.add(record);
        }));
        tag.put("berths", berthRecords);
        ListTag wreckRecords = new ListTag();
        wrecks.forEach(pos -> wreckRecords.add(DysonNetwork.writePos(pos)));
        tag.put("wrecks", wreckRecords);
        ListTag awaitingRecords = new ListTag();
        awaitingRecords.addAll(awaiting.values());
        tag.put("awaiting", awaitingRecords);
        return tag;
    }
}
