package com.jmoiron.qscore;

import com.gregtechceu.gtceu.api.pattern.FactoryBlockPattern;
import java.util.Arrays;

/** The near edge is a service deck, the center is the helix, and four gates sit on the field ring. */
public final class HarvesterShape {
    private static final int RADIUS = 20;
    private static final int HEIGHT = 17;

    private HarvesterShape() {}

    public static FactoryBlockPattern aisles() {
        FactoryBlockPattern pattern = FactoryBlockPattern.start();
        for (int z = -RADIUS; z <= RADIUS; z++) {
            String[] rows = new String[HEIGHT];
            for (int y = 0; y < HEIGHT; y++) {
                char[] row = new char[2 * RADIUS + 1];
                Arrays.fill(row, ' ');
                for (int x = -RADIUS; x <= RADIUS; x++) row[x + RADIUS] = at(x, y, z);
                rows[y] = new String(row);
            }
            pattern.aisle(rows);
        }
        return pattern;
    }

    private static char at(int x, int y, int z) {
        if (x == 0 && z == -RADIUS && y == 1) return 'S';
        if (z <= -15 && Math.abs(x) <= 5 && y == 0) return 'C';
        if (z == -19 && Math.abs(x) <= 5 && y == 1 && x != 0) return 'C';
        if (z == -19 && Math.abs(x) == 4 && y == 2) return 'H';
        double radius = Math.hypot(x, z);
        // The torus has a lit winding along its upper face.
        if (y <= 3 && radius >= 16 && radius <= 20) return y == 3 && radius < 18.8 ? 'G' : 'C';
        // The two planes intersect the horizontal ring at the four cardinal gates.
        if ((Math.abs(x) <= 1 && Math.abs(z) >= 9 && ring(z, y))
                || (Math.abs(z) <= 1 && Math.abs(x) >= 9 && ring(x, y))) {
            return (x + z + y) % 3 == 0 ? 'G' : 'P';
        }
        if (y == 0 && (Math.abs(x) <= 1 || Math.abs(z) <= 1) && radius <= 16) return 'C';
        if (radius < 2 && y <= 12) return y == 12 ? 'P' : 'C';
        // Conical double helix with spokes anchoring the winding to the central mast.
        if (y >= 1 && y <= 13) {
            double angle = y * Math.PI / 4;
            double helixRadius = 6.5 - y * 0.34;
            double lineDistance = Math.abs(x * Math.sin(angle) - z * Math.cos(angle));
            if (radius < helixRadius + 1 && lineDistance < 0.8) {
                return radius > helixRadius - 1.3 ? 'P' : 'G';
            }
        }
        return ' ';
    }

    private static boolean ring(int axis, int y) {
        double radius = Math.hypot(Math.abs(axis) - 15, y - 7);
        return radius >= 5 && radius <= 6.4;
    }
}
