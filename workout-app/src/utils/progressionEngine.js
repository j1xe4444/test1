/**
 * Progression & Analysis Engine
 *
 * Implements evidence-based progression models:
 * - Double progression (reps then weight) for hypertrophy
 * - Linear periodization for strength
 * - Auto-regulation via RPE (Rate of Perceived Exertion)
 * - Fatigue management with deload recommendations
 *
 * References:
 * - Zourdos et al. (2016): "Novel Resistance Training-Specific RPE Scale"
 * - Helms et al. (2016): "Application of the Repetition in Reserve-Based
 *   Rating of Perceived Exertion Scale for Resistance Training"
 * - Plotkin et al. (2022): "Progressive overload without progressing load"
 */

import { calculate1RM } from './programGenerator';
import { getExerciseById } from '../data/exercises';

/**
 * Analyze a single exercise's performance across recent sessions
 * Returns progression status and recommendations
 */
export function analyzeExerciseProgression(exerciseId, workoutHistory, currentProgram) {
  // Get last 4 sessions for this exercise
  const sessions = getRecentSessions(exerciseId, workoutHistory, 4);
  if (sessions.length === 0) {
    return { status: 'new', suggestion: 'Start with a conservative weight and focus on technique.' };
  }

  const exercise = getExerciseById(exerciseId);
  const latest = sessions[0];
  const previous = sessions.length > 1 ? sessions[1] : null;

  // Calculate performance metrics
  const latestVolume = calculateSessionVolume(latest);
  const latestE1RM = calculateBestE1RM(latest);
  const latestAvgRPE = calculateAvgRPE(latest);

  const result = {
    exerciseId,
    exerciseName: exercise?.name || exerciseId,
    latestPerformance: {
      volume: latestVolume,
      e1RM: latestE1RM,
      avgRPE: latestAvgRPE,
      date: latest.date,
    },
    trend: 'stable',
    suggestion: '',
    suggestedWeight: 0,
    suggestedReps: 0,
    suggestedSets: 0,
  };

  if (!previous) {
    result.suggestion = generateFirstProgressionSuggestion(latest, exercise);
    result.suggestedWeight = latest.sets[0]?.weight || 0;
    result.suggestedReps = latest.sets[0]?.reps || 0;
    result.suggestedSets = latest.sets.length;
    return result;
  }

  const previousE1RM = calculateBestE1RM(previous);

  // Determine trend
  const e1RMChange = previousE1RM > 0 ? ((latestE1RM - previousE1RM) / previousE1RM) * 100 : 0;

  if (e1RMChange > 2) {
    result.trend = 'progressing';
  } else if (e1RMChange < -5) {
    result.trend = 'regressing';
  } else if (Math.abs(e1RMChange) <= 2 && sessions.length >= 3) {
    // Check if stalled over 3+ sessions
    const thirdSession = sessions[2];
    const thirdE1RM = calculateBestE1RM(thirdSession);
    if (Math.abs(((latestE1RM - thirdE1RM) / thirdE1RM) * 100) < 3) {
      result.trend = 'plateau';
    }
  }

  // Generate suggestions based on trend and RPE
  result.suggestion = generateProgressionSuggestion(result, latest, exercise, sessions);

  // Calculate suggested parameters for next session
  const nextParams = calculateNextSession(latest, result.trend, exercise);
  result.suggestedWeight = nextParams.weight;
  result.suggestedReps = nextParams.reps;
  result.suggestedSets = nextParams.sets;

  return result;
}

/**
 * Get recent workout sessions for a specific exercise
 */
function getRecentSessions(exerciseId, workoutHistory, count) {
  if (!workoutHistory || !Array.isArray(workoutHistory)) return [];

  return workoutHistory
    .filter(w => w.exercises?.some(e => e.exerciseId === exerciseId))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, count)
    .map(w => ({
      date: w.date,
      sets: w.exercises.find(e => e.exerciseId === exerciseId)?.sets || [],
    }));
}

/**
 * Calculate total volume load (sets x reps x weight) for a session
 */
function calculateSessionVolume(session) {
  return session.sets.reduce((total, set) => {
    return total + (set.weight || 0) * (set.reps || 0);
  }, 0);
}

/**
 * Calculate best estimated 1RM from a session's sets
 */
function calculateBestE1RM(session) {
  return Math.max(
    ...session.sets.map(set => calculate1RM(set.weight || 0, set.reps || 0)),
    0
  );
}

