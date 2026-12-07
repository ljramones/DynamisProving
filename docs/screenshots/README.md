# Sponza in Chrome

Chrome 158 on the M4 Max selected Apple Metal and reported `texture-compression-bc`. These seven captures use the A4 bake-16 cook and the assembled 26,119,634-byte viewer. Its largest file is the 13,958,831-byte MGI. The viewer starts at source mip 1 to meet the publishing limits. The [scorecard](../showcase-sponza.md) measures the full-resolution cook.

| Capture | Selection |
|---|---|
| [Material view, LOD 0](lod-0.png) | 262,267 triangles |
| [Material view, LOD 1](lod-1.png) | 134,298 triangles |
| [Material view, LOD 2](lod-2.png) | 71,996 triangles |
| [Meshlet colouring](meshlets.png) | 3,614 descriptor draws at LOD 0 |
| [LOD colouring](lod-colour.png) | LOD 2 |
| [Foliage, near](foliage-near.png) | Orbit distance 113, aimed at the column foliage |
| [Foliage, far](foliage-far.png) | Same target and viewing direction, orbit distance 405 |

The foliage pair looks at `(118, 158, 194)` on the same thorn-covered column. Cutouts remain visible at distance. At an alpha threshold of 128, decoded coverage of the thorn diffuse is 40.062%, 40.009% and 40.063% at source mips 1, 2 and 3. The screenshots include the green self-check banner, the LOD selection and the draw statistics.

The gallery vaults and arch undersides use the painted stone region of the arch diffuse atlas. MeshForge converts OBJ V coordinates during import. The viewer passes those packed UVs directly to the sampler. At startup it renders samples from every material through the scene pipeline, including a painted stone sample that turns black if the viewer flips V again.
