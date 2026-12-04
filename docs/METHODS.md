# How FitOS calculates things

FitOS gives training and nutrition suggestions. This page lists every formula it uses, where each
one comes from, and what it cannot do. The code is the source of truth: the constants named here are
in `src/engine/nutrition.ts` and `src/engine/fitness.ts`, and the tests in `src/engine/__tests__/`
check them.

**Everything FitOS shows is an estimate.** It is not a medical device and does not diagnose,
treat or prevent anything. The readiness and strain scores are rules of thumb built from what you
type in, not physiological measurements.

## 1. Calories and macros

### Resting energy (BMR)

FitOS picks the equation from the data it has:

| Data available | Equation | Why |
|---|---|---|
| Measured body fat | **Katch-McArdle**: `370 + 21.6 x lean mass (kg)` | Uses lean mass directly, so it suits lean or muscular people whose weight is mostly muscle. |
| Age and sex, body fat not measured | **Mifflin-St Jeor**: `10 x kg + 6.25 x cm - 5 x age + 5` (men) or `- 161` (women) | Frankenfield et al. (2005) found it the most accurate common equation for healthy adults when body composition is unknown. |
| Neither (older profiles) | Katch-McArdle with an assumed 20% body fat | Shown to the user as an assumption, with a prompt to add age and sex. |

**Checking body fat.** When both equations can run and they differ by more than 15%, the Fuel
panel tells the user their body fat may be wrong. Body fat entered at onboarding must be between 3%
and 60%. A skipped value is stored as "not measured" and shown as "~20% (assumed)", never as a real
measurement.

### Maintenance energy

`maintenance = BMR x activity factor`, using the standard factors:

| Factor | Level | FitOS uses it when |
|---|---|---|
| 1.2 | Sedentary | 0 training days |
| 1.375 | Lightly active | 1-2 training days |
| 1.55 | Moderately active | 3-5 training days |
| 1.725 | Very active | 6-7 training days |
| 1.9 | Extra active | One level up when daily activity outside training is "high" |

### Goal target

The goal changes energy by a **share of maintenance**, so the change scales with the person instead
of being a fixed number of calories:

| Goal | Change | Basis |
|---|---|---|
| Fat loss | -20% | Moderate deficits preserve lean mass better than aggressive ones (Helms et al. 2014). |
| Lean body | -10% | A slow recomposition pace. |
| Bulking | +10% | Small surpluses limit fat gain (Iraki et al. 2019). |
| Strength gain, bodybuilding | +5% | A lean gaining phase. |
| Olympic-style, sports | 0% | Eat at maintenance to fuel performance. |

The target is **never set below BMR**.

Stress, work hours and sleep do **not** change calories. An earlier version cut 100 kcal when the
stress score was high; that had no evidence behind it and was removed.

### Macros

- **Protein:** 1.6-2.2 g per kg, depending on the goal. Morton et al. (2018, Br J Sports Med) found
  muscle gains level off around 1.6 g/kg, with 2.2 g/kg as the upper bound. Higher targets go to
  deficits to protect lean mass (Helms et al. 2014). Above BMI 30, protein uses the weight at BMI 25
  so targets don't overshoot.
- **Fat:** 0.8 g/kg, and never less than 20% of calories.
- **Carbs:** whatever energy is left.

**Accuracy and adjusting.** Predictive equations are typically within about 10% for most adults.
The Fuel panel says so and tells the user to adjust by 100-200 kcal if their 2-3 week weight trend
misses the goal. The user's own trend is the real measurement.

### Supplements

FitOS only suggests:

- protein powder, if food falls short;
- creatine monohydrate (ISSN position stand, Kreider et al. 2017);
- caffeine before training for strength and sport goals (ISSN position stand, Guest et al. 2021);
- algae omega-3 for vegetarian and eggetarian diets.

Earlier vague suggestions ("recovery support", "pre-workout", a multivitamin based on work hours)
were removed.

## 2. Load progression

FitOS uses **double progression**: keep the load and add reps until you reach the top of the lift's
rep range, then add load and go back to the bottom of the range.

- **Jumps are a share of the load,** not a fixed number of kilograms:
  - compound lifts go up about 2.5%, or 5% when your last top set had 3+ reps in reserve and
    readiness is 75+;
  - isolation lifts go up about 5%.
- **Each jump is rounded to a step you can actually load:**
  - dumbbells under 10 kg move in 1 kg steps;
  - dumbbells from 10 to 30 kg move in 2 kg steps;
  - barbells move in 2.5 kg steps.
- **Small loads add reps first.** If the smallest step would be a jump of more than 12.5% (for
  example 5 kg to 6 kg on a lateral raise, a 20% jump), FitOS asks for more reps first.
- **Reps in reserve (RIR).** You can record how many more clean reps you had left on a set. A set at
  or near failure (0-1 RIR) is repeated, not loaded up. RIR-based effort ratings are described in
  Helms et al. (2016, Strength Cond J).
- **Guardrails:**
  - a logged injury on a lift's area holds the load;
  - readiness under 40 suggests about 10% less;
  - a plateau (3+ sessions at the same load without more reps) suggests a change of stimulus
    instead of more load.
