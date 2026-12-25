# Look A2: the same idea, a real city

25 December 2026. The founder chose look A, but its drawing felt like Minecraft: blocky, flat colours, a toy car. This branch tries a new way of drawing. The idea, the screens, the cyclist and the clear traffic stay. **Built: one scene in three moods, and one test drive of about a minute with three decisions. The founder has tried the drive and chose this way of drawing.**

| Golden evening | Rainy night | Grey windy morning |
|---|---|---|
| ![Evening](looks/a2/evening.png) | ![Night](looks/a2/night.png) | ![Morning](looks/a2/morning.png) |

These are real output at iPhone size (390 by 844 points), with the question as real text on top. To see them live: `python3 -m http.server 8765`, then `/look/a2/?m=evening`, `night` or `morning`.

## The test drive
Asked by the founder on 25 December: a lesson is a drive. Open it with `python3 -m http.server 8765`, then `/look/a2/drive/` (add `?m=night` or `?m=morning`).

**The founder drove it on his iPhone on 25 December: it runs smoothly, and seeing what happens after a wrong answer is what makes it work.** After that four things changed: real speeds, choosing the light at the start, a new tram, and an ordinary neighbourhood instead of towers.

About 57 seconds of driving without mistakes, three decisions: the right turn with the cyclist beside you, the cycle lane painted on the street, the tram from the left. At the end the car parks in a free parking place. The questions, answers, explanations and sources are copied word for word from `js/content.js` by `look/studio/questions.mjs`; a test fails if they differ.

- **Choose the light first:** evening, night, morning or misty is part of the first screen, one tap. The choice is remembered. During the drive the button at the top right changes it.
- **Hold your thumb anywhere and the car drives; let go and the whole world slows to a stop.** At a decision the car stops by itself, the question is at the top, the four answers slide up at the bottom where the thumb is. Letting go never chooses an answer: a touch counts only if it also began on that answer.
- **A wrong answer plays out:** the cyclist or the tram has to brake. Nobody is touched. The car stops by itself, and one line says why, with the official rule. There is no score for speed and no steering.
- **Other ways to drive:** tap to drive and tap to stop; a real button for a keyboard and a screen reader; still pictures, which come by themselves when a phone asks for less movement. The way of driving is in the pause screen and is remembered.
- **Offline:** the street, the cars and the mood you chose are kept on the phone. Another mood is kept once you have opened it.
- **Seen from just behind the car, not from the driver's seat.** The cyclist who matters is beside you and a little behind. From the seat she is only in the mirror or over your shoulder; from behind the car you see her, your own car, the indicator and the lines together. The real exam shows a driver's view, so the clips for the mock exam should use that one.

