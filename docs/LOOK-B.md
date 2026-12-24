# Look B: painted on the road

1. The screen is a piece of Dutch road seen from above, and there are only two things on it: signs tell you where you are, paint tells you what to do.
2. The letters are road letters: one open typeface related to the lettering on Dutch signs, normal on the signs and stretched on the asphalt, because a driver reads them at an angle.
3. Markings do the layout: a stop line is the main button, dashed lanes are the answers you may still change, ten zebra stripes are today's ten questions, chalk is not done yet, worn paint is half remembered.
4. The one big moment: when you go on, the camera drops to the driver's seat, the stretched letters fall into normal shape, and you drive over them to the next screen.
5. Few words, blunt and friendly, and five colours that all exist on the street: paint white, cycle-path red, sign blue, plate yellow, and green only when something is ready.

Open `look/index.html` from a local server (`python3 -m http.server 8765`, then `/look/`). Branch `look/b`, not merged. It is a separate folder: the app itself is unchanged.

## How it works
| Part | Rule |
|---|---|
| Sign (blue, top) | Where you are, how far, back. Blue with a white line, like a Dutch direction sign |
| Big type | The one thing. "Wegdek" is Overpass (open licence) redrawn by us: widths from the heavy weight, heights from the light weight, then stretched, so bars and stems stay about equally thick. `wegdek-tall` is a second, taller cut for a few words and the digits |
| Stop line | The one main action, on every screen that has one. Below it, the lane arrows are the menu |
| Answer lanes | Dashed lines between them: you may still change. After your choice the lines go solid. With large text the four lanes become four rows |
| Zebra | Ten stripes, today's ten questions. The missing one is a chalk outline and is painted on the score screen |
| Learn | Painted is done, outlined is not started, worn paint is read but below 8 of 10. The words say it too |
| Green | Only for done or ready |
| Night | Designed, not inverted: dark asphalt, two flat steps of headlight, bright reflecting paint, cars and bike with lights on |

A fourth lane (Exams) fits: left, straight on, straight on, right. It is left out here because that screen is not built.

## Movement
- Going on: 1.35 seconds. The camera tilts 64 degrees, drives one screen, and lifts again. Back is a short slide, tabs change lane sideways.
- Right: the car waits, the cyclist passes, the car turns (4.0 s). Wrong: the car turns first, the cyclist brakes and stops (1.9 s).
- Reduced motion: no travel. Right shows the car waiting while the cyclist crosses, wrong shows the cyclist stopped. The indicator stays lit instead of flashing. With motion on it flashes for five seconds at most.
- Vibration, in one function `haptic(kind)` in `look/look.js`, milliseconds on/off/on: pick 12; drive 10/60/10; right 18/70/30; wrong 70/40/70 (when the car cuts in); stripe 25; ready 20/60/20/60/60. iPhone browsers ignore `navigator.vibrate`, so there it needs the native app.

## Made up for the sketch
Exam in 23 days, 9 of 10 answered with 7 right, one lesson done and one read. Lesson names, order, step counts, the lesson text, the question, its answers, explanation and both source links come from the app's own files. Other lessons open with their real text but without a picture. Nothing is saved.

## Critique rounds
The agent that built this had no way to start a fresh agent. These rounds are its own cold look at pictures with the logo and name removed. **They were not done by a fresh agent, so that check is still open.**
1. **What could be any app:** "Done" and "Read" as coloured tags, a red bar in the red light. **What was broken:** tops and tails of letters cut off, the turn arrow on top of a word, answer lanes falling back to a plain list because "Whoever" was too wide, the explanation hidden under the button. **Changed:** tags gone, state shown by the paint itself; the bar removed (it also looked like a no-entry sign); letter boxes enlarged; a taller cut of the lettering for the lanes and the score; explanation beside "No.".
2. **What could be any app:** a flat drawing pasted above a textured page, a three-row header. **What was broken:** a white kerb corner left on the road, a dark rectangle that explained nothing, "Hé!" touching its frame, tail of the g through the text. **Changed:** the same asphalt grain in the drawing, two-row sign, those four drawn again. The heading now stays painted while you drive to it, so you read it from the driver's seat.
3. **What could be any app:** the lesson's paragraph of text and the two text links after an answer. **What was broken:** Today and the answers did not fit a 375x667 phone, long words ran off the side at 200% text. **Changed:** type sized from the height that is left, picture cropped at the top on short phones, smaller limits for long words. **Not changed:** the paragraph and the links. Reading text has to be calm, and they are still the most ordinary part.

## Traffic check
Frames every 0.1 to 0.4 seconds of both outcomes were looked at, and `tests/look.py` measures every 40 ms:
- Everyone keeps right. Our lane is the right half, the oncoming car uses the left half and crosses nobody's path.
- The red path is one-way, on the right, apart from the road by a verge; the cyclist rides the same way as the car. Its red surface runs on through the side street.
- The car indicates right, turns tight into the near half of the side street, and stays off the verge, the pavement, the centre line and the other half. The back wheels follow the front wheels as on a real car.
- Right: the car stands still before the cycle path until the cyclist has passed. Wrong: the cyclist stops. The outlines of car and cyclist are never closer than 1.0 m.
- No shark teeth, stop line, traffic light or sign in the junction: the only rule there is that turning gives way to straight on (RVV article 18). The stop line, zebra and traffic light elsewhere are page furniture and stand in their real order: lane arrows, stop line, zebra.
- Before you answer, the picture shows no order. The 1 and 2 appear only in the lesson.
- Found and fixed: the car's corner brushed the verge, so the verge now ends earlier; a line along the middle of the cycle path looked like two-way traffic, so it is gone.

## Measured
- Chrome with the processor slowed down four times, on a cloud machine at 390x844: 57 to 60 frames a second in the drive, the answer and the score, worst single frame 65 ms. This counts the page's own frames. It is an emulation, not a phone.
- Contrast: white paint on day asphalt 6.0, on red 6.1, on the sign 8.5; at night 12.1 on the brightest asphalt.
- Not tested: a real phone, Safari, a screen reader by ear, a driving instructor's eye.
