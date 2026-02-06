/**
 * Evidence-Based Program Generator
 *
 * References:
 * - Schoenfeld et al. (2016): "Effects of Resistance Training Frequency on
 *   Measures of Muscle Hypertrophy" - 2x/week > 1x/week for hypertrophy
 * - Schoenfeld et al. (2017): "Dose-response relationship between weekly
 *   resistance training volume and increases in muscle mass" - 10+ sets/week
 * - Helms et al. (2014): "Evidence-based recommendations for natural bodybuilding"
 * - NSCA guidelines for strength training periodization
 * - Israetel, Hoffmann, Smith: "Scientific Principles of Hypertrophy Training"
 */

import { MUSCLE_GROUPS, EXERCISES } from '../data/exercises';

// Split templates based on frequency
const SPLIT_TEMPLATES = {
  // 3 days/week
  3: {
    fullBody: {
      name: 'Full Body (3x/week)',
      days: [
        { name: 'Full Body A', focus: ['quads', 'chest', 'back', 'shoulders', 'biceps', 'triceps', 'abs'] },
        { name: 'Full Body B', focus: ['hamstrings', 'glutes', 'chest', 'back', 'shoulders', 'biceps', 'triceps'] },
        { name: 'Full Body C', focus: ['quads', 'chest', 'back', 'shoulders', 'calves', 'abs', 'biceps', 'triceps'] },
      ],
      description: 'Optimal for beginners. Each muscle hit 2-3x/week with lower per-session volume.',
    },
  },
  // 4 days/week
  4: {
    upperLower: {
      name: 'Upper/Lower (4x/week)',
      days: [
        { name: 'Upper A (Strength)', focus: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
        { name: 'Lower A (Strength)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
        { name: 'Upper B (Hypertrophy)', focus: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
        { name: 'Lower B (Hypertrophy)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
      ],
      description: 'Great balance of frequency and volume. Each muscle hit 2x/week.',
    },
  },
  // 5 days/week
  5: {
    upperLowerPPL: {
      name: 'Upper/Lower + Push/Pull/Legs (5x/week)',
      days: [
        { name: 'Upper (Strength)', focus: ['chest', 'back', 'shoulders', 'biceps', 'triceps'] },
        { name: 'Lower (Strength)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
        { name: 'Push (Hypertrophy)', focus: ['chest', 'shoulders', 'triceps'] },
        { name: 'Pull (Hypertrophy)', focus: ['back', 'biceps', 'traps', 'forearms'] },
        { name: 'Legs (Hypertrophy)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
      ],
      description: 'High frequency with dedicated hypertrophy and strength days.',
    },
  },
  // 6 days/week
  6: {
    ppl: {
      name: 'Push/Pull/Legs (6x/week)',
      days: [
        { name: 'Push A (Strength)', focus: ['chest', 'shoulders', 'triceps'] },
        { name: 'Pull A (Strength)', focus: ['back', 'biceps', 'traps', 'forearms'] },
        { name: 'Legs A (Strength)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
        { name: 'Push B (Hypertrophy)', focus: ['chest', 'shoulders', 'triceps'] },
        { name: 'Pull B (Hypertrophy)', focus: ['back', 'biceps', 'traps', 'forearms'] },
        { name: 'Legs B (Hypertrophy)', focus: ['quads', 'hamstrings', 'glutes', 'calves', 'abs'] },
      ],
      description: 'Maximum frequency for advanced lifters. Every muscle 2x/week with high volume.',
    },
  },
};

/**
 * Determine training experience level
 * Based on Rippetoe & Kilgore classification
 */
export function getTrainingLevel(profile) {
  const years = profile.trainingYears || 0;
  if (years < 1) return 'beginner';
  if (years < 3) return 'intermediate';
  if (years < 6) return 'advanced';
  return 'elite';
}

/**
 * Calculate estimated 1RM from weight and reps using Epley formula
 * Epley (1985) - most accurate for moderate rep ranges
 */
export function calculate1RM(weight, reps) {
  if (reps === 1) return weight;
  if (reps === 0 || weight === 0) return 0;
  return Math.round(weight * (1 + reps / 30));
}

/**
 * Calculate working weight from 1RM based on target reps and intensity
 * Uses the inverse Epley formula
 */
export function calculateWorkingWeight(oneRM, targetReps, intensityModifier = 1.0) {
  if (!oneRM || oneRM === 0) return 0;
  const weight = (oneRM / (1 + targetReps / 30)) * intensityModifier;
  return Math.round(weight / 2.5) * 2.5; // Round to nearest 2.5
}

/**
 * Determine recommended split based on user profile
 */
function recommendSplit(profile) {
  const level = getTrainingLevel(profile);
  const daysPerWeek = profile.daysPerWeek || 4;

  // Clamp to available templates
  const availableDays = [3, 4, 5, 6];
  const closestDays = availableDays.reduce((prev, curr) =>
    Math.abs(curr - daysPerWeek) < Math.abs(prev - daysPerWeek) ? curr : prev
  );

  const templates = SPLIT_TEMPLATES[closestDays];
  const templateKey = Object.keys(templates)[0];

  // Beginners should use full body or upper/lower
  if (level === 'beginner' && closestDays > 4) {
    return SPLIT_TEMPLATES[4].upperLower;
  }

  return templates[templateKey];
}

/**
 * Calculate per-session volume (sets) based on level and goal
 */
function calculateVolume(muscleGroup, level, goal, weeklyFrequency) {
  const mg = MUSCLE_GROUPS[muscleGroup];
  if (!mg) return 3;

  let weeklyTarget;
  if (goal === 'strength') {
    weeklyTarget = mg.mev + Math.round((mg.mav - mg.mev) * 0.5);
  } else if (goal === 'hypertrophy') {
    weeklyTarget = mg.mav;
  } else {
    // balanced
    weeklyTarget = mg.mev + Math.round((mg.mav - mg.mev) * 0.7);
  }

  // Adjust for experience level
  const levelMultiplier = {
    beginner: 0.6,
    intermediate: 0.85,
    advanced: 1.0,
    elite: 1.1,
  };

  weeklyTarget = Math.round(weeklyTarget * (levelMultiplier[level] || 1.0));

  // Distribute across sessions
  const perSession = Math.max(2, Math.round(weeklyTarget / weeklyFrequency));
  return Math.min(perSession, 6); // Cap at 6 direct sets per muscle per session
}

/**
 * Select exercises for a given day based on focus muscles and goal
 */
function selectExercises(day, goal, level, profile) {
  const selected = [];
  const focusMuscles = day.focus;
  const isStrengthDay = day.name.toLowerCase().includes('strength');

  for (const muscle of focusMuscles) {
    const exercises = EXERCISES.filter(e => e.primaryMuscles.includes(muscle));
    if (exercises.length === 0) continue;

    // Pick compound first for main muscles, then isolations
    const compounds = exercises.filter(e => e.category === 'compound');
    const isolations = exercises.filter(e => e.category === 'isolation');

    // For strength days or primary muscles, lead with compound
    const frequency = focusMuscles.filter(m => m === muscle).length || 1;
    const setsNeeded = calculateVolume(muscle, level, goal, frequency < 2 ? 2 : frequency);

    let setsRemaining = setsNeeded;
    const muscleExercises = [];

    // Sort by SFR (stimulus-to-fatigue ratio) for hypertrophy,
    // by main lift status for strength
    if (isStrengthDay || goal === 'strength') {
      const mainLift = compounds.find(e => e.isMainLift);
      if (mainLift) {
        const sets = Math.min(setsRemaining, goal === 'strength' ? 4 : 3);
        const repRange = mainLift.repRangeStrength || mainLift.repRangeHypertrophy;
        muscleExercises.push({
          exerciseId: mainLift.id,
          name: mainLift.name,
          sets,
          reps: repRange[0] + '-' + repRange[1],
          targetReps: Math.round((repRange[0] + repRange[1]) / 2),
          rpe: goal === 'strength' ? 8 : 7,
          weight: calculateWorkingWeight(
            profile.maxes?.[mainLift.id] || 0,
            Math.round((repRange[0] + repRange[1]) / 2),
            isStrengthDay ? 1.0 : 0.85
          ),
          muscle,
        });
        setsRemaining -= sets;
      }
    }

    // Fill remaining with higher SFR exercises
    const remaining = [...compounds.filter(e => !e.isMainLift), ...isolations]
      .sort((a, b) => (b.sfr || 1) - (a.sfr || 1));

    for (const ex of remaining) {
      if (setsRemaining <= 0) break;
      // Avoid duplicate exercises
      if (muscleExercises.some(me => me.exerciseId === ex.id)) continue;

      const sets = Math.min(setsRemaining, 3);
      const repRange = ex.repRangeHypertrophy || [8, 12];
      muscleExercises.push({
        exerciseId: ex.id,
        name: ex.name,
        sets,
        reps: repRange[0] + '-' + repRange[1],
        targetReps: Math.round((repRange[0] + repRange[1]) / 2),
        rpe: 7.5,
        weight: calculateWorkingWeight(
          profile.maxes?.[ex.id] || 0,
          Math.round((repRange[0] + repRange[1]) / 2),
          0.85
        ),
        muscle,
      });
      setsRemaining -= sets;
    }

    selected.push(...muscleExercises);
  }

  // Deduplicate exercises that appear for multiple muscles
  const deduped = [];
  const seen = new Set();
  for (const ex of selected) {
    if (!seen.has(ex.exerciseId)) {
      seen.add(ex.exerciseId);
      deduped.push(ex);
    }
  }

  return deduped;
}

/**
 * Generate a complete training program
 */
export function generateProgram(profile) {
  const level = getTrainingLevel(profile);
  const goal = profile.goal || 'hypertrophy';
  const split = recommendSplit(profile);

  const program = {
    name: split.name,
    description: split.description,
    level,
    goal,
    daysPerWeek: split.days.length,
    mesoLength: level === 'beginner' ? 6 : level === 'intermediate' ? 5 : 4, // weeks
    days: split.days.map(day => ({
      ...day,
      exercises: selectExercises(day, goal, level, profile),
    })),
    weeklyVolume: {},
    createdAt: new Date().toISOString(),
  };

  // Calculate weekly volume per muscle group
  for (const muscle of Object.keys(MUSCLE_GROUPS)) {
    let totalSets = 0;
    for (const day of program.days) {
      for (const ex of day.exercises) {
        const exercise = EXERCISES.find(e => e.id === ex.exerciseId);
        if (exercise && exercise.primaryMuscles.includes(muscle)) {
          totalSets += ex.sets;
        }
      }
    }
    if (totalSets > 0) {
      program.weeklyVolume[muscle] = {
        sets: totalSets,
        mev: MUSCLE_GROUPS[muscle].mev,
        mav: MUSCLE_GROUPS[muscle].mav,
        mrv: MUSCLE_GROUPS[muscle].mrv,
      };
    }
  }

  return program;
}

export { SPLIT_TEMPLATES };
