# Quantum Skies Core

Forge 1.20.1 support for the endgame systems in the Quantum Skies modpack.
Run `make core` from the pack root with a Java 17 JDK to build the reobfuscated jar and place it in `cache/mods`. Pack exports include that jar. For an existing local test instance, copy it into the instance's `mods` directory alongside the pack's configuration and KubeJS files.

The Warp Core moves a bounded deck and supports barrel cargo, the station core, simple lighting, and supported glass. Other machines and inventory-bearing blocks travel as items in the barrels. The transfer is journaled with the world and uses separately reserved berths.

A Dyson Terminal claims its current star system. Sneak-use an empty terminal to commission it, or switch an owned array between solar generation and Harvester allocation. Hopper your elevator payloads into a container directly below it. Keep the terminal loaded during work. In allocation mode, install a Focused Dyson Receiver within 64 blocks of the Harvester. The dial signals are north for collector, east for alignment, and south for relay.
