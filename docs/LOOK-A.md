# Look A: the road is the app

1. The app is one small Dutch town, built by us in 3D. Every screen is a camera standing somewhere in that town, and going to another screen is driving there.
2. Words live on things a street really has, and each has one job: the message board over the road asks, the chalk board on the pavement says what happened, paint on the asphalt gives numbers, signposts take you on, the gable explains.
3. You answer in the street: tap your car or the cyclist. The world stands still while you think, then it moves and you see what your choice did to the person next to you.
4. Learn is one road you drive up, from a quiet street to the motorway, in the real lesson order.
5. "Klaar" means ready: one traffic light measures you. Beside it are eight small lamps, one for each right answer the lesson needs. The same light is big on Today, small at the top of a question, and turns green on the result. Its green lens is our logo.

![All seven screens, light and dark](looks/look-a.jpg)

Open `look/index.html` from a local server (`python3 -m http.server 8765`, then `/look/`). It is separate from the app: it stores nothing, asks no other server for anything and installs no service worker.

## What is real
- Seven connected screens: Today, Learn, a lesson step, a question, the right answer, the wrong answer, the result. All by tapping, in light and dark.
- The town is drawn by our own code (`gl.js`, `kit.js`, `world.js`, `road.js`, `stage.js`), without a library or a picture file. The JavaScript and CSS are 55 KB compressed. The font is Overpass (open licence, in `look/fonts/`).
- An ordinary question with four answers in words, as an extra state behind Practice: you stand behind your own car, with the answers as four lines on one direction sign. Fog comes only after you answer. Its text and source also come from the app.
- The question, the lesson step, the lesson names, their order, the step counts and both source links come from the app's own files (`js/content.js`, `js/lessons.js`).
- The scene is worked out from the answer: the same positions draw the picture and feed the test that measures the room between road users.

## What is made up
- One learner: 23 days to go, on the first lesson, with 7 of the 8 right answers it needs. Miss the cyclist and you get the red result, then do it again for the green one.
- Only this junction, this step and the fog light question can be opened. Exams and the other lessons say they are not in this preview.
- At the junction there are two answers, "Me" and "Her", because the question is who goes first. The app has four. A screen reader gets them as two named buttons.
- The short line on the lesson ("You turn, she goes straight on...") is a shorter version of the app's own text, which is one tap away with its source.

## Motion and touch
- The camera drives to the next place. The town slows down and stops while you think, then plays out your answer. When it is wrong the cyclist rings, brakes, stops well clear and throws both hands up. Nobody is ever hit.
- `haptic(kind)` is the one place for every buzz: `tap` 8 ms, `right` 14, pause, 22, `wrong` three of 45, `green` two of 50 and one of 70, `arrive` 6. An iPhone browser cannot buzz, so there it needs the phone app.
- With reduced motion on, every scene is a still at the moment that matters and the camera cuts instead of driving.
- Without WebGL the signs, text and buttons stay, on plain asphalt.

## Critique log
Asked each round, with the logo and name covered: which parts could belong to any app, and what looks broken or hard to read?

### Fresh round 3
By a third critic who had not seen it before, again without the logo. The last item is from the coordinator.

| What the critic said | What changed |
|---|---|
| Wrong: half a car, a small cyclist, a blank wall and empty asphalt | The camera stands low beside her. Her face, both hands and the whole tail of the car are in one picture |
| Result: a smile with angry brows, and a shadow like a beard in the dark | Raised brows and a crooked smile. Faces are lit evenly, day and night |
| Question: dull brown indicators | The right one lights up first and stays lit while the street holds still, and always with reduced motion |
| "In fog like this" in the dark is only darkness | Pale grey fog that glows ahead of the headlights and red around the fog light |
| "You are here" at the roundabout, but the car is past it | The sign and the car are before the roundabout. The car waits just short of the shark teeth |
| "Step 5 of 6", 7 dots and "8 out of 10" seem to disagree | The light says it in words: "7 right, 1 to go". The road says "8 of 10 right". The step count is gone from Today and Learn |
| The button's post cuts into "out of 10" | The post starts behind the button |
| Four rows in one box, and two red crosses | Each answer is its own plank on one post. One cross, on the chalk board. Your own answer is struck through and named for a screen reader |
| The car: lenses, tyres, floating | Flat orange lenses, round and wider tyres, dark ground under the car |
| Learn repeats "Priority:" | Left out on the sign, still there for a screen reader. Place names are whiter. The cyclist in the tab bar is the same woman |
| "klaar" on Today runs over the church tower | The tower stands further right, behind the light, so the name has open sky, on small phones and at double text size too |

Left as it is: at double text size you still scroll to reach the street. On a phone 375 by 667, the button after a worded question starts below the edge, one short scroll away. She is not in the fog question.

### Fresh round 2
By another critic who had not seen it before, and saw the screens without the logo.

