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
| Lesson: Priority | Three rides about its six rules: watch, try, test | The other lessons |
| Other lessons | The same steps and drawings on a panel | Guided drives |
| Question in words | The question on a plate at the top, the street behind it, answers at the thumb | |
| Question with a drawing | The present drawing inside the same panel | The situation in the street |
| Result | The light. Green: the topic is klaar and you drive off. Otherwise what to do again | |
| Practice, Exams, Profile, words, licence plan | A strip of your street on top, then solid ink with rows | Their own design |
| Mock exam | Solid ink, no street, no drive, nothing that tells you if you are right. The rules do not change | Driver's view pictures |
| Setup, install page | Solid ink, cream choices, and the mood as last step | Setup in the street |

## The guided lesson: three rides
The founder, 25 December 2026: people come to learn, not to guess. **Show first, then test.** After playing it, 26 December: useful, but too easy. A rule was asked straight after it was shown, so nobody had to remember anything, and the drive stopped all the time. So **one lesson is three whole rides**. This is the pattern for every lesson. Priority is the first one built with it.

| Ride | What happens | What it saves |
|---|---|---|
| **1. Watch** | One ride past all rules. The car stops at each moment, for as long as you like. The picture points at what matters; one panel gives the rule and the why, word for word from the lesson step, with its source. "Drive on" shows it done right, "See a mistake" shows somebody braking for you (nobody is ever hit), "Back one rule" goes back. A rest after three rules | Your place |
| **2. Try** | One whole ride with no teaching in between. The situations come in another order every time, from other sides, often with two or three others at once, and some of them have to wait for you. In some streets nothing is asked. At a stop you tap everybody you let go first, or nobody. "Hint" names the rules to think of, not who goes first. A wrong choice shows what it does, says why in one line, and the ride goes on. What you missed comes back three streets later in the same ride, at most twice | Your place, and what was right the first time. Never a scored answer |
| **3. Test** | The same kind of ride in situations you have not seen. No hints, and nothing says right or wrong until the end. Then the result: 8 of 10 turns the light green. Every missed moment can be watched again, with its why and source | The result, and the light |

Rules for a lesson built this way:
- **The test ride decides the light**, not question cards. The cards of the topic stay in Practice and no longer change this light. A light that was green by the cards before the rides came stays green.
- It says once at the start and once at the result that this is Klaar's own test: the CBR exam has no driving, and Exams has the real form.
- The question is always the same open one: "Who goes before you?" Never answers to pick from, because their words give the rule away. Whoever ticks everybody is not always right, and in Try there is a street where nobody goes first.
- People in the picture have a letter and a neutral name ("Red car"). A side ("from your right") is never in the visible text: seeing that is the task. A screen reader does get it.
- Try and Test ask every rule of the lesson, never in the same situation as an earlier ride. A situation comes from a question the app already has, or is written from the official page of its rule and has `review: true` until a person who knows the rules has read it (`tests/ride.py`, `tests/bank.py`).
- One ride goes through more than one place, and never through the same place twice in a row when that can be helped.
- The ride stops only for a decision (in Watch: for a rule). What was said about a wrong choice stays in the panel while you drive on, and is gone three seconds into the next street, so that it is never read as being about that street.
- The names must not give the answer away either: a tram or a cyclist sometimes waits for you. Whoever ticks every tram and cyclist, or everybody, must fail.
- The one line why is about everybody you could choose, also about who waits. A hint names every rule the street needs.
- Nobody comes from or drives into a street that is not there: the junctions with shark teeth have three streets (`tests/ride.py`).
- "Drive for me" or "Hold to drive" is a clear choice at the start. It is remembered and can be changed on the way.
- "I know this, take the test" is at the start. A lesson with a drive is never marked as skipped.
- Your place in a ride is kept at every street, also when you close the app.
- `NEEDS` in `js/guide.js` says which rules a question card needs, so that a mistake in Practice leads back to exactly that rule.
- Everybody's place follows from one clock. `tests/ride.py` drives every street of all three rides, for the right choice and every wrong one: nobody comes closer than 55 cm (two cars passing in a narrow street), nobody jumps, and who has priority goes first.

**Movement.** The screen of a ride is built once. The plate on top, the street and the bar with the main button stand still; only the panel between them changes, with a short fade in the same place. The main button is always at the same spot. The next street fades in over the last picture. The camera does not swing with the car: round a bend it already looks where you will stand, and after a turn it follows slowly (`tests/guide.py camera`). A press that began before the screen changed never counts as an answer. With reduced motion nothing moves: every stop is a still picture and streets where nothing is asked are left out. Without WebGL the same rides are flat maps with the same letters.

### The rules of Priority in the three rides
The situations are in `js/ride.js`, each with its source, its question (`from`) or `review`, and its why. Watch has 6 moments, Try 9 and 3 streets where nothing is asked, Test 10 and 2. Every rule is asked at least once in Try and in Test.

"What's different here" in the exchange plan uses the same lesson steps, but still as cards.

## Movement and battery
- **Nothing jumps.** The street, the bars and the main button stand still; only what changes fades in, in the same place. In a lesson you read, Next and Back change the words and the drawing and the page never goes back to the top (`toCard()` in `js/app.js`). The drawing is small enough that the rule is in sight without scrolling. `tests/learning.py` and `tests/guide.py` measure that the button does not move.
- One canvas and one copy of the street for the whole app. Only the chosen mood is loaded.
- A picture is drawn only when something changes: you scroll in Learn, you drive, the light changes. Standing still costs nothing. Behind solid ink nothing is drawn.
- The app is there before the street: first the text, then a small picture of the street, then the live one.
- Reduced motion: no driving and no moving camera. Every stop is a still and Learn is a flat road.
- No WebGL: the same screens with pictures made in advance (`street/stills/`), and the rides on flat maps.

## Files
| File | What it does |
|---|---|
| `js/street.js` | The one street behind the app: loading, moods, camera places, the traffic light, stills |
| `js/scene.js` | The questions in the street: from the flat map to a still in a fitting place |
| `js/road.js` | What each screen shows in the street, and Learn as a road |
| `js/ride.js` | The three rides: every situation, and who is where at every moment |
| `js/guide.js` | The guided lesson: its screen, the order of a ride, and the result |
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
