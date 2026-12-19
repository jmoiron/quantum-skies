StartupEvents.registry("item", (event) => {
    // Adapters for Jovian moon Planetary Core Drill recipes
    event.create("jovian_icy_moon_adapter")
        .displayName("Jovian Icy Moon Adapter");

    event.create("jovian_volcanic_moon_adapter")
        .displayName("Jovian Volcanic Moon Adapter");

    event.create("hot_chalcogenide_glass_plate")
        .displayName("Hot Chalcogenide Glass Plate")
        // Keep the plate layers in chalcogenide red; the separate overlay uses
        // GTCEu's hot-ingot colors and glow pattern, clipped to the plate.
        .color(0, 0x7B2A18)
        .color(1, 0x3A1008)
        .color(2, 0xA84A32);
});
