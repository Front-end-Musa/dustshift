# Making a new car, landscape or film

The supplied game assets are complete. Everything below is optional. Use a working copy if you want to preserve them, as these commands overwrite the generated artwork. Start in the **production** folder.

## Astra 07

Open **Astra.blend** in Blender to inspect the bodywork, materials, lights and camera. It has an embedded font for the decals. Render with F12. If you want to change the vehicle in both the game and the assembly viewer, edit **vehicle.py**. That file is the common source for both.

These commands use Blender 4.3.2 and Cycles. The scripts initialise an empty Blender scene. Use them as separate background processes as shown.

```sh
mkdir -p render
blender -b -t 8 --python-exit-code 1 --python vehicle.py -- test
```

Review **render/test.png** and **render/rear.png** first. To export a new editable scene, use the command below. It replaces **Astra.blend**.

```sh
blender -b -t 8 --python-exit-code 1 --python vehicle.py -- save
```

To regenerate the views used by the game, make the renders and convert them to WebP. The conversion step uses the free local Node.js package **sharp**. It leaves transparent edges intact and smooths noise on the turntable frames.

```sh
blender -b -t 8 --python-exit-code 1 --python vehicle.py -- prod
node bake.cjs
```

The result is 198 images across three paint finishes. Each finish has one large studio view, 17 steering angles and 48 views spaced 7.5° apart.

Generate the assembly geometry separately.

```sh
blender -b --python-exit-code 1 --python mesh.py
```

**mesh.py** uses named sections of the vehicle script and adds the exposed frame and powertrain. Keep those section markers when editing the script. Each vertex in **../assets/astra.bin** has three signed 16-bit coordinates in quarter millimetres and a separation group. Each triangle holds three 16-bit indices, a material number and an assembly number. **../model.js** reads these arrays directly.

## Landscapes

```sh
bash landscapes.sh
```

The scenery uses C++17, GCC with OpenMP and ImageMagick with WebP support. **world.cpp** draws the atmosphere, rings, planets, stars and aurora. **land.cpp** projects ridges at three depths. **cliffs.cpp** produces the roadside formations and asphalt texture. Intermediate images are in **render/**. The 24 finished textures are written to **../assets/**.

After changing any assets, run `node build.cjs` and `node test.cjs` from the project root.

## Film

```sh
bash movie/render.sh test
bash movie/render.sh
```

The first command samples two frames from each of the ten shots. The second writes **render/Dustshift.mp4**, a silent 1920 × 1080 sequence with 828 frames at 30 fps. The script uses a little-endian Linux system, Node.js, g++, Cairo 2 ABI, libwebp 7 ABI, Fontconfig and FFmpeg with libx264. The local Fontconfig file points to the bundled typefaces.

Change the edit points and camera moves in **movie/cut.js**. The game runs its reference controller on all three tracks. The film samples the resulting replays and passes each frame's drawing commands through **movie/stream.js** to **movie/film.cpp**. Cairo renders the frames and FFmpeg encodes them directly, so there's no frame sequence to store.
