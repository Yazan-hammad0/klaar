# Look B: painted on the road

1. The screen is a piece of Dutch road seen from above. Everything on it is paint, asphalt or a real sign, and paint tells you what to do.
2. The letters are road letters: one open typeface related to the lettering on Dutch signs, normal on signs and stretched on the asphalt, because a driver reads them at an angle.
3. Markings do the layout: you wait in your yellow car at a stop line, answers are lanes or turnings, ten zebra stripes are today's ten questions, and Learn is one road you drive up.
4. The one big moment: when you go on, the camera drops to the driver's seat, the stretched letters fall into normal shape, and you drive over them to the next screen.
5. One cyclist with leeks in her crate keeps turning up, and she remembers. Cut her off and a leek falls out. It stays on the road, on every screen, until you get that question right.

Open `look/index.html` from a local server (`python3 -m http.server 8765`, then `/look/`). Branch `look/b`, not merged. It is a separate folder: the app itself is unchanged.

![All screens, day and night](looks/look-b.jpg)

## How it works
| Part | Rule |
|---|---|
| Big type | Short words only: "Yes.", "8/10", "Turning right". "Wegdek" is Overpass (open licence) redrawn by us: widths from the heavy weight, heights from the light weight, then stretched, so bars and stems stay about equally thick. `wegdek-tall` is a second, taller cut. Anything you have to read is in normal letters |
| The one action | A stop line, your car waiting at it, and a yellow board with a point that says where to. The board has thickness and goes in when you press it |
| Menu | The pavement beside the road, with a kerb in between. The current one is filled |
| Signs | Only where a sign has a job: the exam date over the road, the place names on Learn, and a long question beside the road |
| Two road users | "Who goes first?" is two equal lanes, You and Cyclist, or a tap on the car or the cyclist in the picture. A screen reader hears "You go first" and "The cyclist goes first". The line between them is dashed until you choose |
| Four worded answers | Your road has four turnings, each answer is written on one. You steer into it. The right turning gets painted white with an arrow on it. A wrong one turns out to be closed: a red and white barrier and "Closed. You picked this". Then the same big "Yes." or "No." as everywhere. The question can bring its own small picture on the road, here a police car with its lights off. Works for any question in the bank with four text answers; the others show an empty road until someone draws theirs. Open `look/#four`, or go to the last step of a lesson such as Speed limits |
| The leek | Falls when she brakes hard. Then: one leek less in her crate, one on the road on Today, the score and the second try, and "I need that leek." When you get it right she picks it up on her way past |
| Zebra | Ten stripes, today's ten questions. Whole is right, broken is missed, a chalk outline is still to come. On the score the missed ones have their number, and the list says what they were about |
| Learn | One road from bottom to top, with what each lesson is about drawn on it where that can be drawn. White lines are painted as far as you have been, broken where you have fewer than 8 right. The plates say it in words |
| Green | Only for done or ready |
| Night | Designed, not inverted: dark asphalt between brown brick and dark green, a soft pool of headlight, bright reflecting paint, cars and bike with lights on |

The app asks this question with four worded answers. Two of those began with "You" and only one had no extra words, which gave it away. The sketch asks for the road user instead; the rule, the explanation and the source stay the app's own.

A fourth lane (Exams) fits in the menu. It is left out here because that screen is not built.

## Movement
- Going on: 1.35 seconds. The camera tilts 64 degrees, drives one screen, and lifts again. Back is a short slide, tabs change lane sideways.
- Right: the car waits before the red path, the cyclist rides on, and on the other side she puts a hand up ("Dank je!"). The car is still waiting (3.3 s). Wrong: the car turns first, the cyclist brakes and stops, and a leek jumps out of her crate (1.9 s).
- Lesson: a different case of the same rule. You turn left, an oncoming car and cyclist go first (4.3 s). Then it goes back to the moment that is the rule: they come, you wait. Tap the picture to see it again.
- Reduced motion: no travel. Right shows the cyclist across with the car waiting before the path, wrong shows the cyclist stopped, the lesson shows you waiting. The indicator stays lit instead of flashing. With motion on it flashes for five seconds at most.
- Vibration, in one function `haptic(kind)` in `look/look.js`, milliseconds on/off/on: pick 12; drive 10/60/10; right 18/70/30; wrong 70/40/70 (when the car cuts in); stripe 25; ready 20/60/20/60/60. iPhone browsers ignore `navigator.vibrate`, so there it needs the native app.

## Made up for the sketch
Exam in 23 days, 9 of 10 answered with 7 right, one lesson done and one read. Questions 3 and 7 are real questions from the app, but only number 10 is built, so that is the one you can try again. The short text in the lesson is our shorter version of the app's text, which is one tap away under "Word for word". Lesson names, order, step counts, the full lesson text, the question, its explanation and both source links come from the app's own files. Other lessons open with their real text but without a picture. Nothing is saved.

## Critique rounds
### Fresh round 3, the last one
Another new critic, plus points from the lead. The leek is what it remembered.

