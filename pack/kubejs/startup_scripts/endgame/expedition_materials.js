GTCEuStartupEvents.registry("gtceu:material", event => {
    event.create("saturnian_ceramic").dust().color(0xB89E75);
    event.create("dilithium_melt").fluid().color(0x82DEC4);
    event.create("horizon_condensate").fluid().color(0x745398);
    event.create("horizon_concentrate").dust().color(0x54447E);
    event.create("horizon_superconductor").ingot().color(0xF49AE8)
        .cableProperties(GTValues.V[GTValues.UXV], 4, 0, true);
});

StartupEvents.registry("item", event => {
    [
        ["saturn_ring_composite", "Saturn Ring Composite"],
        ["superionic_pressure_liner", "Superionic Pressure Liner"],
        ["triton_sculk_ice", "Tritonian Sculk Ice"],
        ["dilithium_crystal", "Dilithium Crystal"],
        ["proxima_wayfinder", "Proxima Wayfinder"],
        ["black_hole_wayfinder", "Black Hole Wayfinder"],
        ["homeward_wayfinder", "Homeward Wayfinder"],
        ["dilithium_charge", "Charged Dilithium Cartridge"],
        ["dyson_collector_satellite", "Dyson Collector Satellite"],
        ["dyson_alignment_satellite", "Dyson Alignment Satellite"],
        ["dyson_relay_satellite", "Dyson Relay Satellite"],
        ["horizon_seed", "Horizon Seed"],
        ["singularity_lens", "Singularity Lens"],
        ["horizon_matrix", "Horizon Matrix"]
    ].forEach(([id, name]) => event.create(id).displayName(name).texture(`kubejs:item/endgame/${id}`));
});
