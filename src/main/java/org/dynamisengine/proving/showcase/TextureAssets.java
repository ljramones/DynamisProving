package org.dynamisengine.proving.showcase;

import java.awt.image.BufferedImage;
import java.io.IOException;
import java.lang.foreign.Arena;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.dynamisengine.texture.cook.CookSettings;
import org.dynamisengine.texture.cook.CookSettings.Usage;
import org.dynamisengine.texture.cook.TextureCooker;
import org.dynamisengine.texture.ktx2.Ktx2Reader;
import org.dynamisengine.texture.ktx2.Ktx2Texture;
import org.dynamisengine.texture.ktx2.Ktx2Writer;

final class TextureAssets {
    private TextureAssets() {}

    private static boolean hasTransparency(Path input) throws IOException {
        BufferedImage pixels = ImageIO.read(input.toFile());
        if (pixels == null) throw new IOException("Unsupported image: " + input);
        if (!pixels.getColorModel().hasAlpha()) return false;
        int[] row = new int[pixels.getWidth()];
        for (int y = 0; y < pixels.getHeight(); y++) {
            pixels.getRGB(0, y, row.length, 1, row, 0, row.length);
            for (int pixel : row) if ((pixel >>> 24) != 255) return true;
        }
        return false;
    }

    private static void combineOpacity(Path diffuse, Path mask, Path target) throws IOException {
        var rgb = ImageIO.read(diffuse.toFile());
        var opacity = ImageIO.read(mask.toFile());
        int width = rgb.getWidth(), height = rgb.getHeight();
        if (opacity.getWidth() != width || opacity.getHeight() != height) {
            throw new IOException("Diffuse and opacity dimensions differ: " + mask);
        }
        var result = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                int alpha = (opacity.getRGB(x, y) >>> 16) & 255;
                result.setRGB(x, y, (alpha << 24) | (rgb.getRGB(x, y) & 0x00ffffff));
            }
        }
        if (!ImageIO.write(result, "PNG", target.toFile())) throw new IOException("Missing PNG writer");
    }

    static void omitTopMip(Path input, Path output) throws IOException {
        try (Arena arena = Arena.ofConfined()) {
            var src = Ktx2Reader.read(input, arena);
            if (src.levels().size() < 2) {
                Files.copy(input, output, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
                return;
            }
            var view = new Ktx2Texture(src.vkFormat(), Math.max(1, src.width() / 2),
                    Math.max(1, src.height() / 2), src.levels().subList(1, src.levels().size()), src.keyValues());
            Ktx2Writer.write(view, output);
        }
    }

    static void cook(Path fixture, Path output, Path plan, CookSettings.Format format) throws IOException {
        // The Python manifest builder groups MTL references by (source, interpretation).
        for (String row : Files.readAllLines(plan)) {
            String[] fields = row.split("\t", -1);
            Path source = fixture.resolve(fields[0]);
            Path target = output.resolve(fields[1]);
            Usage usage = Usage.valueOf(fields[2]);
            String opacity = "diffuse";
            Files.createDirectories(target.getParent());
            Path composite = null;
            try {
                if (usage == Usage.COLOR && hasTransparency(source)) {
                    usage = Usage.COLOR_CUTOUT;
                } else if (usage == Usage.COLOR && !fields[3].isEmpty()) {
                    // Some MTLs supply opacity solely in map_d. Preserve its authored coverage at every mip.
                    composite = Files.createTempFile("sponza-cutout-", ".png");
                    combineOpacity(source, fixture.resolve(fields[3]), composite);
                    opacity = "map_d";
                    usage = Usage.COLOR_CUTOUT;
                }
                var defaults = CookSettings.defaults(usage);
                var settings = new CookSettings(usage, format, defaults.bc7Quality(), defaults.filter(),
                        defaults.edgeMode(), defaults.alphaThreshold(), defaults.mipmaps(), defaults.parallelism());
                TextureCooker.cookFile(composite == null ? source : composite, target, settings);
            } finally {
                if (composite != null) Files.deleteIfExists(composite);
            }
            try (Arena arena = Arena.ofConfined()) {
                var image = Ktx2Reader.read(target, arena);
                System.out.printf("%s\t%s\t%d\t%d\t%d\t%d\t%s%n", fields[1], usage,
                        image.width(), image.height(), image.levels().size(), image.vkFormat(), opacity);
            }
        }
    }
}
