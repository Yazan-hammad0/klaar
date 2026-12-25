# Look A2: the same idea, a real city

25 December 2026. The founder chose look A, but its drawing felt like Minecraft: blocky, flat colours, a toy car. This branch tries a new way of drawing. The idea, the screens, the cyclist and the clear traffic stay. **One scene is built, in three moods. Nothing else, until the founder picks a mood.**

| Golden evening | Rainy night | Grey windy morning |
|---|---|---|
| ![Evening](looks/a2/evening.png) | ![Night](looks/a2/night.png) | ![Morning](looks/a2/morning.png) |

These are real output at iPhone size (390 by 844 points), with the question as real text on top. To see them live: `python3 -m http.server 8765`, then `/look/a2/?m=evening`, `night` or `morning`.

## Which way to draw: advice
**Render the scenes in advance, and play the movement as short clips made from the same scene.** Not live 3D.

Both ways were built from the same meshes, the same camera and the same light, and compared:

![Live 3D on the left, rendered in advance on the right](looks/a2/live-3d-left-prerendered-right.jpg)

| | Live 3D in the app | Rendered in advance (advised) |
|---|---|---|
| Beauty | Decent, but it looks like a phone game: hard edges, no light that bounces, shadows without softness | Soft shadows, haze, real reflections. Three critics said: not a toy |
| Size | This one corner: 850,000 triangles in 189 pieces, 32 MB (11 MB compressed), plus 4 MB of surfaces and sky and 0.15 MB of code. The pieces can be shared, and more work would make them smaller | 77 to 91 KB for a picture. 160 pictures: about 13 MB. Clips: @CLIP@ |
| Older phone | Not measured. This many triangles is a real risk for speed, heat and battery | Shows a picture. Any phone that runs the app can do that |
| Offline | Yes, once stored | Yes, once stored |
| 160 situations | One description each. Every phone draws them itself | One description each. Our computer draws them once |
| Freedom | Camera can move anywhere | Fixed camera per scene. A change means rendering that scene again |

What it costs:
- **Time to render, measured on a machine with 4 processors and no graphics card:** about 1 minute for a picture, so about 3 hours for 160. @CLIPTIME@
- **Moving parts live on top of a picture** (the car as live 3D, the street as a picture) was not built. The car would lose its shadow and reflection, and look pasted on. Clips keep them.
- **Work before 160 is real:** the generator knows one road shape (a side street on the right). The app's questions also need crossroads, straight roads, lanes, roundabouts, motorway and exits. It has a car, a bike, a tram and a walker, and still needs a lorry, a bus, a scooter, a child and parked cars. That is the larger part of the work. A picture of every situation has to be checked by eye against the rule.

## One set of building blocks for every place
Asked by the founder on 25 December: more cities later, and places that fit the lesson, so you remember the scene. Nothing of this is built yet.

- **A situation** is a small file: which road shape, who is where, who goes first, which place, which city. See `look/studio/right_turn.json`. The road, the paint, the shark teeth and the sign are worked out from it, so they cannot differ per mood or city.
- **A place** is a set of blocks round that road: city centre (trams, cycle paths, priority), suburb (30 zone, parked cars, children), motorway (joining, changing lanes), country road.
- **A city** is a choice of fronts, brick colours, towers and skyline. A new city means a new list of buildings, not new roads, cars or people.
- **A mood** is a sky, a wetness and a colour setting. All three moods here come from one scene.

**The two signature scenes** come first after the mood is picked, because they confused the founder most: a street that bikes and cars share, and then trams. Both need their rules read at the official source before they are drawn.

## Is the traffic right?
The road, the paint and the positions come from look A, which was checked before: right-hand traffic, the red cycle path goes on over the side street with white blocks, shark teeth point at the traffic that comes out of the side street, their give-way sign faces them (we see its back), the car indicates right, the cyclist goes straight on and goes first. The tram has its own grass track on the other side of the road and does not cross anybody. She stands 1.1 m further back than in look A, so she does not hide the shark teeth. Three critics looked for traffic mistakes and found none. That is not a check by a driving instructor.

The camera is a compromise: about 4.9 metres high. Really low, like in a city game, the shark teeth become a line and the question unclear.

## Critic rounds
Each by a critic who had not seen it before, next to the look A of today.

| Round | Toy? | Like any AI app? | What changed after it |
|---|---|---|---|
| 1 | Evening no, except the car. Night no. Morning no | Evening partly, night yes, morning least | Side street visible, a separate indicator, calmer reflections, glass, number plate, a jacket with a hem, brighter morning, rain, towers |
| 2 | No, except the car | Evening no, night slightly, morning no | Car finish and mirrors, damp asphalt in one piece, headlights, tram front, shop figures removed |
| 3 | **No, for all three** | **No, for all three** | Wider car, larger indicator, no puddles on the markings, a centre line beside the car, lighter evening and morning. No critic has seen this last pass |

What round 3 still found, and is left: the street is empty (no other traffic, few people), the shop windows hold vague shapes, the rear window is dark, the shark teeth stay small, the bottom of the picture is quiet, evening and night cost some of look A's brightness.

Its advice for all 160 scenes: the soft light of the morning, made brighter, because no hard shadow falls over the markings. Evening and night for special scenes.

## Licences
Nothing in the pictures comes from outside. The car, the bike, the cyclist, the tram, the buildings, the trees, the skies and every surface are made by our own code in `look/studio/`. The car copies no make, the bridge and towers are no real building, and the number plate says KLAAR.

| What | Licence | Goes into the app? |
|---|---|---|
| Overpass, the letters | SIL Open Font License 1.1 (`look/fonts/OFL-Overpass.txt`) | Yes, already in look A |
| Mitsuba 3.10.0, draws the light | BSD 3-clause | No, a tool |
| Intel Open Image Denoise, cleans the picture, through pyoidn 2.5.1.0 | Apache 2.0, pyoidn MIT | No, a tool |
| NumPy 2.5.5, SciPy 1.18.1, scikit-image 0.26.0, Shapely 2.2.0 | BSD 3-clause (NumPy also has parts under 0BSD, MIT, Zlib and CC0) | No, tools |
| mapbox_earcut 2.1.0 | ISC | No, a tool |
| Pillow 13.0.0, fast-simplification 0.2.0 | MIT-CMU, MIT | No, tools |
| three.js 0.188.0, esbuild 0.28.2 | MIT | Only for the live 3D comparison, not in this repo |

Blender was not used. The number plate letters come from the font inside Pillow.

## Make the pictures again
```
pip install mitsuba==3.10.0 pyoidn==2.5.1.0 numpy scipy scikit-image shapely mapbox_earcut pillow
python3 look/studio/street.py evening 780 48     # or night, morning: one picture, a few minutes the first time
```
The result is in `$KLAAR_CACHE` (default `/tmp/klaar-look`). `live.py` and `live.mjs` are the live 3D side, `clip.py` the movement.

## Not tested
A real phone, Safari, large text, a small phone, a screen reader and the answers. The buttons do nothing yet: this page shows a look.
