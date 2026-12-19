const SkyblockWorldUtil = Java.loadClass("de.melanx.skyblockbuilder.util.WorldUtil");

PlayerEvents.loggedIn(event => {
    const player = event.player;
    const creativeOnJoin = player.creative;

    // Skyblock Builder handles the normal starter inventory in this login
    // event, so wait until its handler has finished before the creative grant.
    event.server.scheduleInTicks(1, () => {
        if (!SkyblockWorldUtil.isSkyblock(player.level)) return;

        const data = player.persistentData;
        if (data.qsStarterInventoryHandled) return;
        data.qsStarterInventoryHandled = true;

        // Skyblock Builder intentionally skips configured starting items for
        // creative players. Match its configured starter inventory here.
        if (!creativeOnJoin) return;

        player.give("ftbquests:book");
        player.give("tiab:time_in_a_bottle");
    });
});