/**
 * Calculate average RPE for a session
 */
function calculateAvgRPE(session) {
  const rpeSets = session.sets.filter(s => s.rpe != null);
  if (rpeSets.length === 0) return null;
  return rpeSets.reduce((sum, s) => sum + s.rpe, 0) / rpeSets.length;
}

/**
 * Generate suggestion for first repeat of an exercise
 */
function generateFirstProgressionSuggestion(session, exercise) {
  const avgRPE = calculateAvgRPE(session);
  if (avgRPE !== null) {
    if (avgRPE < 6) {
      return 'Weight felt very light. Increase weight by 5-10% next session.';
    }
    if (avgRPE > 9) {
      return 'Weight was very challenging. Reduce weight by 5% and focus on quality reps.';
    }
  }
  return 'Good first session logged. Maintain this weight and aim to add reps next time.';
}

/**
 * Double Progression Model:
 * 1. Hit top of rep range for all sets → increase weight
 * 2. Can't hit bottom of rep range → decrease weight
 * 3. Otherwise → try to add reps
 */
function calculateNextSession(currentSession, trend, exercise) {
  const sets = currentSession.sets;
  if (sets.length === 0) return { weight: 0, reps: 0, sets: 3 };

  const currentWeight = sets[0].weight || 0;
  const avgReps = Math.round(sets.reduce((s, set) => s + (set.reps || 0), 0) / sets.length);
  const repRange = exercise?.repRangeHypertrophy || [8, 12];
  const avgRPE = calculateAvgRPE(currentSession);

  let nextWeight = currentWeight;
  let nextReps = avgReps;
  let nextSets = sets.length;

  if (trend === 'progressing') {
    // Check if at top of rep range - increase weight
    if (avgReps >= repRange[1]) {
      // Increase weight by ~5% for compounds, ~2.5-5% for isolations
      const increment = exercise?.category === 'compound' ? 0.05 : 0.05;
      nextWeight = Math.round((currentWeight * (1 + increment)) / 2.5) * 2.5;
      nextReps = repRange[0]; // Reset to bottom of range
    } else {
      nextReps = Math.min(avgReps + 1, repRange[1]);
    }
  } else if (trend === 'plateau') {
    // Try adding a set if below 5 sets
    if (nextSets < 5) {
      nextSets += 1;
    } else {
      // Small weight increase, drop reps
      nextWeight = Math.round((currentWeight * 1.025) / 2.5) * 2.5;
      nextReps = repRange[0];
    }
  } else if (trend === 'regressing') {
    // RPE-based adjustment
    if (avgRPE && avgRPE > 9.5) {
      nextWeight = Math.round((currentWeight * 0.9) / 2.5) * 2.5;
      nextReps = repRange[0] + 1;
    } else {
      nextWeight = Math.round((currentWeight * 0.95) / 2.5) * 2.5;
    }
  } else {
    // Stable - double progression
    if (avgReps >= repRange[1]) {
      nextWeight = Math.round((currentWeight * 1.05) / 2.5) * 2.5;
      nextReps = repRange[0];
    } else {
      nextReps = Math.min(avgReps + 1, repRange[1]);
    }
  }

  return {
    weight: Math.max(nextWeight, 0),
    reps: nextReps,
    sets: nextSets,
  };
}

/**
 * Generate detailed suggestion text
 */
function generateProgressionSuggestion(result, latest, exercise, sessions) {
  const avgRPE = result.latestPerformance.avgRPE;
  const repRange = exercise?.repRangeHypertrophy || [8, 12];

  switch (result.trend) {
    case 'progressing':
      if (latest.sets.every(s => (s.reps || 0) >= repRange[1])) {
        return `Great progress! You hit the top of your rep range (${repRange[1]}) on all sets. ` +
          `Increase weight by ~5% next session (→${result.suggestedWeight} lbs) and aim for ${repRange[0]} reps.`;
      }
      return `You're progressing well. Try to add 1 rep per set next session (aim for ${result.suggestedReps} reps at ${result.suggestedWeight} lbs).`;

    case 'plateau':
      if (sessions.length >= 3) {
        return `Performance has plateaued over the last 3 sessions. ` +
          (result.suggestedSets > latest.sets.length
            ? `Try adding 1 more set (${result.suggestedSets} total) at the same weight to break through.`
            : `Consider a small weight increase to ${result.suggestedWeight} lbs with ${result.suggestedReps} reps, or try a variation of this exercise.`);
      }
      return 'Performance is stable. Continue progressing with current parameters.';

    case 'regressing':
      if (avgRPE && avgRPE > 9) {
        return `Performance declined and RPE is very high (${avgRPE.toFixed(1)}). ` +
          `Consider a deload: reduce weight to ${result.suggestedWeight} lbs and focus on quality reps. ` +
          `You may be accumulating too much fatigue.`;
      }
      return `Performance has declined slightly. Reduce weight to ${result.suggestedWeight} lbs ` +
        `and aim for ${result.suggestedReps} reps. Ensure adequate recovery (sleep, nutrition).`;

    default:
      return `Maintain current approach. Target ${result.suggestedReps} reps at ${result.suggestedWeight} lbs.`;
  }
}

