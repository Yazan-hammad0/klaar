# Look C: Tegelwijsheid

1. The app is a wall of old Delft-blue tiles, painted by hand, that knows everything about 2026 traffic: Golden Age burghers in ruffs and wide hats on city bikes, waiting behind hatchbacks, riding tram 23 to your exam.
2. Wisdom has to be fired: a lesson starts as raw clay, becomes a dotted underdrawing, then paint, and only turns into glossy cobalt in the kiln, after 8 of 10 right.
3. A question is one big picture across twenty tiles. Answer wrong and the cyclist has to brake while a hairline crack runs across the wall. Answer right and the kiln light passes tile by tile, the blue comes up, and the tile says its piece: "If you turn, wait your turn."
4. Every corner carries a quarter of a bicycle wheel, so wherever four tiles meet, a whole wheel appears. That is how real tile walls work, with our own ornament.
5. The wall has 28 places, 27 lessons and one more. On the day you are ready the last tile goes in, and the light in it turns green.


![All screens, light and dark](looks/look-c.jpg)

## What is here
`look/` is a clickable sample: open `look/index.html` from any server (`python3 -m http.server`). It reads the real question `d21` and the real lesson step `turnStraight` from `js/content.js` and `js/lessons.js`, and changes nothing in the app. No build step, no library, no outside request, nothing saved.

| Screen | What it does |
|---|---|
| Today | One big tile: the saying is the thing to do. The tram's number is the days left, the row of ten small tiles is today's goal (a cracked one is a miss) |
| Your wall | All 27 lessons in the app's order: pressed clay (not started), dotted underdrawing (next), paint without shine (read), glazed (done). Always said in words too |
| Lesson step | The scene plays: cyclist and walker first, then the car. The heron says why |
| Question | Five rows of tiles make one street. The picture shows the situation and waits |
| Right | The cyclist passes, the car turns, the kiln burns off the dull layer tile by tile, one pass of light |
| Wrong | The car cuts across, the cyclist brakes in time, "Tring!", a hairline crack. No contact |
| Result, finished wall | The tile drops into its place. In the finished wall the last tile goes in and its light turns green |

## Patterns to reuse
- **One measure:** `--t`, a quarter of the wall's width. Square corners, 2 px grout, no shadows that lift.
- **Brush:** `paint.js` draws every picture on canvas when a screen opens: tapering lines, streaky washes, a day and a night set of pigments. Night is lit again (slip lines, lamplight in windows), not inverted.
- **Motion:** one clock (`LOOK.clock`), so a recording is the same every time. Things slide, drop and stop. Nothing bounces. With reduced motion every scene is a still.
- **Vibration:** `haptic(kind)` with `tap`, `set`, `right`, `wrong`, `ready`. A native shell can replace it with `window.KLAAR_HAPTIC`. iPhone browsers ignore web vibration.
- **Type:** Grenze Gotisch for tile lettering, with A, D, H, I and J from its plain sister Grenze because the blackletter ones were hard to read. Atkinson Hyperlegible Next for reading, Familjen Grotesk for the name. All open licence, files in `look/fonts/`.

## What is sample data
23 days, 7 of 9 earlier answers, three finished lessons. Only Priority opens. The finished wall is a peek, not your progress. After a second try the first answer still counts.

## Critique log
No agent tool was available, so **these rounds were not done by a fresh agent**. I looked again at pictures without logo and name and asked: "Which parts could belong to any app? Be specific and harsh. Also say what looks broken or hard to read." An outside critic will likely find more.

1. **Said:** the lesson text could be from any app; the arrow on the button is anyone's arrow; the wall of equal boxes is a card grid; the clay numbers look like placeholders; "You" hides the cyclist; blackletter I, A and D are guesswork. **Changed:** the heron tile says why; painted figures instead of arrows; the next lesson and the last tile run full width; the label sits above the car; plain capitals.
2. **Said:** the same little cyclist is stamped on every button; its hat was cut off; blank tiles under the last button look unfinished; clay tiles still say nothing; at night the question is murky and the crack hardly shows. **Changed:** snail, ducks, wheel or cyclist depending on the action; grass and ducks along the bottom; each clay tile has its picture pressed into it; lighter night layer and a stronger crack with a pale edge.
3. **Said:** the answer is heading, paragraph, link, button, like any quiz; a red light on "See your score" after a right answer reads as a mistake; two snails above each other; the 7 hangs lower than the 8; the crack runs through "You". **Changed:** the heron explains the answer, next to its own tile; a wheel on the button; ducks; lining numerals; the label sits above the crack.

**Still ordinary:** two tabs at the bottom, a line with "Question 10 of 10" and Stop, and one full-width button on most screens.

## Traffic check, frame by frame
Rule: RVV 1990 article 18, English booklet page 26, the source the app already gives for this question. Looked at 30 frames of the final scenes, and `tests/look.py` checks every 0.02 s of every scene.
- **Right:** car in the right-hand lane, right indicators front and rear, slows and stops short of the cycle path. It moves only when the cyclist is past, and turns into the near lane of the side street. The oncoming car keeps to its own lane and is never crossed.
- **Wrong:** car turns across the path while the cyclist is just behind it. The cyclist stops short with a skid mark. No contact in any step.
- **Lesson:** cyclist and walker both go before the car.
- **Drawn simpler than life:** the cyclist and the walker stop just past the junction once they are clear, and there are no shark teeth or signs in the scene.

## Measured
- **Frame rate:** headless Chromium at 390x844@2x on a shared machine, an emulation and not a phone. Normal: 56 to 60 fps in every movement. With the processor slowed 4 times: 47 to 60 fps in the question scenes over two runs, 43 while the wall is being laid, 95% of frames within 33 ms. Opening a screen then blocks for 150 to 470 ms while the pictures are painted.
- **Contrast:** text colours on their tiles, worked out from the colour values: lowest 5.7 to 1. The pressed pictures in clay are fainter on purpose; their name and state are in words.
- **Sizes:** 375x667, 390x844, 430x932 and text at 200%: no sideways scroll, no tap target under 44 px. At 200% the small drawings on buttons go away.

## Not tested
A real phone, Safari, VoiceOver, real vibration, the safe areas of a real iPhone.
