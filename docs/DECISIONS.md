# Decisions

Newest first.

## One lesson is three rides (26 December 2026)
The founder played the first drive: useful, but too easy, and it stopped all the time. **Watch, Try and Test are now three whole rides**, not three beats per rule. In Try and Test you have to see for yourself what matters. **The test ride decides the light**; the ten question cards stay in Practice. It is Klaar's own test and says so: the CBR exam has no driving. The pattern for every lesson is in [LOOK-APP.md](LOOK-APP.md#the-guided-lesson-three-rides).

## Where progress is kept (26 December 2026)
The founder closed a tab in Chrome on his iPhone and his progress was gone. That was the private preview page: there the app runs in a frame of another website. By WebKit's published rules (all iPhone browsers that use WebKit), saved data in such a frame is kept apart per website and is temporary. The real app is a website of its own. `tests/guide.py closed` shows, in desktop Chrome, that a ride goes on where it was after the tab is closed, the browser is closed and the browser is stopped. Not shown: the same on a real iPhone. What can still remove progress in the real app: a private tab, clearing website data, and by WebKit's rules seven days of using the browser without opening Klaar. An app on the home screen is exempt from that last rule. Accounts, a later job, are the full answer.

## Change only what changes (26 December 2026)
Every tap rebuilt the whole screen, and it jumped. Now the street, the bars and the main button stay where they are, and only the words change, with a short fade. A drive never starts in the middle of other questions.

## The drive comes first (26 December 2026)
The founder could hardly find the drive: after the quick check it said Skipped and its button said Read the lesson. **A lesson with a drive is never skipped.** Until it is driven, it is the first thing on Today and the first sign on Learn, for everybody, also before "What's different here". The button says "Drive this lesson". On Learn a drive is a cream plate with a steering wheel; a lesson to read is a blue sign.

## Questions in the street (26 December 2026)
A question keeps its `map`: that is the source. The app sets the same situation in the street and shows it as a still. A situation is never bent to fit a place: what does not fit keeps its flat map. The mock exam shows the same stills and changes in nothing else.

## The new look first (25 December 2026)
The founder drove the test drive and chose its look for the whole app. The look goes live together with the bug fixes of `fix/lost-progress`, not before. Nobody uses the app yet, so quality comes before speed. The first stage is on `look/app`: he plays it before the rest is built. The test drive replaces the green light look of before.

## Show first, then test (25 December 2026)
People come to learn, not to guess. Every lesson gets watch, try and test. Trying never counts. Only the test at the end does. See [LOOK-APP.md](LOOK-APP.md).

## 25 December 2026: more places
- **A place is a small pack** that loads when a lesson needs it and shares cars, people and skies with the drive.
- **Open data gives measures, not shapes.** We read how wide streets and how high houses are, and build our own. No real street or home is copied, and the packs stay small.

