import java.nio.ByteOrder;
import java.nio.file.*;
import java.util.*;
import org.dynamisengine.meshforge.api.*;
import org.dynamisengine.meshforge.core.attr.*;
import org.dynamisengine.meshforge.core.mesh.*;
import org.dynamisengine.meshforge.loader.MeshLoaders;
import org.dynamisengine.meshforge.mgi.MgiPackedMeshCodec;
import org.dynamisengine.meshforge.ops.lod.LodOptions;
import org.dynamisengine.meshforge.ops.pipeline.MeshPipeline;
import org.dynamisengine.meshforge.pack.buffer.PackedMesh;
import org.dynamisengine.meshforge.pack.packer.MeshPacker;

/** Measures the exact cooked Sponza MGI with the pinned meshopt-compare analyzers. */
public final class GeometryQuality {
    private static float[] attribute(MeshData mesh, AttributeSemantic semantic, int width) {
        var view = mesh.attribute(semantic, 0);
        float[] values = new float[mesh.vertexCount() * width];
        for (int v = 0; v < mesh.vertexCount(); v++)
            for (int c = 0; c < width; c++) values[v * width + c] = view.getFloat(v, c);
        return values;
    }

    public static void main(String[] args) throws Exception {
        Locale.setDefault(Locale.ROOT);
        Path input = Path.of(args[0]);
        byte[] asset = Files.readAllBytes(Path.of(args[1]));
        var decoded = MgiPackedMeshCodec.read(asset);
        var packed = decoded.mesh();
        var baked = Pipelines.realtime(MeshLoaders.defaults().load(input));
        var base = new MilestoneCompare.Groups(baked.indicesOrNull(), baked.submeshes());
        var withLods = MeshPipeline.run(baked, Ops.lodChain(LodOptions.DEFAULT));
        var serialized = MgiPackedMeshCodec.write(MeshPacker.pack(withLods, Packers.realtimeWithMeshlets()), decoded.bounds());
        if (!Arrays.equals(asset, serialized)) throw new IllegalStateException("Comparison mesh differs from cooked MGI");

        int vc = packed.vertexCount();
        float[] xyz = Compare.positions(baked);
        var pv = packed.vertexBuffer().order(ByteOrder.LITTLE_ENDIAN);
        int stride = packed.layout().strideBytes();
        int off = packed.layout().entries().get(new AttributeKey(AttributeSemantic.POSITION, 0)).offsetBytes();
        float[] packedPositions = new float[3 * vc];
        for (int i = 0; i < vc; i++) for (int c = 0; c < 3; c++)
            packedPositions[3*i+c] = pv.getFloat(i * stride + off + 4*c);
        var ib = packed.indexBytes().order(ByteOrder.LITTLE_ENDIAN);
        int[] indices = new int[packed.indexCount()];
        for (int i = 0; i < indices.length; i++) indices[i] = packed.indexType() == PackedMesh.IndexType.UINT16
                ? ib.getShort(i*2) & 65535 : ib.getInt(i*4);

        var reference = Compare.meshopt(base.indices(), xyz, vc, base.ranges(), false);
        var grouped = ReferenceGeometry.cluster(reference, base.ranges());
        var cones = new ArrayList<ConeCompare.Cone>();
        for (var item : packed.meshletsOrNull().asList()) {
            var b = item.cullBounds();
            cones.add(new ConeCompare.Cone(b.apexX(), b.apexY(), b.apexZ(), b.axisX(), b.axisY(), b.axisZ(), b.cutoff()));
        }
        var box = decoded.bounds();
        double dx = box.maxX() - box.minX(), dy = box.maxY() - box.minY(), dz = box.maxZ() - box.minZ();
        double fraction = ConeCompare.rate(cones, box.minX()+dx/2, box.minY()+dy/2, box.minZ()+dz/2,
                Math.sqrt(dx*dx+dy*dy+dz*dz)/2);
        System.out.printf("MeshForge metrics %s meshlets=%d cone_percent=%.5f%n",
                Compare.analyze(indices, packedPositions, vc), cones.size(), fraction);
        double nativeFraction = ConeCompare.rate(grouped.cones(), box.minX()+dx/2, box.minY()+dy/2, box.minZ()+dz/2,
                Math.sqrt(dx*dx+dy*dy+dz*dz)/2);
        System.out.printf("meshoptimizer metrics %s meshlets=%d cone_percent=%.5f%n",
                Compare.analyze(grouped.indices(), reference.pos(), reference.vc()), grouped.cones().size(), nativeFraction);

        var surface = new SurfaceMetrics.Surface(xyz, base.indices(), attribute(baked, AttributeSemantic.NORMAL, 3),
                attribute(baked, AttributeSemantic.UV, 2));
        try (var ref = new MilestoneCompare.Reference(surface, baked)) {
            ref.compareLevels(base, withLods.lodLevels());
            if (!Boolean.parseBoolean(args[2])) return;
            double javaCook = Compare.medianMs(() -> MeshPacker.pack(
                    MeshPipeline.run(baked, Ops.lodChain(LodOptions.DEFAULT)), Packers.realtimeWithMeshlets()));
            double nativeCook = Compare.medianMs(() -> {
                ReferenceGeometry.lods(ref, baked);
                ReferenceGeometry.cluster(Compare.meshopt(base.indices(), xyz, vc, base.ranges(), false), base.ranges());
            });
            var options = RealtimeOptions.builder().lodChain(LodOptions.DEFAULT).build();
            double full = Compare.medianMs(() -> {
                var mesh = Pipelines.realtime(MeshLoaders.defaults().load(input), options);
                MgiPackedMeshCodec.write(MeshPacker.pack(mesh, Packers.realtimeWithMeshlets()), mesh.boundsOrNull().aabb());
            });
            System.out.printf("timing_ms meshforge_obj_to_mgi=%.3f meshforge_lods_pack=%.3f meshopt_lods_cache_meshlets=%.3f%n",
                    full, javaCook, nativeCook);
        }
    }
}