- **First session:** a deliberately light opener (about 30% of body weight for compound lifts),
  with instructions to find a weight that leaves 2-3 reps in reserve.

This logic follows common coaching practice but has not been validated against injury or progress
outcomes. **It cannot prevent injury.**

## 3. Readiness estimate and life strain

These scores help plan the day's session. The weights were **set by hand** and are kept in one
place (`READINESS_WEIGHTS` and `STRAIN_WEIGHTS`) so they can be read, questioned and tuned. The
Readiness screen shows them in plain words under "How this is estimated", generated from the same
constants the score uses.

Each input is counted **once**:

| Input | Counts toward | Effect |
|---|---|---|
| Sleep hours | Readiness | 6 points per hour above or below 7 h, from -18 to +6. Most adults need 7+ hours (Watson et al. 2015). |
| Sleep quality (1-5) | Readiness | 4 points per point above or below 3. |
| Daily check-in: soreness | Readiness | From +5 (none) to -15 (very sore). |
| Daily check-in: energy | Readiness | From -8 to +8. |
| Life strain | Readiness | 20% of the strain score is subtracted. |
| Training days in a row | Readiness | Free up to 2 days, then -5 per extra day (up to -15). |
| Rest days since the last session | Readiness | +3 each (up to +9). |
| Injuries | Readiness | -5 each (up to -10). Injuries mainly change which lifts are suggested. |
| Self-reported stress | Life strain | low 0 / moderate 15 / high 30 |
| Work hours over 8 a day | Life strain | +4 each (up to +20) |
| Work days over 5 a week | Life strain | +4 each (up to +8) |
| Physical demand outside training | Life strain | low 0 / moderate 5 / high 10 |
| Recovery habits | Life strain | poor 0 / average -5 / good -10 |

The daily check-in has the largest single effect because self-reported wellness tracks the training
response better than most single objective markers (Saw, Main & Gastin 2016, Br J Sports Med).
FitOS has no wearable data yet, so it relies on what the user reports.

## 4. Data and privacy

Data is stored only on the device (AsyncStorage). Nothing is sent to a server, except food searches,
which go to Open Food Facts.

- **Backup:** a backup is plain JSON that the user exports and keeps themselves. Restoring one first
  saves a copy of the current data.
- **What local storage does not protect against:** someone with access to an unlocked phone, or the
  phone's own cloud backups. There is no encryption at rest yet.
- **Why AsyncStorage rather than SQLite:** the data is small (one profile, at most 90 check-ins,
  workout logs), is always read as a whole, and AsyncStorage needs no native setup in Expo Go.
  SQLite becomes worth its migration cost if logs grow to many thousands of sets or need queries.

## 5. How the numbers are tested

`npm test` runs the logic tests (node:test) and the screen tests (Jest). They check that:

- the equations give their textbook values;
- stress never changes calories;
- the plan never drops below BMR;
- the macros add up to the calorie target;
- a 5 kg raise adds reps before a 20% jump;
- a set at failure is repeated;
- sleep is not counted twice.

CI runs all of this on every push.

## Known limits

- The readiness and strain weights are heuristics, not fitted to outcome data.
- There is no wearable or Health Connect data (sleep, heart rate, HRV). Everything is self-reported.
- Progression has not been tested with real users for injury rate or progress.
- Energy equations are population averages. Individual error can be larger than 10%.

## References

- Frankenfield D, Roth-Yousey L, Compher C. Comparison of predictive equations for resting metabolic rate in healthy nonobese and obese adults. *J Am Diet Assoc.* 2005;105(5):775-789.
- Guest NS, et al. ISSN position stand: caffeine and exercise performance. *J Int Soc Sports Nutr.* 2021;18:1.
- Helms ER, Aragon AA, Fitschen PJ. Evidence-based recommendations for natural bodybuilding contest preparation: nutrition and supplementation. *J Int Soc Sports Nutr.* 2014;11:20.
- Helms ER, Cronin J, Storey A, Zourdos MC. Application of the repetitions in reserve-based rating of perceived exertion scale for resistance training. *Strength Cond J.* 2016;38(4):42-49.
- Iraki J, Fitschen P, Espinar S, Helms E. Nutrition recommendations for bodybuilders in the off-season: a narrative review. *Sports.* 2019;7(7):154.
- Kreider RB, et al. ISSN position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine. *J Int Soc Sports Nutr.* 2017;14:18.
- McArdle WD, Katch FI, Katch VL. *Exercise Physiology: Nutrition, Energy, and Human Performance.*
- Mifflin MD, St Jeor ST, et al. A new predictive equation for resting energy expenditure in healthy individuals. *Am J Clin Nutr.* 1990;51(2):241-247.
- Morton RW, et al. A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains in muscle mass and strength in healthy adults. *Br J Sports Med.* 2018;52(6):376-384.
- Saw AE, Main LC, Gastin PB. Monitoring the athlete training response: subjective self-reported measures trump commonly used objective measures. *Br J Sports Med.* 2016;50(5):281-291.
- Watson NF, et al. Recommended amount of sleep for a healthy adult: a joint consensus statement of the AASM and SRS. *Sleep.* 2015;38(6):843-844.
