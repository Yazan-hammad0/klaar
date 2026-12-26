# The look of the app: one street

Started 25 December 2026, on branch `look/app`. It takes the look of the test drive ([LOOK-A2.md](LOOK-A2.md)) into the whole app. This is the first stage: Today, Learn, one guided lesson, a question in words, and the result. The other screens get the same letters, colours, panels and buttons; their own design is the next stage.

## The idea
**You are always in the same street.** One live street lies behind the whole app. A screen is a place to stand in it, not a page with cards. Your yellow car is where you are. The traffic light is how ready you are. The word klaar is kept for one moment: the light turns green.

Four things nobody else has, so a covered logo does not matter:
1. The street itself, with your own yellow car (plate KLAAR, L on the roof).
2. A Dutch traffic light on a black and white pole that answers one question: am I ready?
3. Lessons as places along one road, on the blue sign that stands where a Dutch town begins.
4. A rule is taught where it happens, and you see what your answer does to the other person.

## Colours: each one means one thing
| Colour | Value | It means |
|---|---|---|
| Ink | `#0E141B` | Klaar is telling you something. Every text panel |
| Raised ink | `#212B36` | A second choice, or a row in a list |
| Cream | `#FFF8EA` | You can press this: answers and the one main button. Also the text on ink |
| Soft cream | `#BDBCB4` | Smaller text on ink |
| Amber | `#FFC845` | Here, chosen, or in focus |
| Place blue | `#1B4C9B` | A lesson: a place on the road |
| Green, red | `#4CC38A`, `#FF7A59` | Right and wrong. The lamps: `#2FE07F`, `#FFB020`, `#FF4A35` |

There is no light and dark version any more. The mood does that: evening, night, morning or misty, picked in the setup or on Today. The panels are the same in all four.

## Letters
Overpass, made for road signs, for everything (one file, 39 KB, it replaces two fonts of 53 KB together). Reading text 17 px with a line height of 1.5, headings 600, buttons 600, nothing smaller than 14 px, nothing in capitals, no italics. All sizes follow the phone's text size.

## Panels and buttons
- Flat plates with a corner of 3 px, no shadow and no outline: signs, not cards.
- **Text never lies on the picture itself.** It is always on ink that covers the street for at least 94%. More than three lines: solid ink.
- One cream main button per screen, at the bottom, 56 px or taller, where the thumb is. Everything else is raised ink or an underlined word.
- Answers are cream boards that come up at the bottom. The right one turns green with a check, a wrong one red with a cross, and both also say so in words.
- What came of it (right or wrong) is a panel with a thick green or red edge, one plain line, the rule, and the link to the official text.
- Ten small lamps count a set of questions: green, red, or still off.

## The present screens in the new look
| Screen | First stage | Next stage |
|---|---|---|
| Today | Your street. The car waits at the light. One panel: what to do now, one button. Exam date, daily goal, the route to a licence and news lie below, on ink | |
| Today, exchange steps | The same steps on solid ink over the street | Its own scene |
| Learn | One road seen from above. You scroll, you drive. Each lesson is a blue place sign: done has a check, here has your car, next is next. The road ends at the exam | Landmarks per lesson |
| Lesson: Priority | A guided drive with all six rules of the lesson in three beats: watch, try, test | The other lessons |
| Other lessons | The same steps and drawings on a panel | Guided drives |
| Question in words | The question on a plate at the top, the street behind it, answers at the thumb | |
| Question with a drawing | The present drawing inside the same panel | The situation in the street |
| Result | The light. Green: the topic is klaar and you drive off. Otherwise what to do again | |
| Practice, Exams, Profile, words, licence plan | A strip of your street on top, then solid ink with rows | Their own design |
| Mock exam | Solid ink, no street, no drive, nothing that tells you if you are right. The rules do not change | Driver's view pictures |
| Setup, install page | Solid ink, cream choices, and the mood as last step | Setup in the street |

## The guided lesson: watch, try, test
The founder, 25 December 2026: people come to learn, not to guess. **Show first, then test.** This is the pattern for every lesson. Priority is the first one built with it.

| Beat | What happens | What it saves |
|---|---|---|
| **1. Watch** | You hold to drive (or tap once) and nothing is asked. The world stops at the moment that matters, the picture points at what to look at, and one panel gives the rule and the why, word for word from the lesson step with its source. Then you drive on and see it done right. "See a mistake" shows somebody braking for you: nobody is ever hit. "Watch again" is always there. About 20 seconds a rule | Nothing |
| **2. Try** | The same rule in another situation: from another side, or with another road user, so the first picture does not give the answer away. Three answers. "Show the rule" is one tap away. After an answer you see it happen. Wrong: one line about what happened, one about why, and "Try again" or "Watch the rule again". It says "Just trying. This does not count" (the word practice belongs to the tab) | A tried rule in `S.t.drive.tried`. Never a scored answer |
| **3. Test** | Only after all rules of the lesson: ten questions the app already has, mixed, no hints, every rule at least once. The plate stays on top and the tabs are gone, so it is clearly the last part of the lesson. The ten lamps fill up. 8 right turns the light green. After a mistake "Watch this rule" plays exactly that rule and brings you back | Ordinary answers |

