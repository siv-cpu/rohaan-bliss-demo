ROHAAN BLISS INTERACTIVE HERO DEMO

RUN IT

On Windows, double-click start-demo.bat. It starts a Python 3 static server
bound to this computer only and opens http://127.0.0.1:8000/.
Keep the small server window open while using the demo; close it to stop the
server. JavaScript modules and local 3D assets need an HTTP origin and will
not work reliably when index.html is opened directly as a file.

If Python 3 is not installed, open a terminal in this folder and run:
  python -m http.server 8000 --bind 127.0.0.1
Then visit http://127.0.0.1:8000/.

DEMO SCOPE

- The full-screen hero uses the existing Rohaan Bliss elevation image and
  project hero image, with no visible project copy, icon-only controls and
  14 invisible residential-floor click areas. Hover or keyboard-focus a floor
  to reveal its tooltip; click or tap to open the corresponding plan.
- On page load, the elevation animates from a close, slightly blurred zoom to
  its full view; hotspots appear after the zoom settles.
- Floor plans are local Bliss references copied from the supplied assets and
  the existing project page. Floors 2/3/5 and 4/7/10 use the exact supplied
  plan groups; other floors use the available typical-plan references or the
  supplied 13th-floor plan.
- The elevation is a fixed image, not a rotatable 3D model.
- No Rohaan Bliss GLB model was present in the existing project files. The
  separate 3D view therefore uses clearly labelled, procedural demo geometry.
- The virtual-tour panel uses two genuine sample 360-degree panoramas of a
  common room and a kitchen. They are not photographs of Rohaan Bliss
  interiors. Credits are in
  assets/THIRD-PARTY-NOTICES.txt.
- Only these two sample panorama scenes are included.

REPLACING ASSETS

Update paths and labels in js/bliss-assets.js:
- images.elevation and images.environment
- floorPlans and the floor-to-plan assignments in floors
- model.path for a Rohaan Bliss .glb file
- tour.scenes panorama paths and scene hotspots

For GLB floor isolation, name the model groups floor-1 through floor-14.
If the model has no matching groups, the model can still rotate and zoom, but
individual floor isolation will be reported as unavailable.

The demo is a separate static project. It does not modify the original Bliss
website. Verify project facts, asset usage rights and replacement imagery
before publishing a production property experience.
