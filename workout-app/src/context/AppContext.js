import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { loadState, saveState } from '../utils/storage';
import { generateProgram } from '../utils/programGenerator';

const AppContext = createContext();

const initialState = {
  // User profile
  profile: null,
  // Current program
  program: null,
  // Workout history (array of completed workouts)
  workoutHistory: [],
  // Current active workout being logged
  activeWorkout: null,
  // Current mesocycle week
  currentWeek: 1,
  // App view state
  hasCompletedOnboarding: false,
};

function appReducer(state, action) {
  switch (action.type) {
    case 'LOAD_STATE':
      return { ...state, ...action.payload };

    case 'SET_PROFILE':
      return { ...state, profile: action.payload, hasCompletedOnboarding: true };

    case 'GENERATE_PROGRAM': {
      const program = generateProgram(state.profile);
      return { ...state, program, currentWeek: 1 };
    }

    case 'START_WORKOUT': {
      const dayIndex = action.payload;
      const day = state.program.days[dayIndex];
      return {
        ...state,
        activeWorkout: {
          dayIndex,
          dayName: day.name,
          date: new Date().toISOString(),
          exercises: day.exercises.map(ex => ({
            exerciseId: ex.exerciseId,
            name: ex.name,
            targetSets: ex.sets,
            targetReps: ex.reps,
            targetWeight: ex.weight,
            targetRPE: ex.rpe,
            muscle: ex.muscle,
            sets: [],
          })),
          completed: false,
        },
      };
    }

    case 'ADD_SET': {
      const { exerciseIndex, set } = action.payload;
      const workout = { ...state.activeWorkout };
      const exercises = [...workout.exercises];
      exercises[exerciseIndex] = {
        ...exercises[exerciseIndex],
        sets: [...exercises[exerciseIndex].sets, set],
      };
      return { ...state, activeWorkout: { ...workout, exercises } };
    }

    case 'REMOVE_SET': {
      const { exerciseIndex: exIdx, setIndex } = action.payload;
      const w = { ...state.activeWorkout };
      const exs = [...w.exercises];
      exs[exIdx] = {
        ...exs[exIdx],
        sets: exs[exIdx].sets.filter((_, i) => i !== setIndex),
      };
      return { ...state, activeWorkout: { ...w, exercises: exs } };
    }

    case 'COMPLETE_WORKOUT': {
      const completedWorkout = {
        ...state.activeWorkout,
        completed: true,
        completedAt: new Date().toISOString(),
      };
      return {
        ...state,
        workoutHistory: [...state.workoutHistory, completedWorkout],
        activeWorkout: null,
      };
    }

    case 'CANCEL_WORKOUT':
      return { ...state, activeWorkout: null };

    case 'INCREMENT_WEEK':
      return { ...state, currentWeek: state.currentWeek + 1 };

    case 'RESET_MESOCYCLE':
      return { ...state, currentWeek: 1 };

    case 'UPDATE_PROGRAM':
      return { ...state, program: action.payload };

    case 'RESET_ALL':
      return { ...initialState };

    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Load persisted state on mount
  useEffect(() => {
    const saved = loadState();
    if (saved) {
      dispatch({ type: 'LOAD_STATE', payload: saved });
    }
  }, []);

  // Save state on every change (debounced)
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (state.hasCompletedOnboarding) {
        saveState(state);
      }
    }, 300);
    return () => clearTimeout(timeout);
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