Rules for a lesson built this way:
- The plate on top always says where you are: Watch, Try or Test, and which rule of how many.
- Three rules, a place to stop, three rules. Your place is kept, also when you close the app.
- "I know this, take the test" is on the first screen. It marks the lesson as skipped, as the old "I know this" did.
- A TRY question is new text, so it is written only from the source page of its rule, and has `review: true` until a person who knows the rules has read it.
- The test never asks a rule the lesson has not shown. `NEEDS` in `js/guide.js` says which rules each question needs; `tests/bank.py` checks that all of them are in the lesson, and that every drive belongs to a lesson step.
- Everybody's place follows from one clock. `tests/guide.py` walks through every run and checks that nobody comes closer than 70 cm to anybody.
- With reduced motion, or without WebGL, the same three beats are still pictures: the moment, and what came of it.

### The six rules of Priority
| Rule | Watch | Try |
|---|---|---|
| Right goes first | A car from your right | A van from your left: now you go first |
| Cyclists count too | A cyclist from your right | A cyclist from your right and a car from your left |
| Trams go first | A tram from your left | A tram from your left and a car from your right |
| Signs beat the rule | You pass, a car waits behind shark teeth | You stand behind the shark teeth |
| Turning: straight on goes first | You turn right, a cyclist beside you rides on | You turn left, a van comes towards you |
| Turning left | You turn left, an oncoming car turns right first | You turn right, an oncoming car wants to turn left |

"What's different here" in the exchange plan uses the same lesson steps, but still as cards.

## Movement and battery
- One canvas and one copy of the street for the whole app. Only the chosen mood is loaded.
- A picture is drawn only when something changes: you scroll in Learn, you drive, the light changes. Standing still costs nothing. Behind solid ink nothing is drawn.
- The app is there before the street: first the text, then a small picture of the street, then the live one.
- Reduced motion: no driving and no moving camera. Every moment is a still, Learn is a flat road, and one button goes to the next picture.
- No WebGL: the same screens with pictures made in advance (`street/stills/`).

## Files
| File | What it does |
|---|---|
| `js/street.js` | The one street behind the app: loading, moods, camera places, the traffic light, stills |
| `js/scene.js` | The questions in the street: from the flat map to a still in a fitting place |
| `js/road.js` | What each screen shows in the street, and Learn as a road |
| `js/guide.js` | The guided lesson: who is where at every moment, and its screen |
| `css/street.css` | Today, Learn, the lesson, questions and results. `css/app.css` has everything else |
| `look/a2/drive/draw.js`, `look/a2/drive/data/` | The drawing code and the street of the test drive. The app uses these very files, so a better street there is a better street here |

## Size (25 December 2026, compressed as sent)
| What | Size |
|---|---|
| The app: every script, style, letter and icon it keeps | 0.44 MB |
| The street: buildings, cars, bicycle, tram, surfaces, and one mood | 1.27 MB |
| Two still pictures for the start | 0.10 to 0.18 MB |
| **First download, all of it** | **about 1.8 MB** |
| Each other mood, only when you choose it | about 0.15 MB |
| Everything there is: all moods and all still pictures | 6.6 MB, which no phone needs |

The app itself opens first; the street follows. Without WebGL the 1.27 MB is not downloaded, only the pictures you come to.

## Questions in the street
`js/scene.js` reads the `map` a question already has and sets the same people, directions, signs, lines and light in a place that has them. Nothing is written per question. Your arrow is amber, the others are cream. The picture shows the situation, never the answer.

- **One still per question**, drawn when the question opens, kept in memory for the last 16. No picture files, nothing keeps drawing. Practice and the mock exam use the same still.
- **The camera** sits behind your car and rises until everybody is in the picture and nobody hides behind somebody else.
- **The flat map stays** without WebGL, when a place does not load, and for what does not fit.
- **In the dark** a question picture is exposed longer than the street, and the others get light colours, so that everybody can be seen.
- `tests/scene.py` compares every picture with its map: who, from where, to where, signs, lines and lights, room between everybody, and whether everybody can be seen.

21 of 40 maps of the Priority topics are in the street. What a place adds: the sign that belongs to a line the map does draw (zebra sign, bus stop sign, roundabout sign, give-way sign beside the shark teeth), the cycle path around the roundabout, tram rails without a tram (x-d-17ziao7, x-d-daoxca, x-d-d9ge3j where the map has none), and parked cars.

These 19 stay flat, because the place, a sign or a marking is not there yet:

| Question | What is missing |
|---|---|
| d15 | Tram rails on a junction without markings: ours has painted cycle lanes |
| d16 | A petrol station |
| d17 | An unpaved road |
| d23, x-d-bxcsyi | A motorway |
| d25 | A home zone (woonerf) |
| d26 | Somebody with a white cane |
| d27 | A junction with flashing amber lights |
| x-d-1qgcjm5 | A junction without markings that is wide enough for a bus |
| x-d-166xi10 | A road outside the built-up area |
| x-d-1e00a4d | A road with two lanes your way |
| x-d-b8cz2c | A roundabout without signs and shark teeth |
| x-d-8wa5t9 | A roundabout outside the built-up area |
| x-d-1weu7br | A light for pedestrians |
| x-d-18jpjfr | A tram stop without a platform |
| x-d-1te92mi | A zebra crossing over tram rails |
| x-d-x6yg6y | A side street behind a raised kerb |
| x-d-tq8eb | Shark teeth without a sign |
| x-d-1kqmofo | A moped |
