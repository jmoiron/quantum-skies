package com.jmoiron.qscore;

import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.BlockGetter;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.state.BlockState;

final class DysonTerminal extends Block {
    DysonTerminal(Properties properties) {
        super(properties);
    }

    @Override public boolean isSignalSource(BlockState state) {
        return true;
    }

    @Override public int getSignal(BlockState state, BlockGetter world, BlockPos pos, Direction side) {
        return world instanceof ServerLevel level
                ? DysonNetwork.get(level.getServer()).signal(level, pos, side.getOpposite()) : 0;
    }
}