| It said | Changed |
|---|---|
| Tops of 8 and 0, tails of g cut off | Room above and below all big lettering |
| The answered four-answer screen could be any app, with the answer three times | One blunt line that fits what you picked ("Lights alone? Not enough."). The police car comes past with lights and horn on, and she has stopped for it: "After you." |
| Your pick hard to read under the line, headlights over it | The line is gone, the barrier and "Closed" say it. The headlights end before the words |
| The lesson names cyclists, the picture has only a car, the red strip starts from nothing | She is in the picture, on her own cycle path, coming the other way next to the car. Both are 1, you are 2. The strip is gone |
| Learn: the roundabout is closed, the cycle path vanishes behind it | Open where the road comes in and goes out. The path goes around it |
| The car is on the red while she is still there | It waits 1.1 m before the red to the end, with reduced motion too |
| Her thank you looks like a left-turn signal | One hand up beside her head, and only when she is off the side street |
| Car and front wheel nearly touch | At least 1.8 m apart at every moment. The test fails below 1.75 m |
| "Drive those 3 again" opens one question | "Try question 10 again" |
| "Priority is done", "Nice driving", "You picked You" fit any app | "Priority done, leeks intact", "Come round for soup", "You went first". After a second try: "The soup is saved" |
| She touches the edge of the picture; hard ends on the lights | Moved up; her light fades out; no lights over the answer lanes |

Left as it is:
- No extra markings where the cycle path crosses the side street. We have not read an official source for which ones belong there.
- Questions 3 and 7 are named on the score but cannot be opened in this sketch.
- Only the police question has its own picture and its own line. The others show an empty road and say "That road goes nowhere."
- On small phones and at 200% text some screens scroll.

### Fresh round 2
A new critic, who knew nothing of round 1. What both remembered: the cyclist with the leeks who says "Dank je!" or "Hé!".

| It said | Changed |
|---|---|
| The four-answer screen could be any quiz app | Four turnings off a road, and you steer into one. A police car as the picture |
| A wrong pick was the brightest bar, so wrong looked right | The right turning is the white one, the wrong one is behind a barrier. The red "No." panel is there too, once |
| The lesson picture showed "You" already turned | It rests on you waiting and the other car coming, numbers clear of both |
| Today said there was a question and then offered to read a rule | "Answer it". The rule is the small link |
| The white bar did not look like something to press, and ran into the tabs, which cut the car through "You" | A yellow board with a point. The tabs are pavement, behind a kerb. The whole car is visible |
| "One left", "Read. 6 of 10 right, 8 makes it done", "Go on" | "One more question", "6 of 10 right. Get 8 to finish", "Finish priority" |
| Stretched letters are tiring over four lines | Only short words now |
| Grey day, muddy olive, night lesson merges | Darker asphalt, brick, fresh green, brighter red and blue; lighter kerbs and brown brick at night |
| Score: a gap, a light stuck on a cycle path, and not which ones were missed | The light is gone, the missed ones are numbered and named |
| Lesson: top line, paragraph and links are course furniture | Lane dashes for the steps, two short sentences, and she tells you why |
| She rides over the painted bicycle; a loose rear wheel; "y" on the edge of the sign | Bicycle gone there; it was a skid mark, also gone; that sign has normal letters |
| "Cyclist" was the coloured answer | Both lanes the same, each with its own small drawing |
| Give her a memory | The leek |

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
- Lesson: you wait before the centre line, indicating left, until the oncoming car is past, then turn into the right-hand half of the side street. The two cars are never closer than 1.1 m. The red path on the far side is one-way for the oncoming direction, and you cross it only after she has gone.
- The red path is one-way, on the right, apart from the road by a verge; the cyclist rides the same way as the car. Its red surface runs on through the side street.
- The car indicates right, turns tight into the near half of the side street, and stays off the verge, the pavement, the centre line and the other half. The back wheels follow the front wheels as on a real car.
- Right: the car stands still before the cycle path until the cyclist has passed, and is still 1.1 m before the red at the end. Wrong: the cyclist stops. The outlines of car and cyclist are never closer than 1.8 m.
- No shark teeth, stop line, traffic light or sign in the junction: the only rule there is that turning gives way to straight on (RVV article 18). The stop line, zebra and turnings elsewhere are page furniture. The small markings on the Learn road only name the subject of a lesson and are not situations to judge.
- Before you answer, the picture shows no order. The 1 and 2 appear only in the lesson.
- Found and fixed: the car's corner brushed the verge, so the verge now ends earlier; a line along the middle of the cycle path looked like two-way traffic, so it is gone.

## Measured
- Chrome with the processor slowed down four times, on a cloud machine at 390x844: 58 to 60 frames a second in the drive, the answer and the score, worst single frame 35 ms. This counts the page's own frames. It is an emulation, not a phone.
- Contrast: white paint on day asphalt 9.6, on red 5.5, on the blue sign 7.0, black on the yellow board 11.6, on the pavement 12.0; at night the lowest is on red, 8.5
- Not tested: a real phone, Safari, a screen reader by ear, a driving instructor's eye.
