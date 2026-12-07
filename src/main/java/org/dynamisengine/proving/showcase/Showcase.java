package org.dynamisengine.proving.showcase;

import org.dynamisengine.texture.cook.CookSettings;
import java.nio.file.Files;
import java.nio.file.Path;
import org.dynamisengine.meshforge.api.Pipelines;
import org.dynamisengine.meshforge.loader.MeshLoaders;
import org.dynamisengine.meshforge.api.Packers;
import org.dynamisengine.meshforge.api.RealtimeOptions;
import org.dynamisengine.meshforge.ops.lod.LodOptions;
import org.dynamisengine.meshforge.pack.packer.MeshPacker;
import org.dynamisengine.meshforge.mgi.MgiPackedMeshCodec;
import org.dynamisengine.meshforge.mgi.MgiReader;

public final class Showcase {
    private Showcase() {}

    public static void main(String[] args) throws Exception {
        switch (args[0]) {
            case "textures", "source-mips" -> TextureAssets.cook(Path.of(args[1]), Path.of(args[2]), Path.of(args[3]),
                    args[0].equals("source-mips") ? CookSettings.Format.RGBA8 : CookSettings.Format.BC7);
            case "viewer-textures" -> {
                for (int i = 1; i < args.length; i += 2) {
                    TextureAssets.omitTopMip(Path.of(args[i]), Path.of(args[i + 1]));
                }
            }
            case "geometry" -> geometry(Path.of(args[1]), Path.of(args[2]));
            default -> throw new IllegalArgumentException("Unknown operation: " + args[0]);
        }
    }

    private static void geometry(Path input, Path output) throws Exception {
        var source = MeshLoaders.defaults().load(input);
        var options = RealtimeOptions.builder().lodChain(LodOptions.DEFAULT).build();
        var mesh = Pipelines.realtime(source, options);
        var packed = MeshPacker.pack(mesh, Packers.realtimeWithMeshlets());
        byte[] bytes = MgiPackedMeshCodec.write(packed, mesh.boundsOrNull().aabb());
        var header = new MgiReader().read(bytes).header();
        var decoded = MgiPackedMeshCodec.read(bytes).mesh();
        if (decoded.vertexCount() != packed.vertexCount() || decoded.indexCount() != packed.indexCount()
                || decoded.meshletsOrNull().meshletCount() != packed.meshletsOrNull().meshletCount()
                || decoded.lodLevels().size() != LodOptions.DEFAULT.ratios().size()) {
            throw new IllegalStateException("MGI counts failed their round trip");
        }
        Files.write(output, bytes);
        System.out.printf("mesh\t%d\t%d\t%d\t%d\t%d\t%d%n", packed.vertexCount(), packed.indexCount(),
                packed.meshletsOrNull().meshletCount(), header.version().major(), header.version().minor(),
                Pipelines.BAKE_VERSION);
        for (var level : packed.lodLevels()) {
            System.out.printf("lod\t%d\t%s\t%d%n", level.indices().indexCount(), level.error(), level.draws().size());
        }
        for (var range : packed.submeshes()) {
            System.out.printf("draw\t%d\t%d\t%s%n", range.firstIndex(), range.indexCount(), range.materialId());
        }
    }
}
