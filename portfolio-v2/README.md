# Portfolio V2 — interactive lab
Original Blender scene with a Three.js camera and a GPU-independent 360° Blender panorama. Scan the virtual access card, then drag to look around (or use arrow keys and Tab/Enter). Spatial hit targets identify project exhibits, hobbies, leadership and achievements.

The rover exhibit now opens a separate scroll-driven kinetic experience. A marble follows an original modeled rail, triggering lever rotations and interpolated component group offsets; the final stage restores the assembly. Seven original Blender perspective renders and a camera-projected marble path support browsers without WebGL. The model is conceptual, not exact CAD. The technical narrative is based on the MTE502 project's published case study and distinguishes the demonstrated threshold-based heading control from a future PID refinement.

Build scripts:
* `build_lab.py`: original scene and GLB.
* `render_hd.py`: higher-resolution stills and 4096 × 2048 panorama. Set PANO_ONLY=1 to render just the panorama. For the lab, publish the HD stills prefixed with hd- in `assets/portal`, split the panorama into binary parts, update the portal manifest.
* `build_rover.py`: original kinetic rover stage, grouped GLB, seven renders and path data. gzip/split the model, publish the files and manifest under `assets/kinetic`.

The existing non-V2 site is unchanged.