| What the critic said | What changed |
|---|---|
| The fog question over a sunny tram junction is any quiz | You stand behind your own yellow car. Before the answer the weather is clear. After it, fog rolls in and the rear fog light goes on |
| "Wrong." and "Correct." are where the friend goes quiet | It opens with what happened: "She had to brake. For you." The mark carries the verdict: a cross on an octagon or a check on a circle, and both have a name for a screen reader |
| Her arm to the left can read as a turn signal | Hands on the bars until she has crossed. A thank you is one hand straight up. When you cut her off she stops and throws both hands up. The test checks this |
| The indicator is dark | It is on in the lesson, the question and both answers, bigger, and it never goes fully dark. The test checks this too |
| The result is a small payoff | The camera stands next to her. She looks back, smiles and puts a hand up. "Priority is done." says what is done, and "klaar" is there once |
| "Turn right" under a red light is a driving order | "Go on with Priority", with the lesson and step under it |
| "Is the light green?" is a puzzle | "See your result" |
| Learn shows little progress | A finished lesson has a check and its score, and stays in view below you. The next one shows your step. Place names are quieter. Houses and road are both seen from above |
| Clutter | Lamp posts moved away from the shop and out of the picture. "Me" and "Her" stand above their rings. The hint is "Tap the car or the bike." |
| At night the car turns brown and she sinks away | Light falls on both, from the side you look from |
| She is what people remember | She has a face with three moods, and is on Today, the lesson, the question, both answers and the result. After the wrong answer the camera cuts to the front, so you see it |

Left as it is: the learner in this preview is on lesson 1, so Learn opens with nothing behind the car. Do the question right to see the check. She is not in the fog question.

### Fresh round 1
By a critic who had not seen the work before.

| What the critic said | What changed |
|---|---|
| The banner in Learn covers a lesson sign | No banner in Learn: the road has the whole screen |
| Your car overlaps the waiting blue car, so it reads as a crash | The blue car is gone. Its stop line, the shark teeth, stays |
| A cloud is chopped off | Clouds are whole again, and drawn flat |
| Finished lessons lie ahead of you, and place names shout | Everything done is behind the car, and the test checks it. Place names are smaller and greyer |
| The lower half of the lesson is any course app | One short sentence. The full rule, the why and the source are behind "The whole rule". Signs in the street say who is 1 and who is 2. The wall behind the words is plain |
| Hard discs of light at night, the cyclist in the dark, an olive car | Light fades out softly. The car and the cyclist stand in it. The car is yellow |
| Today says too much | The light, the days and one instruction |
| A tick and a paragraph, bigger than the waving cyclist | The camera goes to her. A small chalk board has a mark, one word and one sentence. The reason is behind "Why?" |
| One white banner does every job | Each job has its own carrier. The banner is kept for the green light only |
| Three blue slabs with unclear arrows | Tap the car or the cyclist. Four worded answers share one sign |
| The result repeats the score and grumbles | The last lamp lights, the tram clears, the light turns green, she waves and you drive off |
| The cross and "10 of 10" are stock quiz parts | A small sign back to Today, and the light |

### Cold self-critiques
Four earlier rounds by the same agent that built it, so not by fresh eyes. Some of what they praised or added was removed in fresh round 1.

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
| Over a kerb, or over the middle of the road | never | never |
| The cyclist | rides on without braking | stops before the side street |

- Found and fixed: the turn clipped the kerb, and the cyclist stopped too close to the car.
- The shark teeth are for traffic coming out of the side street, which has to give way. Your car keeps right, indicates right and turns into the near half. The oncoming car stays in its own lane.
- The rule is the one the app already has: the English traffic booklet, page 26, and RVV 1990, article 18. No new rules were added.

## Measured
- Emulation on a server without a graphics card, so the frame rate says nothing about a phone: 18 to 29 frames a second at the junction and in Learn, 5 on Today, where software has to draw every pixel.
- Our own code per frame, which does carry over: about 1 ms, and 3 to 5.4 ms (at worst 10) with the processor slowed down four times. A frame at 60 a second has 16.7 ms.
- If a phone is slow, the picture first gets less sharp by itself. If it is still under about 22 frames a second, every next screen is a still picture, the same as with reduced motion. The test forces this and answers a question. When it switches on a real phone is not tested.
- Contrast, lowest measured: 6.0 for text on the red path, 6.3 for paint on asphalt, 6.5 for text on brick, 8.4 for white on blue, 9.2 for ink on yellow.

## Not tested
A real iPhone or Android phone, and Safari on any device. Before anyone builds on this look, a phone has to prove:
- a steady 50 to 60 frames a second at the junction, on an iPhone of about four years old and on a cheap Android phone;
- how much battery a 15-minute session costs, and whether the phone gets warm;
- that tapping a moving cyclist is easy with a thumb, and that VoiceOver reads the two answers in order.

## Weak spots
- Every new question needs its own staged scene. This one took hand work. The app has hundreds, so most would need a kit of junctions that builds them from the existing map specs.
- Today is the heaviest scene to draw.
- At double text size the signs cover most of the street, and the question has to be scrolled to see it.
- The cut to her face looks at the junction from the other side. Whether people keep their bearings has not been tried on anyone.
- The light counts one lesson. Whether it should count the lesson or the whole exam is still a choice.
- Tapping in the scene only works for questions about who or where. All others use the sign with four lines.
