# Hassan's Lab — Night-drive concept

A separate development preview. The current portfolio and case-study pages are unchanged. Original Blender geometry and materials use a graphite/indigo/ice-blue ambient lighting scheme. The rover is an illustrative model informed by the project report and available photo; the enclosed CoreXY printers are illustrative models, not exact manufacturer CAD files.

The Three.js preview has animated sliding doors, guided camera stations, drag-controlled camera rotation at every location and optical bloom. For devices lacking real-time WebGL the viewer transitions between authored Blender station renders and offers a drag-controlled 360-degree perspective view of the lab panorama at the overview. Use arrow keys in look-around mode; Escape returns from the immersive view.

## Rebuild assets
Run from this directory with Blender 4.x:
```
blender -b --factory-startup --python build_lab.py
blender -b --factory-startup --python render_views.py
mkdir -p assets/night
gzip -9 -c assets/lab.glb > assets/lab-model.gz
split -b 125k -d -a 2 --additional-suffix=.bin assets/lab-model.gz assets/night/lab-
split -b 125k -d -a 2 --additional-suffix=.bin assets/panorama.jpg assets/night/pano-
cp assets/entrance.jpg assets/entrance-open.jpg assets/lab-interior.jpg assets/station-*.jpg assets/night/
```
The webpage reads all model and panorama parts from `assets/night`. If a future model or panorama changes the number of parts, update the part manifests in scene.js and panorama.js. The .blend and uncompressed GLB are reproducible from the included source.

The project-specific kinetic animations and permanent lab name remain planned for later.
