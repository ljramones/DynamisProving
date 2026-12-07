# Sponza showcase

The Crytek / McGuire Sponza cook contains 192,498 vertices, 393 material draws, 5 LODs and 27 BC7 textures. MeshForge bake 16 wrote MGI 2.1.

[Geometry reference tools](https://github.com/ljramones/MeshForge/tree/4910738fc2f90a1b82e69c5101491c5bd707cd00/tools/benchmarks/meshopt-compare) · [Texture reference tools](https://github.com/ljramones/DynamisTexture/tree/fe268b840a19394b936720d6f364a7054d0d956e/tools/bc7-compare)

## Geometry

Both paths start from the realtime base, preserve each material boundary and cluster at 64 vertices and 124 triangles per meshlet. Native cone weight is zero. Each analyzer sees its clustered index order. Overfetch uses the reference analyzer’s 32-byte vertex stride. Cone rejection uses 200,000 seeded camera/meshlet pairs.

| Cook | FIFO16 ACMR | Overfetch | Overdraw | Meshlets | Cone rejection |
|---|---|---|---|---|---|
| MeshForge | 0.916 | 1.002 | 1.950 | 3614 | 7.65100% |
| meshoptimizer | 0.872 | 1.001 | 1.961 | 3614 | 7.42800% |

Accumulated error uses model units. Sampled bidirectional Hausdorff values are fractions of the base bounding-box diagonal.

| LOD | Cook | Triangles | Accumulated error | Hausdorff max | Hausdorff RMS |
|---|---|---|---|---|---|
| 0 | Both | 262,267 | 0 | 0 | 0 |
| 1 | MeshForge | 134,298 | 837.8977 | 0.04004375 | 0.0007871910 |
| 1 | meshoptimizer | 134,292 | 837.8977 | 0.04007089 | 0.0007811389 |
| 2 | MeshForge | 71,996 | 1006.354 | 0.04377675 | 0.002070802 |
| 2 | meshoptimizer | 72,013 | 1001.088 | 0.04434022 | 0.002077221 |
| 3 | MeshForge | 43,469 | 1034.649 | 0.04372190 | 0.002183028 |
| 3 | meshoptimizer | 43,400 | 1032.833 | 0.04284274 | 0.002188828 |
| 4 | MeshForge | 29,875 | 1034.649 | 0.04372190 | 0.002612800 |
| 4 | meshoptimizer | 29,820 | 1657.692 | 0.04284274 | 0.003221191 |

Timed on Apple M4 Max, macOS 27.0.1, openjdk version "25.0.4" 2026-07-21 LTS, under the shared benchmark lock. Geometry times are medians of seven runs after three warmups.

| Geometry operation | Wall time (ms) |
|---|---|
| MeshForge OBJ import through packed MGI serialization | 800.751 |
| MeshForge cooked base through LOD regeneration, overdraw and packing with meshlets | 648.959 |
| meshoptimizer prepared mesh through LOD generation, cache/fetch and material meshlets with bounds | 435.385 |

## Textures

Both encoders receive the same RGBA8 source mips. DynamisTexture uses BALANCED and the pinned bc7enc_rdo C++ encoder uses -C -u2. The published BC7 decoder reads both outputs. PSNR covers four stored channels. Coverage counts alpha ≥ 128. SSIM is N/A for both encoders when either mip dimension is below 11 because the RGB comparator needs a complete 11 × 11 window. [Full-precision measurements](evidence/texture-quality.csv)

Encode times sum single-worker CPU seconds over each mip chain. Java measures Bc7Encoder.encode and verifies its blocks match the cook. Native times use the encoder’s internal clock. Both exclude IO.

| Texture | Usage | Dimensions | Mips | ktx validate | DynamisTexture CPU s | bc7enc_rdo CPU s |
|---|---|---|---|---|---|---|
| background.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 3.977295 | 0.538625 |
| chain_texture.ktx2 | COLOR_CUTOUT | 256 × 1024 | 11 | Pass | 0.750611 | 0.173885 |
| floor_gloss-linear.ktx2 | DATA | 1024 × 1024 | 11 | Pass | 2.341206 | 0.705018 |
| lion.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 3.598475 | 0.617400 |
| spnza_bricks_a_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.651367 | 0.748650 |
| spnza_bricks_a_spec-linear.ktx2 | DATA | 1024 × 1024 | 11 | Pass | 4.096459 | 0.625666 |
| sponza_arch_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 3.634755 | 0.611579 |
| sponza_ceiling_a_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.832701 | 0.767034 |
| sponza_column_a_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.570360 | 0.660371 |
| sponza_column_b_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.736466 | 0.784422 |
| sponza_column_c_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.605015 | 0.762484 |
| sponza_curtain_blue_diff.ktx2 | COLOR | 2048 × 2048 | 12 | Pass | 18.109316 | 3.018671 |
| sponza_curtain_diff.ktx2 | COLOR | 2048 × 2048 | 12 | Pass | 18.564346 | 3.074592 |
| sponza_curtain_green_diff.ktx2 | COLOR | 2048 × 2048 | 12 | Pass | 18.484809 | 2.990429 |
| sponza_details_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.399129 | 0.568572 |
| sponza_fabric_blue_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.703736 | 0.789642 |
| sponza_fabric_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.640510 | 0.783591 |
| sponza_fabric_green_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.615860 | 0.782812 |
| sponza_flagpole_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 3.669657 | 0.527861 |
| sponza_floor_a_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.757108 | 0.780807 |
| sponza_roof_diff.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.540159 | 0.757795 |
| sponza_thorn_diff.ktx2 | COLOR_CUTOUT | 512 × 512 | 10 | Pass | 0.623749 | 0.182502 |
| vase_dif.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.539384 | 0.671873 |
| vase_hanging-linear.ktx2 | DATA | 1024 × 1024 | 11 | Pass | 4.331456 | 0.540561 |
| vase_hanging.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.356842 | 0.536722 |
| vase_plant.ktx2 | COLOR_CUTOUT | 1024 × 1024 | 11 | Pass | 2.595794 | 0.557248 |
| vase_round.ktx2 | COLOR | 1024 × 1024 | 11 | Pass | 4.359182 | 0.693405 |

<details><summary>background.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 49.100 | 0.993308 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 48.942 | 0.993230 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 48.837 | 0.994258 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 48.866 | 0.994464 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 48.324 | 0.995272 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 48.438 | 0.995556 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.163 | 0.995788 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.351 | 0.996195 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 45.462 | 0.995679 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 45.727 | 0.996138 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 44.251 | 0.994578 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 44.536 | 0.994970 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 42.759 | 0.991058 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 43.124 | 0.991875 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 43.049 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 43.193 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 43.787 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 45.662 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 51.141 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>chain_texture.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 256 × 1024 | DynamisTexture | 49.152 | 0.991376 | 0.483921 | 0.483921 |
| 0 | 256 × 1024 | bc7enc_rdo | 48.521 | 0.990909 | 0.483921 | 0.483921 |
| 1 | 128 × 512 | DynamisTexture | 46.480 | 0.989234 | 0.477432 | 0.477417 |
| 1 | 128 × 512 | bc7enc_rdo | 45.168 | 0.987876 | 0.477432 | 0.477112 |
| 2 | 64 × 256 | DynamisTexture | 43.262 | 0.982105 | 0.478271 | 0.479614 |
| 2 | 64 × 256 | bc7enc_rdo | 41.393 | 0.977626 | 0.478271 | 0.478516 |
| 3 | 32 × 128 | DynamisTexture | 40.786 | 0.973612 | 0.480957 | 0.484375 |
| 3 | 32 × 128 | bc7enc_rdo | 38.122 | 0.963380 | 0.480957 | 0.481689 |
| 4 | 16 × 64 | DynamisTexture | 37.776 | 0.962510 | 0.469727 | 0.469727 |
| 4 | 16 × 64 | bc7enc_rdo | 35.302 | 0.916335 | 0.469727 | 0.474609 |
| 5 | 8 × 32 | DynamisTexture | 36.399 | N/A | 0.476562 | 0.480469 |
| 5 | 8 × 32 | bc7enc_rdo | 33.956 | N/A | 0.476562 | 0.468750 |
| 6 | 4 × 16 | DynamisTexture | 36.722 | N/A | 0.468750 | 0.468750 |
| 6 | 4 × 16 | bc7enc_rdo | 33.975 | N/A | 0.468750 | 0.531250 |
| 7 | 2 × 8 | DynamisTexture | 45.189 | N/A | 0.500000 | 0.500000 |
| 7 | 2 × 8 | bc7enc_rdo | 44.857 | N/A | 0.500000 | 0.500000 |
| 8 | 1 × 4 | DynamisTexture | 52.390 | N/A | 0.500000 | 0.500000 |
| 8 | 1 × 4 | bc7enc_rdo | 52.390 | N/A | 0.500000 | 0.500000 |
| 9 | 1 × 2 | DynamisTexture | 54.151 | N/A | 0.500000 | 0.500000 |
| 9 | 1 × 2 | bc7enc_rdo | 54.151 | N/A | 0.500000 | 0.500000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 0.000000 | 0.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 0.000000 | 0.000000 |

</details>

<details><summary>floor_gloss-linear.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 49.118 | 0.998564 | 0.932611 | 0.932390 |
| 0 | 1024 × 1024 | bc7enc_rdo | 49.282 | 0.998562 | 0.932611 | 0.932511 |
| 1 | 512 × 512 | DynamisTexture | 47.654 | 0.998348 | 0.937279 | 0.937309 |
| 1 | 512 × 512 | bc7enc_rdo | 47.848 | 0.998334 | 0.937279 | 0.937469 |
| 2 | 256 × 256 | DynamisTexture | 47.419 | 0.998464 | 0.940338 | 0.940369 |
| 2 | 256 × 256 | bc7enc_rdo | 47.621 | 0.998444 | 0.940338 | 0.940598 |
| 3 | 128 × 128 | DynamisTexture | 47.583 | 0.998458 | 0.938599 | 0.938293 |
| 3 | 128 × 128 | bc7enc_rdo | 47.765 | 0.998459 | 0.938599 | 0.938660 |
| 4 | 64 × 64 | DynamisTexture | 47.680 | 0.998322 | 0.967773 | 0.966064 |
| 4 | 64 × 64 | bc7enc_rdo | 47.999 | 0.998337 | 0.967773 | 0.967041 |
| 5 | 32 × 32 | DynamisTexture | 48.490 | 0.998033 | 0.998047 | 0.999023 |
| 5 | 32 × 32 | bc7enc_rdo | 48.660 | 0.998008 | 0.998047 | 0.999023 |
| 6 | 16 × 16 | DynamisTexture | 49.541 | 0.998311 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 49.789 | 0.997978 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 51.606 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 51.421 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 53.405 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 55.401 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 60.172 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 60.172 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>lion.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 43.363 | 0.988370 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 43.444 | 0.988656 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 45.319 | 0.992498 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 45.461 | 0.992923 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 46.040 | 0.994778 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 46.202 | 0.995235 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 45.453 | 0.995477 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 45.716 | 0.995931 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 44.537 | 0.995384 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 44.856 | 0.995825 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 43.353 | 0.994581 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 43.740 | 0.995237 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 42.322 | 0.994618 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 42.691 | 0.994010 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 41.713 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 41.895 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 45.818 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 45.739 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 54.151 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 49.758 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>spnza_bricks_a_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 46.562 | 0.993092 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 46.983 | 0.993694 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 45.915 | 0.991837 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 46.270 | 0.992423 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 46.459 | 0.992529 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 46.783 | 0.992956 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.145 | 0.994052 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.484 | 0.994428 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 47.678 | 0.994442 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 48.018 | 0.994955 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 47.819 | 0.993442 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 48.333 | 0.994270 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 48.577 | 0.993541 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 49.117 | 0.993944 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 48.447 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 49.181 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 48.131 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 49.117 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>spnza_bricks_a_spec-linear.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 47.739 | 0.998880 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 47.234 | 0.998784 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 46.877 | 0.998772 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 46.454 | 0.998687 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 47.063 | 0.998832 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 46.627 | 0.998745 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.120 | 0.998954 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 46.608 | 0.998842 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 46.687 | 0.998987 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 46.128 | 0.998860 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 46.996 | 0.998846 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 46.730 | 0.998715 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 49.330 | 0.998821 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 48.986 | 0.998815 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 49.203 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 48.889 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 48.789 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 48.789 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 57.162 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_arch_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 45.948 | 0.993736 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 46.391 | 0.994242 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 46.262 | 0.993137 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 46.595 | 0.993552 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 47.868 | 0.993996 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 48.157 | 0.994330 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 49.495 | 0.995697 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 49.705 | 0.995897 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 49.589 | 0.996888 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 49.854 | 0.997017 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 48.922 | 0.997533 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 49.071 | 0.997514 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 49.069 | 0.996930 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 49.369 | 0.997079 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 47.500 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 47.836 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 47.162 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 47.328 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_ceiling_a_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 45.762 | 0.986080 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 46.007 | 0.986341 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 45.358 | 0.984816 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 45.558 | 0.985052 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 46.325 | 0.986606 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 46.545 | 0.986950 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.050 | 0.987505 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.352 | 0.987989 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 47.521 | 0.987570 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 47.758 | 0.987955 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 47.665 | 0.987154 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 47.587 | 0.987478 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 47.045 | 0.985034 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 47.406 | 0.984005 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 46.484 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 44.841 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 48.339 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 47.997 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 60.172 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_column_a_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 48.072 | 0.993494 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 48.377 | 0.993824 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 47.748 | 0.993374 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 48.075 | 0.993745 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 47.725 | 0.994229 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 48.074 | 0.994621 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.372 | 0.995011 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.733 | 0.995437 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 46.240 | 0.995310 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 46.851 | 0.995984 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 45.144 | 0.994914 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 45.807 | 0.995585 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 43.387 | 0.991368 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 43.850 | 0.994278 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 42.102 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 42.261 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 43.096 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 42.372 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 51.721 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_column_b_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 43.556 | 0.988263 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 43.818 | 0.988973 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 45.909 | 0.989936 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 46.207 | 0.990480 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 47.681 | 0.993062 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 48.000 | 0.993457 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.945 | 0.994984 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 48.337 | 0.995304 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 47.243 | 0.995792 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 47.579 | 0.996082 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 45.999 | 0.996215 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 46.389 | 0.996646 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 44.930 | 0.997271 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 45.467 | 0.997385 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 43.463 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 43.793 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 43.405 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 43.405 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 48.131 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_column_c_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 44.925 | 0.993228 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 45.388 | 0.993866 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 44.642 | 0.992806 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 45.057 | 0.993418 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 45.016 | 0.993362 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 45.419 | 0.993941 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 45.729 | 0.994737 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 46.143 | 0.995192 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 45.712 | 0.995351 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 46.244 | 0.995842 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 44.417 | 0.995321 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 44.958 | 0.995744 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 44.461 | 0.993869 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 45.198 | 0.995620 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 44.708 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 44.817 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 43.161 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 44.071 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 54.151 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 52.390 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_curtain_blue_diff.ktx2 · 12 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 2048 × 2048 | DynamisTexture | 39.787 | 0.990391 | 1.000000 | 1.000000 |
| 0 | 2048 × 2048 | bc7enc_rdo | 39.281 | 0.989408 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | DynamisTexture | 37.977 | 0.985360 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | bc7enc_rdo | 37.244 | 0.982254 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | DynamisTexture | 38.928 | 0.978443 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | bc7enc_rdo | 37.645 | 0.968733 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | DynamisTexture | 43.060 | 0.978383 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | bc7enc_rdo | 41.925 | 0.968528 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | DynamisTexture | 44.867 | 0.986467 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | bc7enc_rdo | 44.070 | 0.980788 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | DynamisTexture | 45.804 | 0.990543 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | bc7enc_rdo | 45.308 | 0.987612 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | DynamisTexture | 44.180 | 0.993373 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | bc7enc_rdo | 42.877 | 0.992546 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | DynamisTexture | 44.972 | 0.994110 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | bc7enc_rdo | 44.126 | 0.994849 | 1.000000 | 1.000000 |
| 8 | 8 × 8 | DynamisTexture | 40.907 | N/A | 1.000000 | 1.000000 |
| 8 | 8 × 8 | bc7enc_rdo | 39.495 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | DynamisTexture | 38.845 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | bc7enc_rdo | 38.220 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | DynamisTexture | 54.151 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | bc7enc_rdo | 51.141 | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_curtain_diff.ktx2 · 12 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 2048 × 2048 | DynamisTexture | 40.759 | 0.988037 | 1.000000 | 1.000000 |
| 0 | 2048 × 2048 | bc7enc_rdo | 40.787 | 0.988840 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | DynamisTexture | 39.267 | 0.983168 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | bc7enc_rdo | 39.014 | 0.983463 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | DynamisTexture | 40.150 | 0.976229 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | bc7enc_rdo | 39.247 | 0.972962 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | DynamisTexture | 44.342 | 0.977954 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | bc7enc_rdo | 42.867 | 0.968308 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | DynamisTexture | 46.268 | 0.983987 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | bc7enc_rdo | 45.174 | 0.978380 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | DynamisTexture | 46.857 | 0.987472 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | bc7enc_rdo | 46.205 | 0.984346 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | DynamisTexture | 46.268 | 0.988048 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | bc7enc_rdo | 45.354 | 0.987226 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | DynamisTexture | 46.064 | 0.986209 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | bc7enc_rdo | 44.579 | 0.985595 | 1.000000 | 1.000000 |
| 8 | 8 × 8 | DynamisTexture | 43.033 | N/A | 1.000000 | 1.000000 |
| 8 | 8 × 8 | bc7enc_rdo | 41.483 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | DynamisTexture | 40.594 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | bc7enc_rdo | 40.727 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | DynamisTexture | 49.758 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_curtain_green_diff.ktx2 · 12 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 2048 × 2048 | DynamisTexture | 42.264 | 0.988343 | 1.000000 | 1.000000 |
| 0 | 2048 × 2048 | bc7enc_rdo | 42.455 | 0.989531 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | DynamisTexture | 40.960 | 0.984037 | 1.000000 | 1.000000 |
| 1 | 1024 × 1024 | bc7enc_rdo | 40.940 | 0.985055 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | DynamisTexture | 41.979 | 0.979349 | 1.000000 | 1.000000 |
| 2 | 512 × 512 | bc7enc_rdo | 41.489 | 0.976927 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | DynamisTexture | 45.758 | 0.982639 | 1.000000 | 1.000000 |
| 3 | 256 × 256 | bc7enc_rdo | 44.813 | 0.976292 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | DynamisTexture | 47.325 | 0.987422 | 1.000000 | 1.000000 |
| 4 | 128 × 128 | bc7enc_rdo | 46.522 | 0.983319 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | DynamisTexture | 47.624 | 0.989189 | 1.000000 | 1.000000 |
| 5 | 64 × 64 | bc7enc_rdo | 47.237 | 0.988042 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | DynamisTexture | 46.155 | 0.988006 | 1.000000 | 1.000000 |
| 6 | 32 × 32 | bc7enc_rdo | 45.532 | 0.988735 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | DynamisTexture | 46.963 | 0.989189 | 1.000000 | 1.000000 |
| 7 | 16 × 16 | bc7enc_rdo | 44.891 | 0.986985 | 1.000000 | 1.000000 |
| 8 | 8 × 8 | DynamisTexture | 43.927 | N/A | 1.000000 | 1.000000 |
| 8 | 8 × 8 | bc7enc_rdo | 42.613 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | DynamisTexture | 41.768 | N/A | 1.000000 | 1.000000 |
| 9 | 4 × 4 | bc7enc_rdo | 41.799 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | DynamisTexture | 51.141 | N/A | 1.000000 | 1.000000 |
| 10 | 2 × 2 | bc7enc_rdo | 51.721 | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 11 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_details_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 50.975 | 0.994836 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 50.566 | 0.994258 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 50.468 | 0.995101 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 50.231 | 0.994714 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 50.381 | 0.996191 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 50.308 | 0.996080 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 50.139 | 0.997179 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 50.232 | 0.997159 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 48.972 | 0.997631 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 49.223 | 0.997761 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 47.471 | 0.998282 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 47.754 | 0.998361 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 44.153 | 0.998110 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 44.611 | 0.998386 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 43.768 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 44.172 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 45.437 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 44.071 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 52.390 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 52.390 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_fabric_blue_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 40.331 | 0.975431 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 40.085 | 0.973018 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 40.470 | 0.965850 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 39.529 | 0.953281 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 43.838 | 0.975469 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 42.577 | 0.965642 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 45.915 | 0.986006 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 44.470 | 0.979343 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 47.701 | 0.993534 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 46.012 | 0.990761 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 45.994 | 0.995584 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 43.175 | 0.993401 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 51.218 | 0.998234 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 42.411 | 0.995925 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 51.960 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 52.001 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 52.043 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 52.768 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_fabric_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 41.399 | 0.988051 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 41.731 | 0.988979 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 41.740 | 0.983637 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 41.681 | 0.982839 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 45.307 | 0.981497 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 45.181 | 0.979540 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.957 | 0.988073 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.619 | 0.986854 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 49.909 | 0.993488 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 49.357 | 0.992506 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 49.466 | 0.994750 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 48.943 | 0.993877 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 50.373 | 0.997881 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 48.648 | 0.996570 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 49.783 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 50.395 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 50.511 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 50.282 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 55.401 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_fabric_green_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 41.252 | 0.985874 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 41.371 | 0.986173 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 41.604 | 0.981739 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 41.281 | 0.979162 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 45.161 | 0.981544 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 44.651 | 0.977170 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.463 | 0.987063 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 46.807 | 0.984575 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 49.021 | 0.992100 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 48.440 | 0.990594 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 48.421 | 0.993775 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 46.835 | 0.991070 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 49.928 | 0.997346 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 45.683 | 0.996158 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 50.395 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 50.630 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 50.395 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 50.065 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 55.401 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 49.758 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_flagpole_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 49.360 | 0.994083 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 49.670 | 0.994403 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 48.733 | 0.993319 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 48.926 | 0.993455 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 48.987 | 0.994151 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 49.146 | 0.994150 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 49.307 | 0.995725 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 49.467 | 0.995815 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 49.195 | 0.996511 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 49.571 | 0.996751 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 48.005 | 0.996918 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 48.374 | 0.997178 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 46.330 | 0.996782 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 46.826 | 0.996601 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 41.158 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 41.835 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 38.097 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 38.165 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 54.151 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 52.390 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_floor_a_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 44.672 | 0.986559 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 44.924 | 0.987046 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 44.823 | 0.987627 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 45.039 | 0.988018 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 46.124 | 0.989993 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 46.376 | 0.990451 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 47.022 | 0.990837 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 47.320 | 0.991305 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 47.459 | 0.990793 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 47.908 | 0.991598 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 47.725 | 0.989981 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 48.257 | 0.991474 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 47.769 | 0.989643 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 48.063 | 0.988886 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 48.131 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 48.393 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 47.868 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 48.339 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_roof_diff.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 40.995 | 0.994039 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 41.164 | 0.994322 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 39.200 | 0.993696 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 39.102 | 0.993504 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 38.411 | 0.994036 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 38.185 | 0.993590 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 37.988 | 0.994692 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 37.799 | 0.994451 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 38.337 | 0.993899 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 38.314 | 0.993885 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 40.118 | 0.992634 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 40.591 | 0.993396 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 42.673 | 0.988530 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 43.492 | 0.990626 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 46.473 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 46.976 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 48.484 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 48.484 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 51.721 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>sponza_thorn_diff.ktx2 · 10 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 512 × 512 | DynamisTexture | 38.423 | 0.975486 | 0.400558 | 0.400608 |
| 0 | 512 × 512 | bc7enc_rdo | 36.431 | 0.966481 | 0.400558 | 0.400360 |
| 1 | 256 × 256 | DynamisTexture | 36.376 | 0.964646 | 0.400513 | 0.400620 |
| 1 | 256 × 256 | bc7enc_rdo | 34.115 | 0.952861 | 0.400513 | 0.400177 |
| 2 | 128 × 128 | DynamisTexture | 34.481 | 0.953012 | 0.400574 | 0.400085 |
| 2 | 128 × 128 | bc7enc_rdo | 32.052 | 0.935601 | 0.400574 | 0.401428 |
| 3 | 64 × 64 | DynamisTexture | 32.748 | 0.938083 | 0.400635 | 0.400635 |
| 3 | 64 × 64 | bc7enc_rdo | 30.259 | 0.911432 | 0.400635 | 0.401611 |
| 4 | 32 × 32 | DynamisTexture | 31.450 | 0.908100 | 0.400391 | 0.406250 |
| 4 | 32 × 32 | bc7enc_rdo | 28.874 | 0.846116 | 0.400391 | 0.402344 |
| 5 | 16 × 16 | DynamisTexture | 31.423 | 0.885042 | 0.402344 | 0.398438 |
| 5 | 16 × 16 | bc7enc_rdo | 28.964 | 0.800159 | 0.402344 | 0.441406 |
| 6 | 8 × 8 | DynamisTexture | 33.061 | N/A | 0.406250 | 0.421875 |
| 6 | 8 × 8 | bc7enc_rdo | 31.457 | N/A | 0.406250 | 0.343750 |
| 7 | 4 × 4 | DynamisTexture | 37.023 | N/A | 0.375000 | 0.375000 |
| 7 | 4 × 4 | bc7enc_rdo | 36.976 | N/A | 0.375000 | 0.375000 |
| 8 | 2 × 2 | DynamisTexture | 46.748 | N/A | 0.500000 | 0.250000 |
| 8 | 2 × 2 | bc7enc_rdo | 46.950 | N/A | 0.500000 | 0.250000 |
| 9 | 1 × 1 | DynamisTexture | inf | N/A | 0.000000 | 0.000000 |
| 9 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 0.000000 | 0.000000 |

</details>

<details><summary>vase_dif.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 47.705 | 0.993766 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 48.056 | 0.994154 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 47.188 | 0.994156 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 47.532 | 0.994521 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 46.759 | 0.995181 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 47.211 | 0.995625 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 45.618 | 0.995404 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 46.199 | 0.995964 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 44.703 | 0.995329 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 45.284 | 0.995970 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 43.924 | 0.994185 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 44.658 | 0.995226 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 43.541 | 0.993661 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 43.925 | 0.994315 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 43.940 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 44.731 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 44.639 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 45.899 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 55.401 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 55.401 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>vase_hanging-linear.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 51.879 | 0.995498 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 51.394 | 0.995092 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 51.960 | 0.995873 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 51.535 | 0.995595 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 52.716 | 0.996980 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 52.376 | 0.996859 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 52.969 | 0.997536 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 52.705 | 0.997467 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 52.600 | 0.997818 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 52.595 | 0.997812 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 51.909 | 0.997848 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 52.006 | 0.997882 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 51.350 | 0.998130 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 51.504 | 0.998224 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 50.199 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 50.910 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 51.141 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 51.569 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 53.182 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>vase_hanging.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 51.879 | 0.995498 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 51.394 | 0.995092 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 51.930 | 0.995876 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 51.512 | 0.995603 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 52.541 | 0.996966 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 52.248 | 0.996847 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 52.719 | 0.997494 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 52.565 | 0.997427 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 52.415 | 0.997767 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 52.359 | 0.997767 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 51.794 | 0.997849 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 51.723 | 0.997808 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 51.467 | 0.997862 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 51.711 | 0.998226 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 50.690 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 50.199 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 47.500 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 49.472 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 57.162 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 54.151 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

<details><summary>vase_plant.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 43.207 | 0.989811 | 0.377954 | 0.377990 |
| 0 | 1024 × 1024 | bc7enc_rdo | 42.270 | 0.988594 | 0.377954 | 0.377965 |
| 1 | 512 × 512 | DynamisTexture | 40.841 | 0.983699 | 0.377800 | 0.377911 |
| 1 | 512 × 512 | bc7enc_rdo | 39.833 | 0.981480 | 0.377800 | 0.377964 |
| 2 | 256 × 256 | DynamisTexture | 38.010 | 0.974494 | 0.377945 | 0.377869 |
| 2 | 256 × 256 | bc7enc_rdo | 36.849 | 0.970172 | 0.377945 | 0.377991 |
| 3 | 128 × 128 | DynamisTexture | 35.208 | 0.960702 | 0.377930 | 0.377808 |
| 3 | 128 × 128 | bc7enc_rdo | 33.785 | 0.954981 | 0.377930 | 0.378052 |
| 4 | 64 × 64 | DynamisTexture | 32.770 | 0.944581 | 0.377930 | 0.380859 |
| 4 | 64 × 64 | bc7enc_rdo | 31.294 | 0.938156 | 0.377930 | 0.378906 |
| 5 | 32 × 32 | DynamisTexture | 30.607 | 0.923015 | 0.377930 | 0.379883 |
| 5 | 32 × 32 | bc7enc_rdo | 28.700 | 0.913784 | 0.377930 | 0.376953 |
| 6 | 16 × 16 | DynamisTexture | 28.569 | 0.865786 | 0.378906 | 0.382812 |
| 6 | 16 × 16 | bc7enc_rdo | 27.167 | 0.876038 | 0.378906 | 0.386719 |
| 7 | 8 × 8 | DynamisTexture | 26.214 | N/A | 0.375000 | 0.390625 |
| 7 | 8 × 8 | bc7enc_rdo | 25.152 | N/A | 0.375000 | 0.359375 |
| 8 | 4 × 4 | DynamisTexture | 27.122 | N/A | 0.375000 | 0.375000 |
| 8 | 4 × 4 | bc7enc_rdo | 26.752 | N/A | 0.375000 | 0.312500 |
| 9 | 2 × 2 | DynamisTexture | 40.727 | N/A | 0.500000 | 0.250000 |
| 9 | 2 × 2 | bc7enc_rdo | 48.411 | N/A | 0.500000 | 0.250000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 0.000000 | 0.000000 |
| 10 | 1 × 1 | bc7enc_rdo | 54.151 | N/A | 0.000000 | 0.000000 |

</details>

<details><summary>vase_round.ktx2 · 11 mips</summary>

| Mip | Dimensions | Encoder | RGBA PSNR (dB) | RGB SSIM | Source coverage | Decoded coverage |
|---|---|---|---|---|---|---|
| 0 | 1024 × 1024 | DynamisTexture | 45.995 | 0.992897 | 1.000000 | 1.000000 |
| 0 | 1024 × 1024 | bc7enc_rdo | 46.477 | 0.993585 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | DynamisTexture | 45.119 | 0.992822 | 1.000000 | 1.000000 |
| 1 | 512 × 512 | bc7enc_rdo | 45.609 | 0.993566 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | DynamisTexture | 44.655 | 0.993219 | 1.000000 | 1.000000 |
| 2 | 256 × 256 | bc7enc_rdo | 45.130 | 0.993910 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | DynamisTexture | 44.297 | 0.993480 | 1.000000 | 1.000000 |
| 3 | 128 × 128 | bc7enc_rdo | 44.697 | 0.994127 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | DynamisTexture | 44.495 | 0.994732 | 1.000000 | 1.000000 |
| 4 | 64 × 64 | bc7enc_rdo | 44.732 | 0.995070 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | DynamisTexture | 44.971 | 0.996642 | 1.000000 | 1.000000 |
| 5 | 32 × 32 | bc7enc_rdo | 45.373 | 0.996970 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | DynamisTexture | 45.387 | 0.998162 | 1.000000 | 1.000000 |
| 6 | 16 × 16 | bc7enc_rdo | 45.325 | 0.998284 | 1.000000 | 1.000000 |
| 7 | 8 × 8 | DynamisTexture | 45.730 | N/A | 1.000000 | 1.000000 |
| 7 | 8 × 8 | bc7enc_rdo | 45.838 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | DynamisTexture | 43.139 | N/A | 1.000000 | 1.000000 |
| 8 | 4 × 4 | bc7enc_rdo | 43.139 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | DynamisTexture | 55.401 | N/A | 1.000000 | 1.000000 |
| 9 | 2 × 2 | bc7enc_rdo | 46.748 | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | DynamisTexture | inf | N/A | 1.000000 | 1.000000 |
| 10 | 1 × 1 | bc7enc_rdo | inf | N/A | 1.000000 | 1.000000 |

</details>

## Sizes and determinism

| Category | Files | Bytes |
|---|---|---|
| OBJ | 1 | 21,109,957 |
| MTL | 1 | 6,723 |
| PNG, all supplied | 54 | 74,764,098 |
| MGI | 1 | 13,958,831 |
| KTX2 | 27 | 48,246,928 |

Two fresh cooks matched for every file. SHA-256 of the sorted hash list is 133f11087e396cbef467ffdcfd2f14904c1d3532c973367c8d42f50eb7ebf4eb. [Per-file hashes](evidence/cook.sha256) · [Geometry measurements](evidence/geometry.txt)

## Material inputs

The RGB chain diffuse takes alpha from its separate opacity mask. Foliage uses authored diffuse alpha. The hanging vase has distinct colour and linear KTX2 files.

| Skipped file | Reason |
|---|---|
| textures/background_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/chain_texture_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/lion2_bump.png | No reference in sponza.mtl. |
| textures/lion_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/spnza_bricks_a_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/sponza_arch_bump.png | No reference in sponza.mtl. |
| textures/sponza_arch_spec.png | No reference in sponza.mtl. |
| textures/sponza_ceiling_a_spec.png | No reference in sponza.mtl. |
| textures/sponza_column_a_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/sponza_column_a_spec.png | No reference in sponza.mtl. |
| textures/sponza_column_b_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/sponza_column_b_spec.png | No reference in sponza.mtl. |
| textures/sponza_column_c_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/sponza_column_c_spec.png | No reference in sponza.mtl. |
| textures/sponza_details_spec.png | No reference in sponza.mtl. |
| textures/sponza_fabric_purple.png | No reference in sponza.mtl. |
| textures/sponza_fabric_spec.png | No reference in sponza.mtl. |
| textures/sponza_flagpole_spec.png | No reference in sponza.mtl. |
| textures/sponza_floor_a_spec.png | No reference in sponza.mtl. |
| textures/sponza_thorn_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/sponza_thorn_mask.png | Diffuse already has authored cutout alpha. |
| textures/sponza_thorn_spec.png | No reference in sponza.mtl. |
| textures/vase_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/vase_plant_mask.png | Diffuse already has authored cutout alpha. |
| textures/vase_plant_spec.png | No reference in sponza.mtl. |
| textures/vase_round_bump.png | Height-to-normal conversion pending (DynamisTexture #17). |
| textures/vase_round_spec.png | No reference in sponza.mtl. |