## 25 December 2026: look A, drawn as a real city
- **Look A is the look.** "The road is the app" stays; the toy town goes. The city is a modern Rotterdam, in our own style.
- **One set of building blocks** makes every place, chosen to fit the lesson: city centre, suburb with a 30 zone, motorway, country road. More cities later.
- **Two signature scenes:** a street that bikes and cars share, and trams. They confused the founder most.
- **Lessons as a drive** (founder's idea, being tested): the car drives itself, you hold to drive, the world stops at a situation, you decide and see what it does. No steering, no score for speed. People choose their own mood.
- **The app stays a light download:** only the mood you chose, and lesson packs that load ahead.
- **The mock exam stays like the CBR exam:** 50 questions, 30 minutes, 44 to pass, no drive and no feedback in between.
- **Live 3D is the method**, decided after the founder drove the test on his iPhone: it runs smoothly, and seeing what happens after a wrong answer is what makes it work. Hold to drive, the three decisions, the endings and the moods stay. What it costs: [LOOK-A2.md](LOOK-A2.md).
- **Four lights:** evening, night, a clear morning and misty. A morning has to look clear; the mist is its own choice.
- **Ordinary people of every kind** in the street: ages, builds, skin tones, headscarves, what they do. None of them draws attention away from a question.
- **Real speeds:** 50 on the avenue, 30 in the neighbourhood, slower where a careful driver is slower. The meter never shows a made-up number.
- **Ordinary neighbourhoods, not towers.** Most of the Netherlands looks like that. Every extra car, person or bike keeps the traffic and parking rules too.
- **You choose the light before the first drive**, in one tap, and can change it during the drive.

## 24 December 2026: the name
- **The app is Klaar Drive. Klaar stays the main brand.** The app still calls itself Klaar when it speaks ("Hi, I'm Klaar"), and the logo stays `klaar`.
- **Driving first. Inburgering comes later under its own name**, not as part of Klaar Drive. This replaces "as a bundle or extra" below.
- **Nothing technical is renamed:** storage keys, the backup format, database fields, the repo and the web addresses stay, so nobody loses progress or an old backup.

## 23 December 2026
- **Driving is the product.** Inburgering left the app and is kept in `archive/inburgering/`, to bring back later as a bundle or extra. Saved progress is not deleted.
- **Accounts and data safety come before charging.** Password reset is to work properly. Sign-up is not hidden as a way around it.
- **Legal placeholders and the paid plan section stay** for now, while only friends use Klaar. Nothing public may promise payment or a guarantee.
- **Hazard answers are checked against sources**, not covered by a disclaimer. CBR publishes no answer key and no distance limits, so where the line between braking and easing off falls is judgement applying the CBR driving procedure.
- **Usage counts are off until a person switches them on.** Less data, but we learn less about what people do. The alternative (on by default, with a clear notice) needs a legal view first.

- **The privacy update for Google as email sender waits on its own branch** (`privacy/google-smtp`), so it is not published before Google actually sends anything. A personal Gmail address comes with no data processing agreement: move to a sender on a domain, with such an agreement, before strangers sign up.

## Long-term ambition (not an offer, not built)
**Pass or your money back.** Only with:
- proper terms, written and checked before any mention of it;
- proof that the exam was booked and of its result;
- a required level of progress in Klaar that matches the claim (for example lessons done and mock exams passed).

Until all of this exists, do not advertise it, hint at it or put it in the app, the site or posts.

## Readiness fades (December 2026)
A right answer counts in full for 14 days and fades to half at 60. Nothing is deleted. Details and open choices: [LEARNING.md](LEARNING.md).

## Which pages count as sources (24 December 2026)
Rijkswaterstaat, ProRail and the Public Prosecution Service are official bodies, so their pages can carry a lesson step. Questions that rest only on ANWB stay held back from practice. `politie.nl` refuses automated requests and is not used.

## Exchanging a licence (24 December 2026)
The app says whether a licence can **usually** be exchanged and never promises it: the RDW and the town hall decide. Only Dutch rules, from the RDW's pages, its checklist and the exchange regulation. Where the RDW is silent (family under the 30% ruling) or stricter in one place than another (its checklist asks for 185 days on the 30% route too), the app follows the more careful reading and names the source. The licence's country stays on the phone.

## What's different here (24 December 2026)
People who drove abroad start with a path of at most 12 steps, picked from the lessons, not a separate set of texts: one rule lives in one place. It never compares with another country, because we cannot check those rules. A lesson counts as done after the path only if the path shows all of it.
## Exchange first, and what Done means (24 December 2026)
Someone who can usually exchange a licence does not need the exam, so the app says that first and offers practice as a choice. To show the right steps it keeps why the licence can be exchanged, on the phone only, next to the country.
A lesson is Done at 8 of the last 10 answers right. That is below the exam's 88%, because one topic is about 10 questions; readiness still aims at 88%.

## A running mock exam is kept (25 December 2026)
In its own key on the phone, not in the progress, a backup or an account: it belongs to one phone and one half hour. The clock keeps running while the app is closed, as in the real exam. If an update changed a question, only that one is asked again. A copy that cannot be read is put aside, not deleted.

## Tester feedback without an account (24 December 2026)
"Confusing?" sends a screen name and a picked reason, nothing typed. Free text could hold personal data and needs a store, a retention period and a reader, so it goes through the person's own messages.

## Earlier
- No frameworks, no build tools, small changes (see `CLAUDE.md`).
- Audience: expats and international students in the Netherlands.
- Turkish was dropped (November 2026). Arabic is switched off until reviewed.
