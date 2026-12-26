# Content audit, 23 December 2026

Updated on 24 December (merged and live); see the next section and "Still held back". The rest describes the 23 December round.

## Sign lessons and copied questions (24 December, live)
- Signs is split in three. Lesson steps / questions / held: Signs 7 / 17 / 3, Ban and order signs 7 / 17 / 0, Warning and road signs 5 / 15 / 1. In all: 180 steps, 435 questions, 6 held. The table below does not include this split.
- Sources for the sign steps: government.nl booklet pages 7 to 14, 23, 30 and 35. The overtaking step cites RVV 1990, bijlage 1, because the booklet only names that sign "No overtaking" and the law says it bans motor vehicles from overtaking each other.
- The procession lamps question was rewritten as a situation.

These questions still copy their lesson or its picture word for word, so they test memory of a sentence more than the rule. Not changed yet:

| Question id | Topic | What is copied |
|---|---|---|
| `x-d-moyiz6` | Speed limits | "You must always be able to stop within the distance you can see to be clear" |
| `x-d-1jdcpjk` | Distances | "the back of your car and the front of the towed car" |
| `x-d-oe8ok0` | Driver-assist systems | "warns you when you drift out" |
| `x-d-1jyauji` | Driver-assist systems | "steers you back into your lane", "overrule it by steering" |
| `x-d-twoc4e` | Driver-assist systems | "lets you take your hands off the wheel for a while" |
| `x-d-1gobo09` | Safety | "only to warn of danger" (the picture's words) |
| `x-d-1bf0doy` | Seatbelts | "scheduled bus inside a built-up area" |
| `x-d-1ig9glz` | Eco driving | "15 to 25% less fuel at 100 km/h than at 130 km/h" |
| `d40`, `d41` | Road markings | "solid yellow line: no stopping", "broken yellow line: no parking" |
| `x-d-hl9fg5` | Ban and order signs | "motor vehicles may not overtake each other" |
| `x-d-y4spzv` | Vehicle condition | "over your left shoulder" at the end of the lesson's list |
| `x-d-1nbngvk` | Vehicle condition | "registered in your name", "third-party insurance (WA)" |
| `x-d-vpzxjh` | Motorway | "only for vehicles that can drive faster than 50 km/h" |

Close, but the answer is put in other words: `x-d-iomdcm` (parking on a priority road), `x-d-1aj47ok` (procession on foot on the road), `x-d-r3jfr0` (crossing a solid line).

## Bikes, plates and bridges (24 December, live)
Five steps and nine questions, each rule read that day:

| Rule | Source |
|---|---|
| An e-bike, electric cargo bike or fatbike with pedal help up to 25 km/h follows the bicycle rules | rijksoverheid.nl, "Welke regels gelden voor mijn elektrische fiets" |
| More than two wheels, or a trailer, and wider than 75 cm: may use the road | booklet page 23, article 5 |
| Speed pedelec: moped rules, yellow plate, helmet, 45 km/h on the road, no ordinary cycle path | rijksoverheid.nl, "Regels voor speedpedelecs" |
| Plates under signs: only for, and except (uitgezonderd) | booklet page 44, article 67 |
| J15, and red or flashing red at a bridge | booklet pages 12 and 45, article 72 |

- Three older Priority steps on the path (right first, cyclists count too, special manoeuvres) now cite the booklet (pages 25 and 36) instead of ANWB.
- **Not taught: bicycle streets (fietsstraat).** The booklet has no such sign or rule, and wetten.overheid.nl and cbr.nl refuse automated visitors. The question on the sign (`x-d-xvx5u8`) stays held back. The entry in Words to know had no source, so it was removed on 24 December. Read on 24 December: Tweede Kamer document 2026D64318, the research report R-2026-13 on a ban on overtaking in bicycle streets (https://www.tweedekamer.nl/downloads/document?id=2026D64318). Page 27 says drivers are expected to behave as a guest because of how the street is designed. Page 28 says a ban on overtaking would first need the bicycle street to get a legal status. So it describes an idea, not a rule a learner can be tested on, and bicycle streets stay out.
- **Recheck:** the government plans a helmet rule and a minimum age for fatbikes (same rijksoverheid.nl page). Klaar says nothing about either.

## 24 December round
- Breakdown and crash procedure: five lesson steps and seven questions. Sources: Rijkswaterstaat ([motorway](https://www.rijkswaterstaat.nl/wegen/ongeval-en-pech/pech-op-de-spitsstrook), [tunnel](https://www.rijkswaterstaat.nl/wegen/ongeval-en-pech/pech-file-ongeval-of-brand-in-een-tunnel)) and [rijksoverheid.nl on 112](https://www.rijksoverheid.nl/onderwerpen/alarmnummer-112/vraag-en-antwoord/wanneer-112-bellen).
- Eight held questions taught from Rijkswaterstaat, ProRail and Public Prosecution Service pages, re-read that day.
- 39 options reworded so length gives less away. `tests/bank.py` now allows the right answer to be the single shortest in at most 30%.
- Question pictures re-checked and fixed.
- Totals: 170 lesson steps, 435 questions, 6 held back. Changed topics (lesson steps / questions / held): Safety 14 / 23 / 0, Railway crossings 10 / 19 / 0, Motorway 9 / 20 / 0, Alcohol limit 8 / 17 / 0.
- `politie.nl` was not used as a source: it refuses automated requests.

Driving only. "Before" is the app at commit `811bd00`, "after" is this round.

## What CBR says the car theory exam covers
CBR lists eight subjects ([topics page](https://www.cbr.nl/nl/rijbewijs-halen/auto/theorie-examen-auto/onderwerpen-in-het-theorie-examen.htm)). CBR does not say how many questions each one gets.

| CBR subject | Klaar topics | Gap found, and what was done |
|---|---|---|
| Use of the road (position, overtaking, speed, stopping, parking) | Lane use, Speed limits, Stopping & parking, Distances | Many questions were held back because the lesson did not teach them. Steps added |
| Priority and giving way | Priority | Roundabouts, exits, unpaved roads, priority vehicles. Steps added |
| Special roads, road users and manoeuvres | Motorway, Convoys and processions, Priority | Striped areas, lorry speed. Convoys are small but complete for the booklet's rules |
| Safe use of the vehicle and emergencies | Lights & visibility, Seatbelts, Safety, Mobile phones | Breakdown advice added on 24 December |
| Signs, lights, markings, instructions | Signs, Road markings, Traffic controllers, Railway crossings | Railway crossings had 2 steps for 15 questions |
| Responsible and eco driving | Eco driving, Alcohol limit, Hazard perception, Driver-assist systems | Hazard perception widened |
| Legislation and documents | (none) | Nothing on vehicle papers or insurance. Added under Vehicle condition |
| Vehicle knowledge (load, lights, dashboard, mirrors) | Vehicle condition, Dashboard lights | Nothing on load, trailer licence or mirrors. Added under Vehicle condition |

## Counts per topic
"Held" is the number of questions practice holds back (`js/untaught.js`). Mock exams use every question.

| Topic | Lesson steps before / after | Questions before / after | Held before / after |
|---|---|---|---|
| Priority | 10 / 18 | 41 / 41 | 16 / 2 |
| Traffic controllers | 5 / 5 | 10 / 10 | 0 / 0 |
| Convoys and processions | 5 / 5 | 8 / 8 | 0 / 0 |
| Signs | 7 / 9 | 49 / 49 | 8 / 4 |
| Road markings | 7 / 7 | 18 / 18 | 0 / 0 |
| Speed limits | 4 / 9 | 16 / 16 | 7 / 0 |
| Distances | 6 / 8 | 17 / 17 | 2 / 0 |
| Lane use | 6 / 9 | 20 / 20 | 4 / 0 |
| Stopping & parking | 3 / 6 | 19 / 19 | 4 / 0 |
| Lights & visibility | 5 / 10 | 22 / 22 | 8 / 0 |
| Railway crossings | 2 / 7 | 15 / 19 | 10 / 4 |
| Motorway | 6 / 8 | 20 / 20 | 3 / 1 |
| Seatbelts | 4 / 8 | 16 / 16 | 4 / 0 |
| Mobile phones | 3 / 3 | 14 / 14 | 0 / 0 |
| Alcohol limit | 5 / 7 | 17 / 17 | 3 / 1 |
| Vehicle condition | 3 / 8 | 16 / 22 | 0 / 0 |
| Eco driving | 6 / 6 | 11 / 12 | 1 / 0 |
| Dashboard lights | 5 / 5 | 11 / 11 | 0 / 0 |
| Driver-assist systems | 6 / 6 | 16 / 16 | 0 / 0 |
| Safety | 6 / 10 | 16 / 16 | 5 / 2 |
| Hazard perception | 5 / 7 | 34 / 45 | 0 / 0 |
| **Total** | **109 / 161** | **406 / 428** | **75 / 14** |

Someone who had already finished a lesson is not shown its new steps as a new lesson, but the released questions now reach them in practice. The explanation after each answer still teaches the fact, and the steps are in the lesson review.

## Still held back, and why
The fact was not found in the text of the government.nl booklet, rijksoverheid.nl, cbr.nl or rdw.nl pages checked.

| Question ids | Fact | Note |
|---|---|---|
| `x-d-b8cz2c` | Unsigned roundabout: traffic from the right goes first | Rests on ANWB (motoring association), now linked. No government or CBR page found that says it. Still held back from practice; appears in mock exams. |
| `x-d-67f7z8` | Two special manoeuvres have no fixed order | Source is ANWB |
| `x-d-19296pn` | Where the priority road sign stands | Source is ANWB |
| `x-d-xvx5u8` | Bicycle street sign L51 | Source is ANWB |
| `x-d-1upjunt`, `x-d-1p8cfyy` | F5 and F6 | The booklet gives both signs the same English name |

The six ANWB and F5/F6 questions stay held back until an official page states the fact clearly.

## Hazard perception
The 11 new questions have driver's-eye pictures. The situations come from the [CBR driving procedure](https://www.cbr.nl/nl/service/nl/artikel/rijprocedure-b-printversie) (PDF page = printed page + 1).

CBR publishes no answer key and no distance limits. **Whether a situation calls for braking or for easing off is judgement** applying that procedure, not an official answer. The same goes for where "keep going" ends and "ease off" begins. A driving instructor's review of all hazard answers would be worth having.

The reversing lights and the open car door are new drawings in `js/view.js`.

## Other judgement
- "A flashing amber light: signs, markings and normal rules apply" reads the booklet's "Danger. Take care" together with its rule that lights go before signs.
- "Lights go before shark teeth": the booklet says traffic signs; this reads road markings as included.
- Vehicle papers, load and trailer rules were put under Vehicle condition, not in a new topic.

## Left to do
- Driving licence documents, and exchanging details after a crash with damage.
- Traffic controllers, convoys, dashboard lights: no new questions this round.
- Older questions that cite wetten.overheid.nl, ANWB and other sources were not re-checked here.


A second review removed one new question (long planks): a load that cannot be split may stick out at the front under conditions, so the answer was unsafe.
