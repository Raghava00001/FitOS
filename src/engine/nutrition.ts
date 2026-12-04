import { BiologicalSex, DietPlan, FitnessGoal, FoodPreference, UserProfile } from "../types";

const mealsByPreference: Record<FoodPreference, string[][]> = {
  vegetarian: [
    ["Greek yogurt bowl", "banana", "oats"],
    ["Paneer wrap", "salad"],
    ["Dal rice", "curd"],
    ["Whey shake", "almonds"]
  ],
  "non-vegetarian": [
    ["Egg + oats breakfast"],
    ["Chicken rice bowl"],
    ["Salmon salad", "fruit"],
    ["Whey shake", "peanut butter toast"]
  ],
  eggetarian: [
    ["Egg + oats breakfast"],
    ["Paneer wrap"],
    ["Dal rice", "curd"],
    ["Whey shake", "fruit"]
  ],
  Indian: [
    ["Poha + curd"],
    ["Dal rice", "salad"],
    ["Paneer wrap", "fruit"],
    ["Curd bowl", "nuts"]
  ],
  "salad-based": [
    ["Greek yogurt bowl"],
    ["Salmon salad"],
    ["Chicken rice bowl", "greens"],
    ["Fruit + whey shake"]
  ],
  "high-protein": [
    ["Egg + oats breakfast"],
    ["Chicken rice bowl"],
    ["Greek yogurt bowl"],
    ["Whey shake", "paneer cubes"]
  ],
  "fat-loss": [
    ["Greek yogurt bowl"],
    ["Egg + oats breakfast"],
    ["Salmon salad"],
    ["Dal + veggie bowl"]
  ],
  "muscle-gain": [
    ["Egg + oats breakfast"],
    ["Chicken rice bowl"],
    ["Paneer wrap"],
    ["Whey shake", "banana"]
  ]
};

// ---- Energy and macro targets ----
// Every number here is a published estimate, not a measurement. Predictive equations are typically
// within about +/-10% for most adults, so the plan tells the user to adjust from their weight trend.

/** Katch-McArdle (McArdle, Katch & Katch, Exercise Physiology): resting energy from lean mass. */
export const katchMcArdleBmr = (weightKg: number, bodyFatPct: number) =>
  370 + 21.6 * weightKg * (1 - bodyFatPct / 100);

/**
 * Mifflin-St Jeor (Mifflin et al., Am J Clin Nutr 1990). Frankenfield et al. (J Am Diet Assoc 2005)
 * found it the most accurate of the common equations for healthy adults when body fat is unknown.
 */
export const mifflinStJeorBmr = (weightKg: number, heightCm: number, ageYears: number, sex: BiologicalSex) =>
  10 * weightKg + 6.25 * heightCm - 5 * ageYears + (sex === "male" ? 5 : -161);

/** The standard activity factors used with these equations: sedentary to extra active. */
export const ACTIVITY_FACTORS = [
  { factor: 1.2, label: "sedentary" },
  { factor: 1.375, label: "lightly active (1-2 training days)" },
  { factor: 1.55, label: "moderately active (3-5 training days)" },
  { factor: 1.725, label: "very active (6-7 training days)" },
  { factor: 1.9, label: "extra active (hard training plus an active job or day)" }
] as const;

/** Picks the tier from training days; a physically active day outside training moves it up one. */
export const activityTier = (profile: Pick<UserProfile, "trainingDaysPerWeek" | "activityLevel">) => {
  const days = profile.trainingDaysPerWeek;
  const base = days <= 0 ? 0 : days <= 2 ? 1 : days <= 5 ? 2 : 3;
  return Math.min(base + (profile.activityLevel === "high" ? 1 : 0), ACTIVITY_FACTORS.length - 1);
};

/**
 * Energy change for each goal, as a share of maintenance so it scales with the person.
 * Deficits of about 10-20% and small surpluses of about 5-10% follow the ranges in Helms et al.
 * (JISSN 2014) and Iraki et al. (Sports 2019); performance goals eat at maintenance.
 */
export const GOAL_ENERGY_CHANGE: Record<FitnessGoal, number> = {
  "fat loss": -0.2,
  "lean body": -0.1,
  bulking: 0.1,
  "strength gain": 0.05,
  bodybuilding: 0.05,
  "Olympic-style fitness": 0,
  "sports-based fitness": 0
};

/**
 * Protein in g per kg. Morton et al. (Br J Sports Med 2018) found gains plateau around 1.6 g/kg,
 * with 2.2 g/kg as the upper bound; higher targets go to deficits to protect lean mass (Helms 2014).
 */
export const PROTEIN_G_PER_KG: Record<FitnessGoal, number> = {
  "fat loss": 2.2,
  "lean body": 2,
  bulking: 1.8,
  "strength gain": 1.8,
  bodybuilding: 2,
  "Olympic-style fitness": 1.8,
  "sports-based fitness": 1.6
};

