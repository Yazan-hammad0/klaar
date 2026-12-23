# Content audit, 23 December 2026

Driving only. "Before" is the app at commit `811bd00`, "after" is this round.

## What CBR says the car theory exam covers
CBR lists eight subjects ([topics page](https://www.cbr.nl/nl/rijbewijs-halen/auto/theorie-examen-auto/onderwerpen-in-het-theorie-examen.htm)). CBR does not say how many questions each one gets.

| CBR subject | Klaar topics | Gap found, and what was done |
|---|---|---|
| Use of the road (position, overtaking, speed, stopping, parking) | Lane use, Speed limits, Stopping & parking, Distances | Many questions were held back because the lesson did not teach them. Steps added |
| Priority and giving way | Priority | Roundabouts, exits, unpaved roads, priority vehicles. Steps added |
| Special roads, road users and manoeuvres | Motorway, Convoys and processions, Priority | Striped areas, lorry speed. Convoys are small but complete for the booklet's rules |
| Safe use of the vehicle and emergencies | Lights & visibility, Seatbelts, Safety, Mobile phones | Breakdown advice is still thin (see below) |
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
| `d54`, `x-d-1l1sem`, `x-d-1m40p7n` | Tunnel fire and breakdown | Source is Rijkswaterstaat |
| `x-d-koe4rl`, `x-d-mmr13d`, `x-d-a9qw39`, `x-d-1sx8to6` | Level crossing facts | Source is ProRail |
| `x-d-wrtbfg` | Breath analysis after a roadside test | Source is the Public Prosecution Service |

Rijkswaterstaat, ProRail and the Public Prosecution Service are official bodies. If they count as official sources for Klaar, seven of these (tunnel, breakdown, crossings, breath test) can be taught after re-reading their pages.

## Hazard perception
The 11 new questions have driver's-eye pictures. The situations come from the [CBR driving procedure](https://www.cbr.nl/nl/service/nl/artikel/rijprocedure-b-printversie) (PDF page = printed page + 1).

CBR publishes no answer key and no distance limits. **Whether a situation calls for braking or for easing off is judgement** applying that procedure, not an official answer. The same goes for where "keep going" ends and "ease off" begins. A driving instructor's review of all hazard answers would be worth having.

The reversing lights and the open car door are new drawings in `js/view.js`.

## Other judgement
- "A flashing amber light: signs, markings and normal rules apply" reads the booklet's "Danger. Take care" together with its rule that lights go before signs.
- "Lights go before shark teeth": the booklet says traffic signs; this reads road markings as included.
- Vehicle papers, load and trailer rules were put under Vehicle condition, not in a new topic.

## Left to do
- Breakdown and accident procedure (beyond the warning triangle and staying at the scene).
- Driving licence documents and what to do after a crash with damage.
- Traffic controllers, convoys, dashboard lights: no new questions this round.
- Older questions that cite wetten.overheid.nl, ANWB and other sources were not re-checked here.


A second review removed one new question (long planks): a load that cannot be split may stick out at the front under conditions, so the answer was unsafe.
