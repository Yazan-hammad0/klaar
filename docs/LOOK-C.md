# Look C: Tegelwijsheid

1. The app is a wall of old Delft-blue tiles, painted by hand, that knows everything about 2026 traffic: a Golden Age burgher in ruff and wide hat on a city bike, hatchbacks, and tram 23 to your exam.
2. A lesson starts as raw clay with its picture pressed in, becomes a dotted underdrawing, then pale paint, and gets its full colour after 8 of 10 right.
3. A question is one big picture across twenty tiles, and you answer by tapping someone in it. Wrong: he brakes, loses his feather and shakes his fist, and the tile under them breaks. Right: he takes his hat off to you, and the kiln light passes.
4. Every corner carries a quarter of a bicycle wheel, so wherever four tiles meet, a whole wheel appears. That is how real tile walls work, with our own ornament.
5. One traffic light over eight tiles stands on the wall from the first day, as dots. When all 27 lessons are done its pieces go in and it turns green.

![All screens, light and dark](looks/look-c.jpg)

## What is here
`look/` is a clickable sample: open `look/index.html` from any server (`python3 -m http.server`). It reads the real questions and the real lesson step `turnStraight` from `js/content.js` and `js/lessons.js`, and changes nothing in the app. No build step, no library, no outside request, nothing saved.

| Screen | What it does |
|---|---|
| Today | The saying is the thing to do. The tram's number is the days left. Today's goal is one line at the top |
| Your wall | 27 small tiles in the app's order and the light. Tap one: it gets a red frame, and its name and state are said in words below, with the button to open it. A lesson that is read but not done is half painted, half dotted. The dotted one says Next |
| Lesson step | The scene plays, with First and Then you on the figures. One short line. The whole sourced rule and the why are one tap away |
| Question | Tap the car or the rider. Both are real buttons with names |
| Right, wrong | The scene plays out. Right: the man takes his hat off. Wrong: the heron judges, in his ruff |
| Written answers | An ordinary question, shown as question 9 of the run: four bare tiles. The right one gets painted, a wrong one breaks, each with a mark and a word. Open `look/index.html#words` |
| Result, finished wall | The new tile is nine times the size of the others and is pressed into the wall. One tile short, it slumps in its gap and the heron looks at it. On the finished wall, marked Preview, he rides past the green light, and the button starts a mock exam (not in this sample) |

## Patterns to reuse
- **One measure:** `--t`, a quarter of the wall's width. Square corners, 2 px grout, no shadows that lift.
- **Brush:** `paint.js` draws every picture on canvas when a screen opens. Figures that matter get a light rim, as painters leave one. They are painted once and kept, and made ready while you look at Today.
- **Night:** dark navy for text, blue for scenes, terracotta for clay, cream for what you can press, one lamp from the left that catches in the glaze.
- **Motion:** one clock (`LOOK.clock`), so a recording is the same every time. Nothing bounces. With reduced motion every scene is a still.
- **Vibration:** `haptic(kind)` with `tap`, `set`, `right`, `wrong`, `ready`. A native shell can replace it with `window.KLAAR_HAPTIC`. iPhone browsers ignore web vibration.
- **Type:** Grenze Gotisch for slogans and the score only. Everything you must read or press is Atkinson Hyperlegible Next. Familjen Grotesk for the name. All open licence, files in `look/fonts/`.

## What is sample data
23 days, 7 of 9 earlier answers, three finished lessons. Only Priority opens. After a second try the first answer still counts.

## Critique log
The question each time: "Which parts could belong to any app? Be specific and harsh. Also say what looks broken or hard to read."

**Cold self-critiques 1 to 3 (by the builder, not a fresh agent).** 1: generic lesson text, arrows and card grid; painted figures and a "why" tile came in. 2: the same cyclist on every button, empty clay, weak crack at night; pictures pressed into the clay. 3: a quiz-like answer panel and a red light after a right answer; both changed.

**Fresh round 1 (a new agent, run by the coordinator, saw the screens without the logo).** What it said, and what changed:
- *The lower half of the lesson is any e-learning template.* The figures now carry First and Then you, one short line is left, the full text is behind a tap.
- *The answers are a 2x2 quiz grid.* You tap the car or the rider. Written answers got their own form, one long tile each.
- *The action is squeezed at the bottom and vanishes at night.* The camera is closer, car, rider and side street fill the picture, both have a light rim, and he wears his red cape from behind too.
- *Cycle paths run into a door and a wall, mountains behind the houses.* Road and paths now cross the bridge and go on out of the picture. The squiggle and the church are gone.
- *The crack looks like a rendering fault.* One tile breaks into four shards with clay behind them, never over a label (tested).
- *Night is one flat blue, the clay muddy.* See Night above.
- *Your wall is a card grid.* It is now the same dense wall as the finished one, and names drop the repeated "Priority:".
- *Blackletter is hard to read, two lines are riddles.* Slogans only; the lines are rewritten.
- *Today says too much.* One saying, one button, the tram. The rider is there once.
- *Finished wall: 28 or 27, peeking or go, a tiny light.* 27 tiles and one light over eight, marked Preview.
- *He is a stamp, not a character.* He tips his hat, or loses his feather and shakes his fist. Never hurt.

