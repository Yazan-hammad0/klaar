# Look A: the road is the app

1. The app is one small Dutch town, built by us in 3D. Every screen is a camera standing somewhere in that town, and going to another screen is driving there.
2. Nothing floats. Words live on things a street really has: a cloth banner between the houses, white paint on asphalt, blue signposts, enamel street names, a brick gable.
3. You answer by telling your car what to do. The world stands still while you think, then it moves and you see what your choice did to the person next to you.
4. Learn is one road you drive up, from a quiet street to the motorway, in the real lesson order.
5. "Klaar" means ready: the traffic light you wait at on Today is the light that turns green on the result, and its green lens is our logo.

![All seven screens, light and dark](looks/look-a.jpg)

Open `look/index.html` from a local server (`python3 -m http.server 8765`, then `/look/`). It is separate from the app: it stores nothing, asks no other server for anything and installs no service worker.

## What is real
- Seven connected screens: Today, Learn, a lesson step, a question, the right answer, the wrong answer, the result. All by tapping, in light and dark.
- The town is drawn by our own code (`gl.js`, `kit.js`, `world.js`, `road.js`, `stage.js`), without a library or a picture file. The JavaScript and CSS are 53 KB compressed. The font is Overpass (open licence, in `look/fonts/`).
- The question, the lesson step, the lesson names, their order, the step counts and both source links come from the app's own files (`js/content.js`, `js/lessons.js`).
- The scene is worked out from the answer: the same positions draw the picture and feed the test that measures the room between road users.

## What is made up
- One learner: 23 days to go, 4 of 10 done today, the scores in Learn, and 7 of 10 before this question. Miss the question first and you get the red result, then do it again for the green one.
- Only this one question and this one step can be opened. Practice goes straight to the question. Exams and the other lessons say they are not in this preview.
- The answer choices are written as actions for your car. The app has the same question with other wording, and one of its choices (you indicated early) is left out.

## Motion and touch
- The camera drives to the next place. The town slows down and stops while you think, then plays out your answer. When it is wrong the cyclist rings, brakes, stops well clear and waves her arm. Nobody is ever hit.
- `haptic(kind)` is the one place for every buzz: `tap` 8 ms, `right` 14, pause, 22, `wrong` three of 45, `green` two of 50 and one of 70, `arrive` 6. An iPhone browser cannot buzz, so there it needs the phone app.
- With reduced motion on, every scene is a still at the moment that matters and the camera cuts instead of driving.
- Without WebGL the signs, text and buttons stay, on plain asphalt.

## Critique log
Asked each round, with the logo and name covered: which parts could belong to any app, and what looks broken or hard to read? These were cold looks by the same agent that built it, not by a fresh pair of eyes. That is a weak spot of this log.

| Round | What the critic said | What changed |
|---|---|---|
| 1 | The banner is a parchment scroll from a mobile game. The three answers are a plain quiz list. Lamp light turns the cycle path into a red spotlight, right under the cyclist. The cat sits in a dark room at night. In the right answer your own car is cut off | White cloth with metal rings and creases. Each answer shows what the car does. Lamp light is less coloured. The cat has a light on. Camera moved |
| 2 | The creases run through the question text. The grass looks like army camouflage. The right answer ends with a frozen car on top of the shark teeth: that is not "traffic flows" | Smaller creases. Mown grass with tufts. After the right answer the town keeps moving: you drive off, then the waiting car goes too |
| 3 | A button saying "Drive on" next to a red light. The road to the exam ends at a grey box, a dull finish for the longest screen | The button says "Practise while you wait". The exam centre has a traffic light painted on its roof, with cars and trees around it |
| 4, on the recording | The flashing indicator is amber on a yellow car, so nobody sees it. "Tring!" touches the edge of the screen. The cyclist and the car overlap on screen, so it can look like a hit | Label moved in. She brakes earlier and stops with 1.9 m to spare, so you can see the gap. The indicators are dark when off and bright orange when on |

## Traffic log
Checked frame by frame at 10 frames a second, and by numbers in `tests/look.py` (every 0.04 s).

| Check | Right answer | Wrong answer |
|---|---|---|
| Least room between your car and the cyclist | 3.35 m | 1.89 m |
| Least room between your car and the waiting car | 1.08 m | 1.08 m |
| Over a kerb, or over the middle of the road | never | never |
| The cyclist | rides on without braking | stops before the side street |

- Found and fixed: the turn clipped the kerb, the cyclist stopped too close to the car, and the waiting car stood still over the shark teeth.
- Shark teeth point at the car in the side street, which has to give way. Your car keeps right, indicates right and turns into the near half. The oncoming car stays in its own lane.
- The rule is the one the app already has: the English traffic booklet, page 26, and RVV 1990, article 18. No new rules were added.

## Measured
- Emulation on a server without a graphics card, so the frame rate says nothing about a phone: 18 to 29 frames a second at the junction and in Learn, 5 on Today, where software has to draw every pixel.
- Our own code per frame, which does carry over: about 1 ms, and 3 to 5.4 ms (at worst 10) with the processor slowed down four times. A frame at 60 a second has 16.7 ms.
- If a phone is slow, the picture gets less sharp by itself, down to normal resolution.
- Contrast, lowest measured: 6.0 for text on the red path, 6.3 for paint on asphalt, 6.5 for text on brick, 8.4 for white on blue, 9.2 for ink on yellow.

## Not tested
A real iPhone or Android phone: frame rate, battery, heat, the buzz, VoiceOver. Safari has not been tried at all.

## Weak spots
- Every new question needs its own staged scene. This one took hand work. The app has hundreds, so most would need a kit of junctions that builds them from the existing map specs.
- Today is the heaviest scene to draw.
- At double text size the signs cover most of the street.
- At the junction by night your own car is darker than on the other screens.
