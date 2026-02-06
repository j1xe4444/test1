import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { analyzeExerciseProgression } from '../utils/progressionEngine';
import './Workout.css';

export default function Workout() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const { activeWorkout, workoutHistory } = state;

  const [expandedExercise, setExpandedExercise] = useState(0);
  const [setInputs, setSetInputs] = useState({});
  const [showAnalysis, setShowAnalysis] = useState(null);

  useEffect(() => {
    if (!activeWorkout) navigate('/');
  }, [activeWorkout, navigate]);

  if (!activeWorkout) return null;

  const updateInput = (exIdx, field, value) => {
    setSetInputs(prev => ({
      ...prev,
      [exIdx]: { ...prev[exIdx], [field]: value },
    }));
  };

  const addSet = (exIdx) => {
    const input = setInputs[exIdx] || {};
    const weight = Number(input.weight) || 0;
    const reps = Number(input.reps) || 0;
    const rpe = input.rpe ? Number(input.rpe) : null;

    if (reps === 0) return;

    dispatch({
      type: 'ADD_SET',
      payload: {
        exerciseIndex: exIdx,
        set: { weight, reps, rpe, timestamp: new Date().toISOString() },
      },
    });

    // Keep weight for next set, clear reps
    setSetInputs(prev => ({
      ...prev,
      [exIdx]: { weight: input.weight, reps: '', rpe: '' },
    }));
  };

  const removeSet = (exIdx, setIdx) => {
    dispatch({ type: 'REMOVE_SET', payload: { exerciseIndex: exIdx, setIndex: setIdx } });
  };

  const completeWorkout = () => {
    dispatch({ type: 'COMPLETE_WORKOUT' });
    navigate('/analysis');
  };

  const cancelWorkout = () => {
    if (window.confirm('Are you sure you want to cancel this workout? Logged sets will be lost.')) {
      dispatch({ type: 'CANCEL_WORKOUT' });
      navigate('/');
    }
  };

  const getProgression = (exerciseId) => {
    return analyzeExerciseProgression(exerciseId, workoutHistory);
  };

  const totalSetsLogged = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.length, 0
  );

  const totalVolumeLogged = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce((s, set) => s + (set.weight || 0) * (set.reps || 0), 0), 0
  );

  return (
    <div className="workout-page">
      <div className="workout-header">
        <div>
          <h1>{activeWorkout.dayName}</h1>
          <p className="workout-date">
            {new Date(activeWorkout.date).toLocaleDateString('en-US', {
              weekday: 'long', month: 'short', day: 'numeric',
            })}
          </p>
        </div>
        <div className="workout-summary">
          <span>{totalSetsLogged} sets</span>
          <span>{totalVolumeLogged.toLocaleString()} lbs</span>
        </div>
      </div>

      <div className="exercises-list">
        {activeWorkout.exercises.map((exercise, exIdx) => {
          const isExpanded = expandedExercise === exIdx;
          const input = setInputs[exIdx] || {};
          const setsComplete = exercise.sets.length;
          const targetSets = exercise.targetSets;

          return (
            <div key={exIdx} className={`exercise-card ${isExpanded ? 'expanded' : ''}`}>
              <div
                className="exercise-card-header"
                onClick={() => setExpandedExercise(isExpanded ? -1 : exIdx)}
              >
                <div className="exercise-info">
                  <h3>{exercise.name}</h3>
                  <span className="exercise-target">
                    Target: {targetSets} x {exercise.targetReps}
                    {exercise.targetWeight > 0 ? ` @ ${exercise.targetWeight} lbs` : ''}
                    {exercise.targetRPE ? ` RPE ${exercise.targetRPE}` : ''}
                  </span>
                </div>
                <div className="set-progress">
                  <span className={`set-count ${setsComplete >= targetSets ? 'complete' : ''}`}>
                    {setsComplete}/{targetSets}
                  </span>
                </div>
              </div>

              {isExpanded && (
                <div className="exercise-card-body">
                  {/* Previous performance hint */}
                  {workoutHistory.length > 0 && (
                    <button
                      className="btn-link suggestion-toggle"
                      onClick={() => setShowAnalysis(showAnalysis === exIdx ? null : exIdx)}
                    >
                      {showAnalysis === exIdx ? 'Hide' : 'Show'} progression analysis
                    </button>
                  )}

                  {showAnalysis === exIdx && (
                    <div className="analysis-box">
                      {(() => {
                        const prog = getProgression(exercise.exerciseId);
                        return (
                          <>
                            <div className={`trend-badge trend-${prog.trend}`}>
                              {prog.trend}
                            </div>
                            <p>{prog.suggestion}</p>
                            {prog.suggestedWeight > 0 && (
                              <p className="suggestion-params">
                                Suggested: {prog.suggestedSets} x {prog.suggestedReps} @ {prog.suggestedWeight} lbs
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}

                  {/* Logged sets */}
                  {exercise.sets.length > 0 && (
                    <div className="logged-sets">
                      <div className="sets-header">
                        <span>Set</span>
                        <span>Weight</span>
                        <span>Reps</span>
                        <span>RPE</span>
                        <span></span>
                      </div>
                      {exercise.sets.map((set, setIdx) => (
                        <div key={setIdx} className="set-row">
                          <span className="set-number">{setIdx + 1}</span>
                          <span>{set.weight} lbs</span>
                          <span>{set.reps}</span>
                          <span>{set.rpe || '—'}</span>
                          <button
                            className="btn-icon"
                            onClick={() => removeSet(exIdx, setIdx)}
                            title="Remove set"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add set form */}
                  <div className="add-set-form">
                    <div className="set-input-row">
                      <div className="set-input">
                        <label>Weight (lbs)</label>
                        <input
                          type="number"
                          value={input.weight || ''}
                          onChange={e => updateInput(exIdx, 'weight', e.target.value)}
                          placeholder={exercise.targetWeight > 0 ? String(exercise.targetWeight) : '0'}
                        />
                      </div>
                      <div className="set-input">
                        <label>Reps</label>
                        <input
                          type="number"
                          value={input.reps || ''}
                          onChange={e => updateInput(exIdx, 'reps', e.target.value)}
                          placeholder={exercise.targetReps?.split('-')?.[1] || '10'}
                          onKeyDown={e => { if (e.key === 'Enter') addSet(exIdx); }}
                        />
                      </div>
                      <div className="set-input">
                        <label>RPE</label>
                        <input
                          type="number"
                          value={input.rpe || ''}
                          onChange={e => updateInput(exIdx, 'rpe', e.target.value)}
                          placeholder="7-10"
                          min="1" max="10" step="0.5"
                        />
                      </div>
                    </div>
                    <button
                      className="btn btn-primary btn-add-set"
                      onClick={() => addSet(exIdx)}
                    >
                      Log Set
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="workout-actions">
        <button className="btn btn-secondary" onClick={cancelWorkout}>
          Cancel
        </button>
        <button
          className="btn btn-primary btn-finish"
          onClick={completeWorkout}
          disabled={totalSetsLogged === 0}
        >
          Complete Workout
        </button>
      </div>
    </div>
  );
}