/** Body weight used for protein. Above BMI 30 it uses the weight at BMI 25, so targets don't overshoot. */
export const proteinReferenceWeight = (weightKg: number, heightCm: number) => {
  const meters = heightCm / 100;
  const bmi = weightKg / (meters * meters);
  return bmi > 30 ? 25 * meters * meters : weightKg;
};

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export const estimateEnergy = (profile: UserProfile) => {
  const basis: string[] = [];
  const bodyFatPct = Math.min(Math.max(profile.bodyFatPct || 0, 3), 60);
  const bodyFatKnown = profile.bodyFatMeasured !== false;
  const canUseMifflin = typeof profile.ageYears === "number" && profile.ageYears > 0 && !!profile.sex;
  const mifflin = canUseMifflin
    ? mifflinStJeorBmr(profile.weightKg, profile.heightCm, profile.ageYears as number, profile.sex as BiologicalSex)
    : null;
  const katch = katchMcArdleBmr(profile.weightKg, bodyFatPct);

  let bmr: number;
  if (mifflin !== null && !bodyFatKnown) {
    bmr = mifflin;
    basis.push("Resting energy: Mifflin-St Jeor equation (weight, height, age, sex), because body fat wasn't measured.");
  } else {
    bmr = katch;
    basis.push(
      bodyFatKnown
        ? `Resting energy: Katch-McArdle equation from your lean mass (${bodyFatPct}% body fat).`
        : `Resting energy: Katch-McArdle with an assumed ${bodyFatPct}% body fat. Add your age and sex, or a measured body fat, for a better estimate.`
    );
    if (mifflin !== null && Math.abs(katch - mifflin) / mifflin > 0.15) {
      basis.push(
        `Check your body fat: it gives ${Math.round(katch)} kcal, but your age, height and weight suggest about ${Math.round(mifflin)} kcal.`
      );
    }
  }

  const tier = ACTIVITY_FACTORS[activityTier(profile)];
  const maintenance = bmr * tier.factor;
  basis.push(`Maintenance: resting energy x ${tier.factor} (${tier.label}).`);
  return { bmr, maintenance, basis };
};

export const generateDietPlan = (profile: UserProfile): DietPlan => {
  const { bmr, maintenance, basis } = estimateEnergy(profile);
  const change = GOAL_ENERGY_CHANGE[profile.primaryGoal] ?? 0;
  // Never plan below resting energy: a deficit that deep costs muscle and is hard to keep up.
  const calories = roundTo(Math.max(maintenance * (1 + change), bmr), 10);
  basis.push(
    change === 0
      ? "Goal: eat at maintenance to fuel performance."
      : `Goal: ${change > 0 ? "+" : ""}${Math.round(change * 100)}% of maintenance for ${profile.primaryGoal}.`
  );

  const referenceWeight = proteinReferenceWeight(profile.weightKg, profile.heightCm);
  const proteinPerKg = PROTEIN_G_PER_KG[profile.primaryGoal] ?? 1.6;
  const protein = Math.round(referenceWeight * proteinPerKg);
  basis.push(
    `Protein: ${proteinPerKg} g per kg${referenceWeight !== profile.weightKg ? ` of a reference weight (${Math.round(referenceWeight)} kg)` : ""} (Morton et al. 2018; Helms et al. 2014).`
  );
  // Fat: 0.8 g/kg, but never under 20% of calories (the lower end of the usual 20-35% range).
  const fats = Math.round(Math.max(referenceWeight * 0.8, (calories * 0.2) / 9));
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4));
  basis.push("Fat at least 20% of calories; carbs fill the rest.");
  basis.push("These are estimates, typically within about 10%. Weigh in weekly and adjust by 100-200 kcal if your 2-3 week trend misses the goal.");

  const mealFoods = mealsByPreference[profile.foodPreference] ?? mealsByPreference["high-protein"];
  const meals = ["Breakfast", "Lunch", "Snack", "Dinner"].map((title, index) => ({
    title,
    foods: mealFoods[index] ?? mealFoods[mealFoods.length - 1]
  }));
  const groceryList = Array.from(new Set(meals.flatMap((meal) => meal.foods))).sort();

  return {
    calories,
    protein,
    carbs,
    fats,
    bmr: Math.round(bmr),
    maintenanceCalories: Math.round(maintenance),
    basis,
    style: profile.foodPreference,
    meals,
    groceryList
  };
};

/**
 * Suggestions limited to supplements with strong evidence for training: protein powder as a
 * convenience, creatine monohydrate (ISSN position stand, Kreider et al. 2017) and caffeine before
 * training (ISSN position stand, Guest et al. 2021). Omega-3 is offered when the diet has no fish.
 */
export const recommendSupplements = (profile: UserProfile) => {
  if (profile.supplementNames.length > 0) return profile.supplementNames;
  const base = ["whey or plant protein (only if food falls short)", "creatine monohydrate"];
  if (profile.foodPreference === "vegetarian" || profile.foodPreference === "eggetarian") {
    base.push("algae omega-3");
  }
  if (
    profile.primaryGoal === "strength gain" ||
    profile.primaryGoal === "sports-based fitness" ||
    profile.primaryGoal === "Olympic-style fitness"
  ) {
    base.push("caffeine before training (optional)");
  }
  return base;
};