**Fresh round 2 (another new agent, same way).** What it said, and what changed:
- *Written answers: four identical rows and an empty sky.* Four tiles that get painted or break, always with a check or a cross and a word. The light and the houses fill the picture.
- *The tile breaks where nothing happened.* It breaks where car and cyclist meet, drawn under them. Brake mark and "Tring!" stay clear.
- *The walker is cut off, faces us and stands still.* Drawn again from behind, in full stride, in line with the pavement and off the red path. "First" sits above his hat.
- *After the turn the car covers the centre line and touches the pavement.* The side street is wider and the car sits lower in its lane. The line shows, the wheels are clear of the kerb.
- *The right answer and the button are the same blue bar, Stop has scrolled away, the button leaves the quiz.* The right answer is a painted tile, the button says Next question, and the top line stays in view.
- *The result is stacked strips.* One big tile being set. The demo link is gone.
- *The finished wall ends weakly.* One button, and he rides past the light with his hat raised.
- *Unlabelled tiles.* A tapped tile wore its name (removed again in round 3), every tile has a name for VoiceOver, and the dotted one says Next.
- *Ducks are filler.* They are only under the question now, where they cross when you are right and scatter when you are wrong, behind him at the end, and in the canal on Today.
- *The same hat-tip everywhere.* Now a hat off for a driver who waited, a sign he points at when the signs count, and a heron for mistakes. On the bike his hands stay on the bars until he is past the car (tested).

**Left after round 2:** untapped tiles on the wall still show no name, because 27 small labels would spoil it. On a 375x667 screen the mock exam button is below the fold. After an answer in words the picture scrolls partly away on every phone.

**Fresh round 3 (another new agent, the last one).** What it said, and what changed:
- *After a written answer the lit lamp is cropped away.* The picture shrinks to what is left and always keeps the whole light and the heron in view (tested on the smallest phone).
- *The name tag covers other tiles.* The tag is gone. The red frame and the panel below do the work.
- *The wrong answer is crowded.* One crack in one tile between car and cyclist, no loose outlines, and "Tring!" stands clear of the heron.
- *The near wheels touch the pavement.* The side street is a little wider. The car stays in its lane with the centre line in view (tested).
- *"The cyclist" covers the path.* The label is to his right, over the pavement.
- *Four large, empty answer boxes.* About a third shorter, with larger text and more picture. The answers are still word for word from the question bank.
- *The car stops against his hand.* There is now a strip of street between them, see the traffic check.
- *The orange flash covers the scene.* Only the tile he crossed glows, at half strength, and nothing glows with reduced motion (tested).
- *Smaller things.* An unfinished lesson is half painted and half dotted. The controller, the tandem and the snail are drawn again. The picture in the lesson fills the empty row. With 8 of 10 the rider takes his hat off. The heron gets one dry line on a wrong answer.

**Left after round 3:** at 375x667 the reason after a written answer runs below the fold, and Next question stays in view. At 375x667 the result still has an empty row under its button. The small dotted controller is still the weakest drawing, because so few dots fit in 78 px. Untapped tiles show no name.

**Still ordinary:** two tabs at the bottom, a line with "Question 10 of 10" and Stop, a full-width button on most screens.

## Traffic check, frame by frame
Rule: RVV 1990 article 18, English booklet page 26, the source the app already gives. Done again after round 3 moved the side street, the cyclist and the car: 35 frames looked at, and `tests/look.py` checks every 0.02 s of every scene.
- **Right:** car in the right-hand lane, right indicators front and rear, stops short of the cycle path, moves only when the cyclist is past, turns into the near lane of the side street and stays between kerb and centre line.
- **Wrong:** car turns across the path, the cyclist stops short behind it with a skid mark. No contact in any step. Smallest gap 1.77 m, for a moment while the car swings past, and 3.9 m once both stand still. Look A keeps 1.9 m. The drawings never touch, and 30 px of street stays between them. Both are in `tests/look.py`.
- **Lesson:** cyclist and walker both go before the car.
- **Drawn simpler than life:** the walker, and in the question the cyclist, stop past the junction, there is no other traffic, and there are no shark teeth or signs.
- **Written question:** only the amber lamp is on, as the question says.

## Measured
- **Frame rate:** headless Chromium at 390x844@2x on a shared machine, an emulation and not a phone. Normal: 60 fps in every movement. With the processor slowed 4 times: 58 to 60 fps, 95% of frames within 17 ms, the odd frame up to 50 ms. Opening the question then blocks for about 120 ms and the finished wall for about 260 ms, if the figures of the question were made ready first; opened cold, before that, it took about 2 seconds in an earlier run.
- **Contrast:** text colours on their tiles, worked out from the colour values: lowest 5.7 to 1. The pictures pressed in clay are fainter; their names and states are in words.
- **Sizes:** 375x667, 390x844, 430x932 and text at 200%: no sideways scroll, no tap target under 44 px. At 200% the drawing beside the reason goes away, and the labels in the picture do not grow with the text.

## Not tested
A real phone, Safari, VoiceOver, real vibration, the safe areas of a real iPhone.
