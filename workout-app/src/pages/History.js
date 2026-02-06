import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import './History.css';

export default function History() {
  const { state } = useApp();
  const navigate = useNavigate();
  const { workoutHistory } = state;
  const [expandedWorkout, setExpandedWorkout] = useState(null);

  const sortedHistory = [...workoutHistory].sort(
    (a, b) => new Date(b.date) - new Date(a.date)
  );

  if (workoutHistory.length === 0) {
    return (
      <div className="history-page">
        <h1>Workout History</h1>
        <div className="empty-state">
          <p>No workouts logged yet. Start training!</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <h1>Workout History</h1>
      <p className="history-subtitle">{workoutHistory.length} workouts logged</p>

      <div className="history-list">
        {sortedHistory.map((workout, wIdx) => {
          const isExpanded = expandedWorkout === wIdx;
          const totalSets = workout.exercises.reduce((s, ex) => s + (ex.sets?.length || 0), 0);
          const totalVolume = workout.exercises.reduce(
            (s, ex) => s + (ex.sets || []).reduce((v, set) => v + (set.weight || 0) * (set.reps || 0), 0),
            0
          );

          return (
            <div key={wIdx} className="history-card">
              <div
                className="history-card-header"
                onClick={() => setExpandedWorkout(isExpanded ? null : wIdx)}
              >
                <div>
                  <h3>{workout.dayName}</h3>
                  <span className="history-date">
                    {new Date(workout.date).toLocaleDateString('en-US', {
                      weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="history-stats">
                  <span>{totalSets} sets</span>
                  <span>{Math.round(totalVolume).toLocaleString()} lbs</span>
                  <span className="expand-icon">{isExpanded ? '▲' : '▼'}</span>
                </div>
              </div>
              {isExpanded && (
                <div className="history-card-body">
                  {workout.exercises.map((ex, eIdx) => (
                    <div key={eIdx} className="history-exercise">
                      <h4>{ex.name}</h4>
                      <div className="history-sets">
                        {(ex.sets || []).map((set, sIdx) => (
                          <div key={sIdx} className="history-set">
                            <span className="set-num">Set {sIdx + 1}</span>
                            <span>{set.weight} lbs x {set.reps}</span>
                            {set.rpe && <span className="rpe-tag">RPE {set.rpe}</span>}
                          </div>
                        ))}
                        {(!ex.sets || ex.sets.length === 0) && (
                          <span className="no-sets">No sets logged</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="history-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
