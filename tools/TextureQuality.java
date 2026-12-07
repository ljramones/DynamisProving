import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.PrintWriter;
import java.lang.foreign.Arena;
import java.lang.foreign.MemorySegment;
import java.lang.foreign.ValueLayout;
import java.lang.management.ManagementFactory;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.dynamisengine.texture.bc.Bc7Decoder;
import org.dynamisengine.texture.bc.Bc7Encoder;
import org.dynamisengine.texture.bc.Bc7Settings;
import org.dynamisengine.texture.decode.DecodeOptions;
import org.dynamisengine.texture.decode.ImageDecoders;
import org.dynamisengine.texture.image.*;
import org.dynamisengine.texture.ktx2.Ktx2Reader;

/** Scores complete Sponza mip chains using the pinned comparator's Metrics class. */
public final class TextureQuality {
    private static final Pattern NATIVE_TIME = Pattern.compile("Total encoding time:\\s*([0-9.]+) secs");

    private record Quality(double psnr, String ssim, double sourceCoverage, double decodedCoverage) {}

    private static Quality score(byte[] source, byte[] decoded, int w, int h) {
        if (w >= 11 && h >= 11) {
            var m = Metrics.measure(source, decoded, w, h);
            return new Quality(m.rgbaPsnr(), Double.toString(m.ssim()), m.sourceCoverage(), m.decodedCoverage());
        }
        // Pointwise metrics remain defined down to 1×1. Threshold alpha in original byte codes.
        long squared = 0, sourceOn = 0, decodedOn = 0;
        for (int i = 0; i < source.length; i++) {
            int a = source[i] & 255, b = decoded[i] & 255;
            squared += (a - b) * (a - b);
            if (i % 4 == 3) {
                if (a >= 128) sourceOn++;
                if (b >= 128) decodedOn++;
            }
        }
        double psnr = 10 * StrictMath.log10(255.0 * 255 * source.length / squared);
        return new Quality(psnr, "N/A", sourceOn / (double)(w * h), decodedOn / (double)(w * h));
    }

    private static void png(Path file, byte[] samples, int w, int h) throws IOException {
        var image = new BufferedImage(w, h, BufferedImage.TYPE_INT_ARGB);
        int[] row = new int[w];
        for (int y = 0; y < h; y++) {
            for (int x = 0; x < w; x++) {
                int i = (y * w + x) * 4;
                row[x] = (samples[i+3] & 255) << 24 | (samples[i] & 255) << 16
                        | (samples[i+1] & 255) << 8 | samples[i+2] & 255;
            }
            image.setRGB(0, y, w, 1, row, 0, w);
        }
        if (!ImageIO.write(image, "png", file.toFile())) throw new IOException("PNG writer unavailable");
    }

    private record Reference(MemorySegment blocks, String seconds) {}

