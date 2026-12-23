# How learning and mock exams work

Code: `record`, `pickNext`, `topicStats`, `plan` and the exam functions in `js/app.js`. Tests: `python3 tests/learning.py`.

## What is saved (per goal, in `klaarStateV1` and in the account copy)
- `seen[id]`: when the question was last answered.
- `last[id]`: 1 if that last answer was right, 0 if wrong. Progress from early versions has `seen` without `last`.
- `wrong`: questions to ask again, each with `due` (an answer count). At most 120, one per question.
- `topics[name]`: all answers ever, right and total.
- `mocks[id]`: the last 20 results.
- `primers`, `drill`, `days`, `right`, `recent`, `combo`, `xp`, `level`.

Nothing is removed when a question leaves the app. Unknown ids are ignored in the figures and kept in the data.

## Which question comes next
1. A due retry. A wrong answer is due again after 5 more answers (3 after a mock). A retry that cannot be asked now (just asked, lesson not done, unknown id, other topic during a unit) stays on the list.
2. In a topic unit or drill: unseen and missed questions first, then the ones seen longest ago.
3. Lessons on: the next lesson's topic that still has unseen questions.
4. Otherwise a weighted random pick from unseen questions (weaker topics more often); when all are seen, from the third seen longest ago.

A right retry is not scheduled again. This is one repeat, not full spaced repetition.

## Readiness
The share of the practice questions (everything not in `js/untaught.js`) whose latest answer was right, rounded down.
- A right answer counts in full for 14 days, then fades to half at 60 days. Answering again restores it.
- Unseen questions count as zero, so a few good answers cannot give a high score.
- Saved answers without `last` count at that topic's all-time accuracy, and fade the same way.

The 14 days, 60 days and one half are our own choice, not a measured forgetting curve.

Readiness is a study figure. It does not predict or guarantee an exam result. "What does N% ready mean?" under the ring says the same in the app (`readySheet` in `js/app.js`): keep it in step with this section.

## Topic state
Judged on the latest answer to each seen question (all-time accuracy when fewer than 3 have one). `weak`: at least 3 answers and under 70%. `strong`: every question seen and the faded score at or above the pass mark.

## What to do next (`plan`)
In order: a topic under 60%, 6 or more mistakes, the next lesson, a weak topic, any mistakes, unseen questions, 10 or more faded answers, a mock.

## Mock exam against the CBR
Checked on cbr.nl on 23 December 2026.

| | CBR | Klaar full mock |
|---|---|---|
| Questions | 50, plus 2 unscored test questions | 50 |
| Time | 30 minutes (45 with extra time) | 30 minutes |
| Pass | 44 of 50 | 44 of 50 |
| Parts | one continuous exam, one result | same |
| Moving around | back, forward, mark a question, change answers while there is time | same |
| Question types | drag, fill in a number, hotspot, yes/no, multiple choice, multiple response | order, number, spot, multiple choice, multiple response |

Sources:
- https://www.cbr.nl/nl/rijbewijs-halen/auto/theorie-examen-auto/hoe-gaat-het-theorie-examen-auto
- https://www.cbr.nl/nl/veelgestelde-vragen/hoe-gaat-het-theorie-examen-voor-de-auto
- https://www.cbr.nl/nl/over-het-cbr/over/laatste-nieuws/nieuws/vernieuwd-theorie-examen-b-rijbewijs-vanaf-7-april
- https://www.cbr.nl/nl/rijbewijs-halen/auto/theorie-examen-auto/soort-vragen-tijdens-theorie
- https://www.cbr.nl/nl/rijbewijs-halen/auto/theorie-examen-auto/onderwerpen-in-het-theorie-examen

The CBR pages above do not say, so we do not claim: how many questions each of the 8 subjects gets, how many have animations, whether a partly right multiple response or drag question earns anything, what the result screen shows about wrong answers, or what the exam screen looks like. Klaar draws questions at random from the whole bank and marks each one right or wrong.

The quick mock (20 questions, 12 minutes) and "Spot the danger" (6 minutes) are our own practice formats. An empty answer scores as wrong but is not recorded as studied.

## Known limits and recommendations (not built)
1. **Lucky guesses.** One right answer counts in full. Recommended: keep a count of right answers in a row per question and give the first one about 0.75. It needs a new saved map, a merge rule in `js/sync.js`, and it lowers everyone's figure, so it wants a decision.
2. **Mock-only questions.** Questions in `js/untaught.js` appear in mocks but not in readiness. Recommended: teach them in the lessons, which fixes both.
3. **Mock mix.** A random draw can lean on the subjects with most questions. Recommended: a fixed number per CBR subject, clearly labelled as our own choice. It needs each topic mapped to a subject.
4. **Readiness and mocks.** Mock scores do not feed the readiness figure. Recommended: show the last three full mock results next to it, not mix them into one number.
