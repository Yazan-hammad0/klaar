# Look B: painted on the road

1. The screen is a piece of Dutch road seen from above. Everything on it is paint, asphalt or a real sign, and paint tells you what to do.
2. The letters are road letters: one open typeface related to the lettering on Dutch signs, normal on signs and stretched on the asphalt, because a driver reads them at an angle.
3. Markings do the layout: you wait in your yellow car at a stop line, answers are lanes, ten zebra stripes are today's ten questions, and Learn is one road you drive up.
4. The one big moment: when you go on, the camera drops to the driver's seat, the stretched letters fall into normal shape, and you drive over them to the next screen.
5. One cyclist keeps turning up. She rides beside you on Today, Learn and the score, she is the one in the question, and she always has a remark. Never rude, never hurt.

Open `look/index.html` from a local server (`python3 -m http.server 8765`, then `/look/`). Branch `look/b`, not merged. It is a separate folder: the app itself is unchanged.

![All screens, day and night](looks/look-b.jpg)

## How it works
| Part | Rule |
|---|---|
| Big type | The one thing. "Wegdek" is Overpass (open licence) redrawn by us: widths from the heavy weight, heights from the light weight, then stretched, so bars and stems stay about equally thick. `wegdek-tall` is a second, taller cut for a few words and the digits |
| Stop line | The one main action: a solid white line across the lane, your car waiting behind it, the action painted beside it. When you tap, the car crosses the line |
| Menu | Three lanes under the stop line. The one you are in is painted white |
| Signs | Only where a sign has a job: the exam date over the road on Today, and the place names on Learn |
| Two road users | "Who goes first?" is two lanes, You and Cyclist, or a tap on the car or the cyclist in the picture. A screen reader hears two buttons, "You go first" and "The cyclist goes first". The line between them is dashed until you choose |
| Four worded answers | The last column in the picture: four full-width lanes, one above the other, in normal reading type. After your choice the words "You picked this" and "This one" say what is what. It works for any question in the bank with four text answers. Reached here through the last step of a lesson such as Speed limits, or `look/#four` |
| Zebra | Ten stripes, today's ten questions. Whole is right, broken is missed, a chalk outline is still to come. The count stands below it |
| Learn | One road from bottom to top, with what each lesson is about drawn on it where that can be drawn. White lines are painted as far as you have been, broken where you read a lesson but have fewer than 8 right. The plates say it in words |
| Green | Only for done or ready |
| Night | Designed, not inverted: dark asphalt, a soft pool of headlight, bright reflecting paint, cars and bike with lights on |

The app asks this question with four worded answers. Two of those began with "You" and only one had no extra words, which gave it away. The sketch asks for the road user instead; the rule, the explanation and the source stay the app's own.

A fourth lane (Exams) fits in the menu. It is left out here because that screen is not built.

## Movement
- Going on: 1.35 seconds. The camera tilts 64 degrees, drives one screen, and lifts again. Back is a short slide, tabs change lane sideways.
- Right: the car waits, the cyclist rides on, raises a hand ("Dank je!"), and only then the car starts to turn (3.3 s). Wrong: the car turns first, the cyclist brakes and stops (1.9 s).
- Lesson: a different case of the same rule. You turn left, the oncoming car goes first (4.0 s). Tap the picture to see it again.
- Reduced motion: no travel. Right shows the cyclist riding on with the car behind the path, wrong shows the cyclist stopped, the lesson shows you waiting. The indicator stays lit instead of flashing. With motion on it flashes for five seconds at most.
- Vibration, in one function `haptic(kind)` in `look/look.js`, milliseconds on/off/on: pick 12; drive 10/60/10; right 18/70/30; wrong 70/40/70 (when the car cuts in); stripe 25; ready 20/60/20/60/60. iPhone browsers ignore `navigator.vibrate`, so there it needs the native app.

## Made up for the sketch
Exam in 23 days, 9 of 10 answered with 7 right, one lesson done and one read. "Do the 3 you missed" opens only the one question that is built. The short text in the lesson is our shorter version of the app's text, which is one tap away under "The full rule". Lesson names, order, step counts, the full lesson text, the question, its explanation and both source links come from the app's own files. Other lessons open with their real text but without a picture. Nothing is saved.

## Critique rounds
### Fresh round 1
Done by a separate agent that had not seen the work and got the pictures without the logo. It remembered the car across the red path, the stopped cyclist, "Hé!" and the giant "No.". Those stayed.