/**
 * Analyze overall fatigue and determine if a deload is needed
 * Based on SRA (Stimulus-Recovery-Adaptation) principles
 */
export function analyzeFatigue(workoutHistory, programWeek) {
  if (!workoutHistory || workoutHistory.length < 5) {
    return { needsDeload: false, fatigueLevel: 'low', message: 'Not enough data to assess fatigue.' };
  }

  // Get last 2 weeks of workouts
  const twoWeeksAgo = new Date();
  twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

  const recentWorkouts = workoutHistory.filter(w => new Date(w.date) >= twoWeeksAgo);

  // Check for signs of overreaching
  let rpeSum = 0;
  let rpeCount = 0;

  for (const workout of recentWorkouts) {
    for (const exercise of (workout.exercises || [])) {
      for (const set of (exercise.sets || [])) {
        if (set.rpe != null) {
          rpeSum += set.rpe;
          rpeCount++;
        }
      }
    }
  }

  const avgRPE = rpeCount > 0 ? rpeSum / rpeCount : 7;

  // Check mesocycle week - deload every 4-6 weeks
  const mesoWeek = programWeek || 1;

  if (avgRPE >= 9.0 || mesoWeek >= 5) {
    return {
      needsDeload: true,
      fatigueLevel: 'high',
      message: avgRPE >= 9
        ? `Average RPE is ${avgRPE.toFixed(1)} - fatigue is accumulating. ` +
          `Recommended: deload week with 50% volume at ~60% intensity.`
        : `You've completed ${mesoWeek} weeks of progressive overload. ` +
          `Time for a programmed deload to resensitize and recover.`,
    };
  }

  if (avgRPE >= 8.5) {
    return {
      needsDeload: false,
      fatigueLevel: 'moderate',
      message: `Fatigue is building (avg RPE: ${avgRPE.toFixed(1)}). ` +
        `Consider reducing volume slightly or prioritizing recovery.`,
    };
  }

  return {
    needsDeload: false,
    fatigueLevel: 'low',
    message: 'Fatigue levels are manageable. Continue with current program.',
  };
}

/**
 * Generate daily workout analysis summary
 */
export function generateDailyAnalysis(todayWorkout, workoutHistory) {
  if (!todayWorkout || !todayWorkout.exercises) {
    return { exercises: [], overallSummary: 'No workout data to analyze.' };
  }

  const exerciseAnalyses = todayWorkout.exercises.map(ex => {
    return analyzeExerciseProgression(ex.exerciseId, workoutHistory);
  });

  // Calculate total volume
  const totalVolume = todayWorkout.exercises.reduce((total, ex) => {
    return total + ex.sets.reduce((s, set) => s + (set.weight || 0) * (set.reps || 0), 0);
  }, 0);

  const totalSets = todayWorkout.exercises.reduce((total, ex) => {
    return total + (ex.sets?.length || 0);
  }, 0);

  // Overall session RPE
  let totalRPE = 0;
  let rpeCount = 0;
  for (const ex of todayWorkout.exercises) {
    for (const set of (ex.sets || [])) {
      if (set.rpe != null) {
        totalRPE += set.rpe;
        rpeCount++;
      }
    }
  }

  const overallSummary = `Session complete: ${totalSets} sets, ` +
    `${Math.round(totalVolume).toLocaleString()} lbs total volume` +
    (rpeCount > 0 ? `, avg RPE ${(totalRPE / rpeCount).toFixed(1)}` : '') + '.';

  return {
    exercises: exerciseAnalyses,
    totalVolume,
    totalSets,
    avgRPE: rpeCount > 0 ? totalRPE / rpeCount : null,
    overallSummary,
  };
}
