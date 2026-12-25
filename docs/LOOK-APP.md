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

There is no light and dark version any more. The mood does that: evening, night or morning, picked in the last step of the setup or with the button on Today. The panels are the same in all three.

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
| Lesson: Priority | A guided drive with all six steps of the lesson, in their own order, and four decisions | The other lessons |
| Other lessons | The same steps and drawings on a panel | Guided drives |
| Question in words | The question on a plate at the top, the street behind it, answers at the thumb | |
| Question with a drawing | The present drawing inside the same panel | The situation in the street |
| Result | The light. Green: the topic is klaar and you drive off. Otherwise what to do again | |
| Practice, Exams, Profile, words, licence plan | A strip of your street on top, then solid ink with rows | Their own design |
| Mock exam | Solid ink, no street, no drive, nothing that tells you if you are right. The rules do not change | Driver's view pictures |
| Setup, install page | Solid ink, cream choices, and the mood as last step | Setup in the street |

## The guided lesson: Priority
The six steps of the lesson, word for word from `js/lessons.js`, in their own order. The questions, answers and explanations come from `js/content.js` by their id. Nothing is written new about a rule.

| Step | Where | Decision | Right | Wrong |
|---|---|---|---|---|
| 1 Right goes first | The junction with the tram rails: no signs, no lines, a 30 zone | A car from your right | It drives on, you wait | You roll forward, it has to brake |
| 2 Cyclists count too | Same place, a cyclist comes from the right | Shown, not asked | | |
| 3 Trams, even from the left | Same place | A tram from your left | The tram goes, then you | The tram has to brake hard |
| 4 Signs beat the rule | The avenue. A car waits at the shark teeth on your right | Shown, not asked | | |
| 5 Turning: straight on goes first | The same corner, a cyclist beside you | You turn right | She rides on, then you turn | She has to brake |
| 6 Turning left | The same corner, from the other side | An oncoming car turns right | It turns first, then you | It has to brake |

Nobody is ever touched. A test follows everybody at every moment. The four answers count as the first four questions of the set; the others follow in words and drawings.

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
| `js/road.js` | Learn as a road |
| `js/guide.js` | The guided lesson: who is where at every moment, and its screen |
| `css/street.css` | Today, Learn, the lesson, questions and results. `css/app.css` has everything else |
| `look/a2/drive/draw.js`, `look/a2/drive/data/` | The drawing code and the street of the test drive. The app uses these very files, so a better street there is a better street here |
