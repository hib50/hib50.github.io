# Hassan's Lab — portfolio concept

Independent V2 prototype. The original portfolio is unaffected. Original authored Blender scene, interactive Three.js viewer, real-time camera route, card entrance, and pre-rendered image fallback. The lab and equipment are conceptual models, not exact CAD replicas or a representation of an existing facility. Project-specific kinetic animations are not part of this initial environment prototype.

## Rebuild the 3D assets
From the `portfolio-v2` directory with Blender 4.x:
```
blender -b --factory-startup --python build_lab.py
blender -b --factory-startup --python render_fix.py
blender -b --factory-startup --python render_stations.py
gzip -9 -c assets/lab.glb > assets/lab-model.gz
```
The builder writes the editable .blend scene and uncompressed .glb into assets. Only the compressed WebGL model and rendered JPEGs are needed for web delivery. The viewer loads Three.js r170 from jsDelivr, with rendered-image navigation if WebGL or the external module cannot load.

The tour uses accessible buttons and a reduced-motion mode and retains links to the current portfolio.