| It said | Changed |
|---|---|
| 7 out of 10 shows the same ten stripes as a pass | Missed stripes are broken, and the count is written below |
| Four squeezed answer columns, nothing says tap | Two wide lanes, or tap the road user in the picture. Four worded answers get full-width lanes |
| "The cyclist" is the only answer without extra words; the lesson shows the same scene with 1 and 2 just before | "You" and "Cyclist" are equal; the lesson shows an oncoming car and a left turn |
| After a right answer the road is empty | She rides on ahead and says "Dank je!", you are behind the path, just starting to turn |
| The blue bar is a normal app header | Gone. Blue is only on real signs now |
| The white bar is any app's button, the arrow says upload, the specks look like dirt | A plain stop line with your car waiting at it |
| Turn arrows in the menu mean nothing | Gone. Three lanes with words |
| Learn is a status list, thin outlined titles, worn paint looks broken | One road to drive up, with places and name signs |
| Night: hard grey shapes behind text, trees vanish | Soft headlights, lighter trees and verges |
| "Try the last one again" after three misses; red is harsher than the text | "Do the 3 you missed", and the light is amber |
| Lesson: letters collide, seven lines of text | More line height, four short lines, the full text one tap away |
| Cracks behind text | Gone, only left in the junction drawing |
| Question jammed against its text; the answer screen forgets your choice; green tufts look like shark teeth | More room; "You picked ..."; tufts gone |
| Make the cyclist a recurring character | Today, Learn, both scores |

Found while fixing: her speech bubble covered text on Today, and the menu hid part of the count under the stripes. Both moved.

### Cold self-critiques, before that
Three rounds by the agent that built it, looking at pictures without the logo. Some of what they describe has since been replaced.
1. **What could be any app:** "Done" and "Read" as coloured tags, a red bar in the red light. **What was broken:** tops and tails of letters cut off, the turn arrow on top of a word, answer lanes falling back to a plain list because "Whoever" was too wide, the explanation hidden under the button. **Changed:** tags gone, state shown by the paint itself; the bar removed (it also looked like a no-entry sign); letter boxes enlarged; a taller cut of the lettering for the lanes and the score; explanation beside "No.".
2. **What could be any app:** a flat drawing pasted above a textured page, a three-row header. **What was broken:** a white kerb corner left on the road, a dark rectangle that explained nothing, "Hé!" touching its frame, tail of the g through the text. **Changed:** the same asphalt grain in the drawing, two-row sign, those four drawn again. The heading now stays painted while you drive to it, so you read it from the driver's seat.
3. **What could be any app:** the lesson's paragraph of text and the two text links after an answer. **What was broken:** Today and the answers did not fit a 375x667 phone, long words ran off the side at 200% text. **Changed:** type sized from the height that is left, picture cropped at the top on short phones, smaller limits for long words. **Not changed:** the paragraph and the links. Reading text has to be calm, and they are still the most ordinary part.

## Traffic check
Frames every 0.1 to 0.4 seconds of both outcomes were looked at, and `tests/look.py` measures every 40 ms:
- Everyone keeps right. In the question our lane is the right half and nobody comes the other way.
- Lesson: you wait before the centre line, indicating left, until the oncoming car is past, then turn into the right-hand half of the side street. The two cars are never closer than 1.1 m. No cycle path is drawn there.
- The red path is one-way, on the right, apart from the road by a verge; the cyclist rides the same way as the car. Its red surface runs on through the side street.
- The car indicates right, turns tight into the near half of the side street, and stays off the verge, the pavement, the centre line and the other half. The back wheels follow the front wheels as on a real car.
- Right: the car stands still before the cycle path until the cyclist has passed, and only starts to turn when she is clear of the side street. Wrong: the cyclist stops. The outlines of car and cyclist are never closer than 1.0 m.
- No shark teeth, stop line, traffic light or sign in the junction: the only rule there is that turning gives way to straight on (RVV article 18). The stop line, zebra and traffic light elsewhere are page furniture. The small markings on the Learn road only name the subject of a lesson and are not situations to judge.
- Before you answer, the picture shows no order. The 1 and 2 appear only in the lesson.
- Found and fixed: the car's corner brushed the verge, so the verge now ends earlier; a line along the middle of the cycle path looked like two-way traffic, so it is gone.

## Measured
- Chrome with the processor slowed down four times, on a cloud machine at 390x844: 58 to 60 frames a second in the drive, the answer and the score, worst single frame 75 ms. This counts the page's own frames. It is an emulation, not a phone.
- Contrast: white paint on day asphalt 6.0, on red 6.1, on the sign 8.5.
- Not tested: a real phone, Safari, a screen reader by ear, a driving instructor's eye.
