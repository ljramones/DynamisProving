import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.dynamisengine.meshforge.core.mesh.MeshData;
import org.dynamisengine.meshforge.core.mesh.Submesh;
import org.dynamisengine.meshforge.ops.lod.LodOptions;
import org.lwjgl.system.MemoryUtil;
import org.lwjgl.util.meshoptimizer.MeshoptBounds;
import org.lwjgl.util.meshoptimizer.MeshoptMeshlet;
import static org.lwjgl.util.meshoptimizer.MeshOptimizer.*;

/** Adapts the reference kernels to Sponza's 393 independent material draws. */
record ReferenceGeometry(int[] indices, List<ConeCompare.Cone> cones) {
    static ReferenceGeometry cluster(Compare.MoResult mesh, List<Submesh> draws) {
        int[] reordered = new int[mesh.idx().length];
        var cones = new ArrayList<ConeCompare.Cone>();
        var positions = Compare.fb(mesh.pos());
        var source = Compare.ib(mesh.idx());
        int largest = draws.stream().mapToInt(Submesh::indexCount).max().orElseThrow();
        int limit = Math.toIntExact(meshopt_buildMeshletsBound(largest, 64, 124));
        try (var groups = MeshoptMeshlet.calloc(limit); var box = MeshoptBounds.calloc()) {
            var vertices = MemoryUtil.memAllocInt(64 * limit);
            var triangles = MemoryUtil.memAlloc(124 * 3 * limit);
            try {
                for (var draw : draws) {
                    if (draw.indexCount() == 0) continue;
                    var input = source.slice(draw.firstIndex(), draw.indexCount());
                    long count = meshopt_buildMeshlets(groups, vertices, triangles, input, positions,
                            mesh.vc(), 12, 64, 124, 0f);
                    int cursor = draw.firstIndex();
                    for (int i = 0; i < count; i++) {
                        var group = groups.get(i);
                        var remap = vertices.slice(group.vertex_offset(), group.vertex_count());
                        var local = triangles.slice(group.triangle_offset(), group.triangle_count() * 3);
                        meshopt_computeMeshletBounds(remap, local, positions, mesh.vc(), 12, box);
                        cones.add(new ConeCompare.Cone(box.cone_apex(0), box.cone_apex(1), box.cone_apex(2),
                                box.cone_axis(0), box.cone_axis(1), box.cone_axis(2), box.cone_cutoff()));
                        while (local.hasRemaining()) reordered[cursor++] = remap.get(local.get() & 255);
                    }
                    if (cursor != draw.firstIndex() + draw.indexCount()) throw new IllegalStateException("Missing triangles");
                }
            } finally {
                MemoryUtil.memFree(triangles);
                MemoryUtil.memFree(vertices);
            }
        } finally {
            MemoryUtil.memFree(source);
            MemoryUtil.memFree(positions);
        }
        return new ReferenceGeometry(reordered, cones);
    }

    static void lods(MilestoneCompare.Reference ref, MeshData mesh) {
        for (var draw : mesh.submeshes()) {
            int[] level = Arrays.copyOfRange(mesh.indicesOrNull(), draw.firstIndex(), draw.firstIndex() + draw.indexCount());
            var error = new double[1];
            for (double ratio : LodOptions.DEFAULT.ratios()) {
                int target = Math.toIntExact(3 * Math.round(draw.indexCount() / 3 * ratio));
                level = ref.nativeLevel(level, Math.min(target, level.length), error, 0);
            }
        }
    }
}
