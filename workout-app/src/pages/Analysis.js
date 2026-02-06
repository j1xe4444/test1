import React, { useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { generateDailyAnalysis, analyzeFatigue } from '../utils/progressionEngine';
import './Analysis.css';

export default function Analysis() {
  const { state } = useApp();
  const navigate = useNavigate();
  const { workoutHistory, currentWeek } = state;

  const lastWorkout = workoutHistory[workoutHistory.length - 1];

  const analysis = useMemo(() => {
    if (!lastWorkout) return null;
    return generateDailyAnalysis(lastWorkout, workoutHistory.slice(0, -1));
  }, [lastWorkout, workoutHistory]);

  const fatigue = useMemo(() => {
    return analyzeFatigue(workoutHistory, currentWeek);
  }, [workoutHistory, currentWeek]);

  if (!lastWorkout || !analysis) {
    return (
      <div className="analysis-page">
        <h1>Workout Analysis</h1>
        <p>Complete a workout to see your analysis.</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Go to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="analysis-page">
      <div className="analysis-header">
        <h1>Workout Analysis</h1>
        <p className="analysis-date">
          {lastWorkout.dayName} — {new Date(lastWorkout.date).toLocaleDateString('en-US', {
            weekday: 'long', month: 'short', day: 'numeric',
          })}
        </p>
      </div>

      {/* Session Summary */}
      <div className="summary-card">
        <h2>Session Summary</h2>
        <p>{analysis.overallSummary}</p>
        <div className="summary-stats">
          <div className="stat">
            <span className="stat-value">{analysis.totalSets}</span>
            <span className="stat-label">Total Sets</span>
          </div>
          <div className="stat">
            <span className="stat-value">{Math.round(analysis.totalVolume).toLocaleString()}</span>
            <span className="stat-label">Volume (lbs)</span>
          </div>
          {analysis.avgRPE && (
            <div className="stat">
              <span className="stat-value">{analysis.avgRPE.toFixed(1)}</span>
              <span className="stat-label">Avg RPE</span>
            </div>
          )}
        </div>
      </div>

      {/* Fatigue Status */}
      <div className={`fatigue-card fatigue-${fatigue.fatigueLevel}`}>
        <h3>Fatigue Status: {fatigue.fatigueLevel.charAt(0).toUpperCase() + fatigue.fatigueLevel.slice(1)}</h3>
        <p>{fatigue.message}</p>
        {fatigue.needsDeload && (
          <div className="deload-info">
            <strong>Deload Protocol:</strong>
            <ul>
              <li>Reduce volume by 50% (halve the number of sets)</li>
              <li>Reduce intensity to ~60% of working weight</li>
              <li>Maintain movement patterns and frequency</li>
              <li>Focus on recovery: sleep 7-9 hours, increase protein intake</li>
            </ul>
          </div>
        )}
      </div>

      {/* Per-Exercise Analysis */}
      <div className="exercise-analyses">
        <h2>Exercise Breakdown</h2>
        {analysis.exercises.map((ex, i) => (
          <div key={i} className="ex-analysis-card">
            <div className="ex-analysis-header">
              <h3>{ex.exerciseName}</h3>
              <span className={`trend-badge trend-${ex.trend}`}>
                {ex.trend}
              </span>
            </div>
            <p className="ex-suggestion">{ex.suggestion}</p>
            {ex.suggestedWeight > 0 && (
              <div className="next-session-rec">
                <strong>Next Session:</strong>
                <span>{ex.suggestedSets} sets x {ex.suggestedReps} reps @ {ex.suggestedWeight} lbs</span>
              </div>
            )}
            {ex.latestPerformance && (
              <div className="performance-snapshot">
                <span>Volume: {Math.round(ex.latestPerformance.volume).toLocaleString()} lbs</span>
                <span>E1RM: {ex.latestPerformance.e1RM} lbs</span>
                {ex.latestPerformance.avgRPE && (
                  <span>RPE: {ex.latestPerformance.avgRPE.toFixed(1)}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Evidence-Based Tips */}
      <div className="tips-section">
        <h2>Recovery Reminders</h2>
        <div className="tips-grid">
          <div className="tip-card">
            <h4>Protein</h4>
            <p>Consume 1.6-2.2 g/kg body weight daily for optimal muscle protein synthesis (Morton et al., 2018).</p>
          </div>
          <div className="tip-card">
            <h4>Sleep</h4>
            <p>7-9 hours of sleep is critical. Sleep deprivation reduces anabolic hormone levels and impairs recovery (Dattilo et al., 2011).</p>
          </div>
          <div className="tip-card">
            <h4>Recovery</h4>
            <p>Allow 48-72 hours between training the same muscle group for optimal SRA (Stimulus-Recovery-Adaptation) cycle.</p>
          </div>
        </div>
      </div>

      <div className="analysis-actions">
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Back to Dashboard
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/progress')}>
          View Progress Charts
        </button>
      </div>
    </div>
  );
}