### Speeds
| Where | Speed | Why |
|---|---|---|
| Avenue | up to 50 km/h | 50 is the limit inside a built-up area: RVV article 20, [page 26](https://www.government.nl/binaries/government/documents/leaflets/2013/09/24/road-traffic-signs-and-regulations-in-the-netherlands/road-traffic-signs-and-regulations-in-the-netherlands.pdf#page=26) |
| Neighbourhood street | up to 30 km/h | Zone sign 30 on both sides of the street: sign A1 (page 7) and zone signs, article 66 (page 43) |
| The turn, beside the cyclist, over the rails, parking | about 14, 23, 20 and 19 km/h, then to a stop | Our choice of careful driving, not a rule |

The meter shows the speed the car really has in the scene, measured from how far it moves, with the limit of the street as a round sign next to it. A test checks both, and that the car never goes over the limit or brakes harder than 3 m/s2. The avenue got longer so the car has room to reach 50.

### The neighbourhood
Joined houses of 3 to 6 floors that all differ: red and brown brick, white frames and bay windows, some white plaster, some grey sixties blocks, shops on corners. Two towers are left, far away. The street has a red cycle lane with a broken line and bike symbols on both sides, a brick strip in the middle, parking places beside the lane, bare plane trees, people, bikes, bins, a tram stop, wires, and cars, cyclists and a tram that drive.

- Rules behind it, all from the same booklet: no parking within 5 metres of a junction (article 24, page 29), bikes may stand on the pavement (article 27, page 30), no stopping on a cycle lane (article 23, page 29).
- **All extra traffic goes through the same test as the rest:** own half of the road, never in each other's way, no car crosses the rails just before the tram, people stay on the pavement, parked cars stay inside their places and away from junctions.
- The tram's torn windows came from the shape: the front was cut from the side without its own direction, so the glass and the body crossed each other. The tram is now built with clean window, door and front pieces. Its form and colours are our own.

### Morning and Misty
The first morning was grey mist, which is not what morning promises. **Morning** is now clear: a low sun, a blue sky, long shadows. The sun shines along the second street, so the lane stays in the light, and lines inside a shadow stay readable. The old one stays as **Misty** and costs 52 KB. The sun of the morning stands on the same side as that of the evening. That is not how a real day goes, but only from there both streets are in the sun.

### More kinds of people
People differ in age, build, height, skin, hair, headscarf and clothes, all from one shared walking body and one cyclist with a few extras (`look/studio/folk.py`). New: a parent with a child on the bike, a cargo bike, a delivery rider without a brand, an older person with a walker, a dog walker, a parent with a child on foot, an older couple, two friends, and people talking at the tram stop. The cyclists of the questions stay as they were. The traffic test also covers the dog and the walker, follows everybody for two minutes, and checks that nobody new stands between you and what a question is about. Two people who pass each other may touch for about a second. Faces are plain, and the parent and child on foot do not hold hands.

### Compared with the versions the founder drove
| | Version 1 | Version 2 | Now |
|---|---|---|---|
| First download, one mood | 1.51 MB | 1.33 MB | 1.38 MB |
| Triangles per picture in the evening, average / most | 326,000 / 407,000 | 302,000 / 375,000 | 302,000 / 367,000 |
| The same at night | 134,000 / 202,000 | 150,000 / 204,000 | 145,000 / 196,000 |
| The same in the clear morning | none | none | 285,000 / 350,000 |
| The same in the mist (the old morning) | 134,000 / 202,000 | 149,000 / 204,000 | 144,000 / 195,000 |
| Draw calls in the evening, average / most | 32 / 39 | 32 / 37 | 32 / 37 |
| The same at night | 15 / 20 | 19 / 22 | 20 / 25 |
| The same in the clear morning | none | none | 32 / 37 |
| A drive without mistakes | 57 seconds | 57 seconds | 57 seconds |

The clear morning costs about as much as the evening, because it has a sun and so real shadows. It is not heavier than the evening he already drove.

Things that stand there many times (parked cars, trees, bikes, people) are now drawn in one go, and simpler when they are far away. That is why a fuller street is not heavier. **It was not measured on a real phone.**

## More places, as small packs
`look/a2/places/` holds places for the lessons that come next. Only the places, no questions yet. Open `look/a2/places/` to look at them in the four lights.

- **A pack holds only what is new:** the street, its list, and per mood the mirror pictures, colours and light. Cars, people, surfaces and skies are the ones the drive already has. It loads when it is needed: `KLAAR_PLACE.load(name)` and `KLAAR_PLACE.mood(name, mood)` in `place.js` give exactly what `KlaarDraw` and `setMood` take in `js/street.js` on `look/app`.
- **To make one:** `look/studio/place_<name>.py` describes it, `python3 look/studio/place.py <name> shared evening night morning misty` packs it. After a change to the drive's own data, pack the places again.
- **Widths, heights and roofs are checked against real streets.** See "Real measures" below. The packs hold no map or building data, only our own shapes in these sizes.

| Place | Pack with one mood | All four moods | Triangles in sun / without sun | Draw calls, most |
|---|---|---|---|---|
| Roundabout with a cycle path around it | 0.29 MB | 0.38 MB | up to 254,000 / 139,000 | 22 |
| Shopping street with a zebra crossing and a bus stop | 0.22 MB | 0.30 MB | up to 247,000 / 146,000 | 29 |
| Quiet residential street in a 30 zone | 0.46 MB | 0.53 MB | up to 299,000 / 159,000 | 23 |

Signs and markings, from [Road Traffic Signs and Regulations in the Netherlands](https://www.government.nl/site/binaries/site-content/collections/documents/2024/02/09/road-traffic-signs-and-regulations-in-the-netherlands/Road+Traffic+Signs+and+Regulations+in+the+Netherlands.pdf) (page numbers of the PDF):
- Roundabout: B6 give way (page 7), D1 roundabout and D2 keep this side (page 9), shark teeth (article 80, page 46). No parking within 5 metres of a junction (article 24, page 29).
- Shopping street: L2 pedestrian crossing and L3b bus stop (page 14), B6 and shark teeth where the side street comes out. Nobody parks within 5 metres of the zebra or a junction, or within 12 metres of the bus stop (articles 23 and 24, page 29). The booklet does not say if the 12 metres also count across the road, so both sides are kept clear.
- Residential street: A1 with zone 30 at every way in (page 7, article 66). The junction is equal, so it has no signs, lines or shark teeth: drivers from the right go first (article 15). Parked cars stay 5 metres from the junction and never stand in front of a driveway (article 24, page 29).
- The booklet does not give the sizes of markings. Those are ordinary sizes, **not checked** against the official text on wetten.overheid.nl, which refuses automatic visitors.

## Real measures
Read on 25 December 2026: four ordinary pieces of Rotterdam of 300 to 400 metres (a shopping quarter, a quarter from before the war, post-war rows, a garden suburb), and 18 roundabouts in and around the city. Only statistics were kept: no street or house is copied. The middle number is the median, the others the lower and upper quarter, in metres. Scripts: `look/studio/measure/`.

| From the BGT | Shopping | Before the war | Post-war rows | Garden suburb | Ours |
|---|---|---|---|---|---|
| Road | 3.5, 5.3, 7.6 | 3.7, 5.8, 6.5 | 4.9, 5.1, 7.0 | 3.6, 3.6, 4.4 | shops 6.2, homes 5.2 |
| Pavement, one side | 3.5, 4.8, 6.2 | 2.6, 4.2, 5.3 | 1.7, 2.7, 5.4 | 1.4, 3.0, 5.8 | shops 4.5, homes 2.6 |
| Parking strip | 1.8 | 1.8 | 1.8 | 1.8 | 2.2 and 2.1, our cars are 1.84 wide |
| Front to front | 16, 26, 40 | 15, 25, 40 | 17, 18, 21 | 17, 30, 36 | shops 19.6, homes 21.6 |
| Front garden or yard | rare | rare | 2.5, 3.6, 5.7 | 3.0, 3.6, 5.5 | homes 3.5 |

| From 3DBAG | Shopping | Before the war | Post-war rows | Garden suburb | Ours |
|---|---|---|---|---|---|
| Short side of a house | 5.4, 6.8, 8.1 | 6.9, 7.1, 7.8 | 5.7, 9.6, 10.2 | 4.7, 5.0, 5.5 | shops 5 to 7.4, homes 5.1 |
| Long side | 13, 14, 17 | 11, 11, 13 | 10, 12, 14 | 8, 10, 12 | shops 14, homes 9.6 |
| Top of the roof | 13, 15, 16 | 13, 13.5, 16 | 8, 12, 12 | 8.5, 9.1, 9.6 | shops up to 15, homes 9.6 |
| Slope of a pitched roof | 38, 43, 49 degrees | mostly near flat | 29, 30, 32 degrees | 39, 49, 51 degrees | homes about 40 degrees |

Roundabouts with a cycle path all the way round (6 of the 18 at 98% or more, 3 more nearly): outer edge of the road 13 to 19 from the middle, cycle path from 16 to 22, 2.1 to 3.5 wide. Ours: 16, 21 and 2.4, close to one real roundabout.

Not measured: how round the corners are, and Rotterdam 3D (`www.3drotterdam.nl`, not reachable from the building session).

## Which way to draw: live 3D
**Decided on 25 December, after the founder's test.** The text and numbers below are from the comparison before that decision, with the first, emptier street. The mix is no longer in the code.

**The phone draws the street, the car and the people itself.** Our computer only works out small mirror pictures and the colour of the light in advance, about 45 KB per street and mood. This replaces the earlier advice of rendered pictures and clips.

Why: you can stop at any moment, every decision can have two endings, it is by far the smallest download, a new situation costs no computer time, and side by side it holds up. The first live test looked like a phone game because its light was simple; this one has real sun shadows, haze, mirror pictures and an exposure like an eye.

The same moment three ways, same street, same camera. More: [cycle lane](looks/a2/drive-2.jpg), [tram](looks/a2/drive-3.jpg), [night](looks/a2/drive-night.jpg).

![Live 3D, the mix, and a picture rendered in advance](looks/a2/drive-1.jpg)

| | **Live 3D (chosen)** | Mix: the street's light worked out in advance | Clips rendered in advance |
|---|---|---|---|
| Beauty | Clear sun and shadow. Night is clear, but without the rich wet reflections | Softer corners, a little richer fronts. Most people will not see the difference | Best: grass blades, true reflections, soft shadows |
| Stop at any moment, two endings | Yes | Yes | Yes, but every ending is its own film |
| **First download, one mood** | **1.5 MB** | 2.1 MB | 14 to 29 MB |
| **A next drive of three situations, one mood** | **0.8 MB** | 1.4 MB | 14 to 29 MB |
| **160 situations, one mood**, streets used again (12 streets) | **11 MB** | 18 MB | about 80 to 140 MB as short clips with a still camera; 750 MB to 1.5 GB as whole drives |
| **160 situations, three moods**, streets used again | **12 MB** | 34 MB | three times that |
| 160 situations, one / three moods, if every drive had its own street (53) | 45 / 49 MB | 77 / 147 MB | the same as above |
| Drawn per picture, measured through the whole drive | Evening: 321,000 triangles on average, 407,000 at most. Night: 131,000 on average | Evening: 167,000 on average, 251,000 at most. Night: the same as live | none, it is a film |
| Speed on an older phone | Not measured. The largest risk, in the evening | Not measured | Not measured, the least risk |
| Computer time for a new street | about 1 minute per mood | 6 to 11 minutes per mood | about 8 hours per drive and mood |
| Computer time for a new situation in a street that exists | none | none | the same again: a new film |

If the evening is too slow on an older phone: work out the street's shadows once instead of for every picture. They do not move.

How to read the numbers:
- **Measured here:** every file of this drive. Street 788 KB (all moods share it), mirrors, sky and colours 37 to 50 KB per mood, car, cyclist, tram, surfaces and lists 623 KB once for the whole app, code 21 KB. The mix adds 611 to 622 KB of light per mood. Compressed as sent.
- **Worked out from that:** the totals. "12 streets" is an estimate: about 13 situations per street, by changing who is where, who comes from which side and what the question is. Different signs or lines need another street or a sign that can be swapped. 53 streets is the worst case.
- **Clips:** 14 frames of this drive were rendered with a moving camera, 586 wide, 12 a second: 130 to 270 KB per second of film and about 22 seconds of computer time per frame. A whole drive with all its endings is 109 seconds. The totals are worked out from that small sample, so read them as a size, not as a promise. The short clips are 5 seconds before the question and 5 for each ending, with the still camera measured below. Twelve frames a second is also less smooth than the live drive.
- **Only the mood you chose is loaded.** That is how the test drive works. With live 3D it hardly matters for the size: a second mood is about 45 KB per street.
- **Lesson packs:** a drive is one pack of about 0.8 MB. Loading the next two lessons ahead on wifi is less than 2 MB. An iPhone does not tell a web page whether it is on wifi, so there it has to be a button ("Download the next lessons") or be done by the store app.
- **AVIF or WebP:** it matters for pictures, hardly for live 3D, where pictures are only about 0.17 MB of 1.5. The three mood pictures (780 by 1688): AVIF at quality 60 is 62 to 69 KB, WebP at 75 is 58 to 71 KB, so there is no clear winner. They come from the WebP files in this branch, not from the originals. 160 still pictures in one mood are about 10 MB, in three about 31 MB; with a right and a wrong ending for each, three times that.
- **Work for a new situation in a street that exists:** 10 to 15 lines that say who drives where and when, both endings, a question from the bank, the traffic test, and a look by eye in every mood. **A new street:** a plan of its road, lines and houses (this one is `look/studio/drive.py`), then the mirrors. Roundabouts, motorways, traffic lights, lorries, buses and children still have to be made once.
- **An older phone:** when pictures take too long, the page draws fewer pixels, not fewer pictures per second. The founder's own iPhone ran the first version smoothly; an older phone was not tried. If it is too slow, still pictures of the same street are the way back.

The first comparison, with one very detailed corner (850,000 triangles, 11 MB compressed), is in [this picture](looks/a2/live-3d-left-prerendered-right.jpg). The test drive has a far lighter street.

## Clips for the mock exam
The CBR says some real questions start with a clip of at most 5 seconds that ends in a still picture. **Yes, the same scenes can make those.** Two ways, neither is built:
- The app plays the situation itself from the driver's seat for 5 seconds and stops. No extra download.
- A rendered film. One was made to measure it: 4.5 seconds, still camera, 586 wide: 151 to 258 KB, about 9 minutes of computer time. With a moving camera: 130 to 270 KB a second, so 0.7 to 1.3 MB for 5 seconds.

The mock exam stays as it is: 50 questions, 30 minutes, 44 to pass, no drive and no feedback in between.

## One set of building blocks for every place
Asked by the founder on 25 December: more cities later, and places that fit the lesson, so you remember the scene. Nothing of this is built yet.

- **A situation** is a small file: which road shape, who is where, who goes first, which place, which city. See `look/studio/right_turn.json`. The road, the paint, the shark teeth and the sign are worked out from it, so they cannot differ per mood or city.
- **A place** is a set of blocks round that road: city centre (trams, cycle paths, priority), suburb (30 zone, parked cars, children), motorway (joining, changing lanes), country road.
- **A city** is a choice of fronts, brick colours, towers and skyline. A new city means a new list of buildings, not new roads, cars or people.
- **A mood** is a sky, a wetness and a colour setting. All three moods here come from one scene.

**The two signature scenes** come first after the mood is picked, because they confused the founder most: a street that bikes and cars share, and then trams. Both need their rules read at the official source before they are drawn.

## Is the traffic right?
The road, the paint and the positions come from look A, which was checked before: right-hand traffic, the red cycle path goes on over the side street with white blocks, shark teeth point at the traffic that comes out of the side street, their give-way sign faces them (we see its back), the car indicates right, the cyclist goes straight on and goes first. The tram has its own grass track on the other side of the road and does not cross anybody. She stands 1.1 m further back than in look A, so she does not hide the shark teeth. Three critics looked for traffic mistakes and found none. That is not a check by a driving instructor.

**In the test drive** a test follows everybody through every moment, right and wrong: your car comes no closer than 0.5 metre to anybody, the one with priority goes first, your car stays on its own half, and the tram junction has no signs or priority markings. The cycle lanes there have a broken line and a bicycle symbol, and stop before the junction.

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
No picture, shape or map from outside is in the app; two open sources gave us measures. The car, the bike, the cyclist, the tram, the buildings, the trees, the skies and every surface are made by our own code in `look/studio/`. The car copies no make, the bridge and towers are no real building, and the number plate says KLAAR.

| What | Licence | Goes into the app? |
|---|---|---|
| 3DBAG, only for measures: how high, wide and deep houses are | [CC BY 4.0](https://docs.3dbag.nl/en/copyright/), read at the source | The measures, not the data. Credit line: **[© 3DBAG by tudelft3d and 3DGI](https://docs.3dbag.nl/en/copyright/)** |
| BGT (Basisregistratie Grootschalige Topografie), through PDOK, only for measures: roads, pavements, bays | [CC0 1.0](https://api.pdok.nl/lv/bgt/ogc/v1/), as its own page states; asks for no credit | The measures, not the data |
| Overpass, the letters | SIL Open Font License 1.1 (`look/fonts/OFL-Overpass.txt`) | Yes, already in look A |
| Mitsuba 3.10.0, draws the light | BSD 3-clause | No, a tool |
| Intel Open Image Denoise, cleans the picture, through pyoidn 2.5.1.0 | Apache 2.0, pyoidn MIT | No, a tool |
| NumPy 2.5.5, SciPy 1.18.1, scikit-image 0.26.0, Shapely 2.2.0 | BSD 3-clause (NumPy also has parts under 0BSD, MIT, Zlib and CC0) | No, tools |
| mapbox_earcut 2.1.0 | ISC | No, a tool |
| Pillow 13.0.0, fast-simplification 0.2.0 | MIT-CMU, MIT | No, tools |
| three.js 0.188.0, esbuild 0.28.2 | MIT | Only for the first live 3D comparison, not in this repo |

The test drive uses no library: `draw.js` and `drive.js` are our own code.

Blender was not used. The number plate letters come from the font inside Pillow.

## Make the pictures again
```
pip install mitsuba==3.10.0 pyoidn==2.5.1.0 numpy scipy scikit-image shapely mapbox_earcut pillow
python3 look/studio/street.py evening 780 48     # or night, morning: one picture, a few minutes the first time
```
The test drive: `python3 look/studio/bake.py shared evening night morning` writes `look/a2/drive/data/`, `python3 look/studio/still.py evening 1 780 48` renders one of its three moments.

The result is in `$KLAAR_CACHE` (default `/tmp/klaar-look`). `live.py` and `live.mjs` are the live 3D side, `clip.py` the movement.

## Not tested
The three places: on a real phone, how smooth they run there, the sizes of road markings against the official text, and whether the 12 metres at a bus stop count across the road. People stand still in the viewer, and the kerbs at the roundabout do not drop where people cross.

This version on a real phone or in Safari (the founder's iPhone ran version 2 smoothly), an older phone, how warm a phone gets, a screen reader used by a person, and vibration. `tests/drive.py` plays the drive in Chrome: thumb, tap, keyboard, still pictures, four screen sizes, all four moods and without internet. The buttons of the first page (`/look/a2/`) do nothing: it shows a look. The traffic was not checked by a driving instructor.