    private static Reference encodeNative(Path binary, Path scratch, int w, int h, boolean timed) throws Exception {
        var command = new ProcessBuilder(binary.toString(), "-C", "-u2", "input.png", "reference.dds", "decoded.png");
        command.directory(scratch.toFile()).redirectErrorStream(true);
        command.environment().put("OMP_NUM_THREADS", "1");
        var process = command.start();
        String log = new String(process.getInputStream().readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        if (process.waitFor() != 0) throw new IOException("bc7enc_rdo failed: " + log);
        byte[] dds = Files.readAllBytes(scratch.resolve("reference.dds"));
        var header = ByteBuffer.wrap(dds).order(ByteOrder.LITTLE_ENDIAN);
        int byteCount = Math.ceilDiv(w, 4) * Math.ceilDiv(h, 4) * 16;
        if (dds.length != 148 + byteCount || header.getInt(0) != 0x20534444 || header.getInt(12) != h
                || header.getInt(16) != w || header.getInt(84) != 0x30315844 || header.getInt(128) != 98) {
            throw new IOException("Unexpected native BC7 DX10 DDS layout at " + w + "×" + h);
        }
        String elapsed = "";
        if (timed) {
            var match = NATIVE_TIME.matcher(log);
            if (!match.find()) throw new IOException("Missing native encoding time");
            elapsed = match.group(1);
        }
        return new Reference(MemorySegment.ofArray(dds).asSlice(148), elapsed);
    }

    private static void row(PrintWriter csv, String file, int mip, String encoder, MemorySegment blocks,
                            byte[] source, int w, int h, ColorSpace space, String seconds) throws Exception {
        var pixels = Bc7Decoder.decode(blocks, w, h, space).pixels().toArray(ValueLayout.JAVA_BYTE);
        var q = score(source, pixels, w, h);
        csv.printf(Locale.ROOT, "%s,%d,%d,%d,%s,%.8f,%s,%.10f,%.10f", file, mip, w, h, encoder,
                q.psnr(), q.ssim(), q.sourceCoverage(), q.decodedCoverage());
        csv.println(seconds.isEmpty() ? "" : "," + seconds);
    }

    public static void main(String[] args) throws Exception {
        Path plan = Path.of(args[0]), fixture = Path.of(args[1]), full = Path.of(args[2]), rgba = Path.of(args[3]);
        Path nativeExe = Path.of(args[4]).toAbsolutePath(), scratch = Files.createDirectories(Path.of(args[5]));
        boolean timed = Boolean.parseBoolean(args[7]);
        var cpu = ManagementFactory.getThreadMXBean();
        if (timed && !cpu.isCurrentThreadCpuTimeSupported()) throw new IllegalStateException("CPU timer unavailable");
        try (var csv = new PrintWriter(Files.newBufferedWriter(Path.of(args[6])))) {
            csv.println("file,mip,width,height,encoder,rgba_psnr_db,rgb_ssim,source_coverage,decoded_coverage"
                    + (timed ? ",encode_cpu_s" : ""));
            for (String line : Files.readAllLines(plan)) {
                String[] fields = line.split("\t", -1);
                String file = fields[1];
                try (var arena = Arena.ofConfined()) {
                    var original = Ktx2Reader.read(rgba.resolve(file), arena);
                    var asset = Ktx2Reader.read(full.resolve(file), arena);
                    var space = asset.vkFormat() == 146 ? ColorSpace.SRGB : ColorSpace.LINEAR;
                    boolean alpha = !fields[3].isEmpty() || ImageDecoders.decode(fixture.resolve(fields[0]),
                            DecodeOptions.defaults()).image().format().hasAlpha();
                    var settings = new Bc7Settings(Bc7Settings.Quality.BALANCED, alpha
                            ? Bc7Settings.AlphaPolicy.PRESERVE : Bc7Settings.AlphaPolicy.NONE, 1);
                    if (original.levels().size() != asset.levels().size()) throw new IOException("Mip count " + file);
                    for (int mip = 0; mip < asset.levels().size(); mip++) {
                        int w = Math.max(1, asset.width() >> mip), h = Math.max(1, asset.height() >> mip);
                        var source = original.levels().get(mip);
                        byte[] samples = source.toArray(ValueLayout.JAVA_BYTE);
                        var packed = asset.levels().get(mip);
                        String seconds = "";
                        if (timed) {
                            var image = new Image(w, h, PixelFormat.RGBA8_UNORM, space, w * 4L, source);
                            long start = cpu.getCurrentThreadCpuTime();
                            var measured = Bc7Encoder.encode(image, settings);
                            seconds = Double.toString((cpu.getCurrentThreadCpuTime() - start) / 1e9);
                            if (measured.mismatch(packed) != -1) throw new IOException("Timed encoder mismatch: " + file);
                        }
                        row(csv, file, mip, "DynamisTexture", packed, samples, w, h, space, seconds);
                        png(scratch.resolve("input.png"), samples, w, h);
                        var ref = encodeNative(nativeExe, scratch, w, h, timed);
                        row(csv, file, mip, "bc7enc_rdo", ref.blocks(), samples, w, h, space, ref.seconds());
                    }
                    csv.flush();
                    System.err.println("Scored " + file);
                }
            }
            if (csv.checkError()) throw new IOException("CSV write failed");
        }
    }
}
