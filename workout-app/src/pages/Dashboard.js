import React from 'react';
import { useApp } from '../context/AppContext';
import { analyzeFatigue } from '../utils/progressionEngine';
import { MUSCLE_GROUPS } from '../data/exercises';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

export default function Dashboard() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const { profile, program, workoutHistory, currentWeek } = state;

  if (!program) return <div className="dashboard"><p>No program generated yet.</p></div>;

  const fatigue = analyzeFatigue(workoutHistory, currentWeek);

  // Count workouts this week
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const workoutsThisWeek = workoutHistory.filter(
    w => new Date(w.date) >= weekStart
  ).length;

  // Calculate total workouts
  const totalWorkouts = workoutHistory.length;

  // Get recent PRs
  const getRecentPRs = () => {
    const prs = {};
    for (const workout of workoutHistory) {
      for (const ex of (workout.exercises || [])) {
        for (const set of (ex.sets || [])) {
          const volume = (set.weight || 0) * (set.reps || 0);
          if (!prs[ex.exerciseId] || volume > prs[ex.exerciseId].volume) {
            prs[ex.exerciseId] = {
              name: ex.name,
              weight: set.weight,
              reps: set.reps,
              volume,
              date: workout.date,
            };
          }
        }
      }
    }
    return Object.values(prs).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
  };

  const recentPRs = getRecentPRs();

  const startWorkout = (dayIndex) => {
    dispatch({ type: 'START_WORKOUT', payload: dayIndex });
    navigate('/workout');
  };

  return (
    <div className="dashboard">
      <div className="dash-header">
        <div>
          <h1>Welcome back, {profile?.name || 'Athlete'}</h1>
          <p className="subtitle">{program.name} — Week {currentWeek}</p>
        </div>
        <div className="dash-stats-row">
          <div className="mini-stat">
            <span className="mini-stat-value">{workoutsThisWeek}</span>
            <span className="mini-stat-label">This Week</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-value">{totalWorkouts}</span>
            <span className="mini-stat-label">Total</span>
          </div>
          <div className="mini-stat">
            <span className="mini-stat-value">{program.daysPerWeek}</span>
            <span className="mini-stat-label">Target/Week</span>
          </div>
        </div>
      </div>

      {/* Fatigue Alert */}
      {fatigue.fatigueLevel !== 'low' && (
        <div className={`alert ${fatigue.needsDeload ? 'alert-warning' : 'alert-info'}`}>
          <strong>{fatigue.needsDeload ? 'Deload Recommended' : 'Fatigue Notice'}</strong>
          <p>{fatigue.message}</p>
        </div>
      )}

      {/* Training Days */}
      <section className="section">
        <h2>Training Schedule</h2>
        <div className="day-cards">
          {program.days.map((day, i) => {
            const completed = workoutHistory.filter(
              w => w.dayIndex === i && new Date(w.date) >= weekStart
            ).length > 0;
            return (
              <div key={i} className={`day-card ${completed ? 'completed' : ''}`}>
                <div className="day-card-header">
                  <h3>{day.name}</h3>
                  {completed && <span className="check-badge">Done</span>}
                </div>
                <div className="day-muscles">
                  {day.focus.slice(0, 4).map(m => (
                    <span key={m} className="muscle-tag">{MUSCLE_GROUPS[m]?.name || m}</span>
                  ))}
                  {day.focus.length > 4 && <span className="muscle-tag more">+{day.focus.length - 4}</span>}
                </div>
                <p className="exercise-count">{day.exercises.length} exercises</p>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => startWorkout(i)}
                  disabled={state.activeWorkout != null}
                >
                  {completed ? 'Repeat' : 'Start Workout'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Volume */}
      <section className="section">
        <h2>Weekly Volume Targets</h2>
        <div className="volume-grid">
          {Object.entries(program.weeklyVolume).map(([muscle, vol]) => {
            const pct = Math.min((vol.sets / vol.mrv) * 100, 100);
            const inRange = vol.sets >= vol.mev && vol.sets <= vol.mrv;
            const atMAV = Math.abs(vol.sets - vol.mav) <= 2;
            return (
              <div key={muscle} className="volume-row">
                <span className="volume-muscle">{MUSCLE_GROUPS[muscle]?.name || muscle}</span>
                <div className="volume-bar-container">
                  <div className="volume-bar-bg">
                    <div
                      className={`volume-bar-fill ${atMAV ? 'optimal' : inRange ? 'good' : 'low'}`}
                      style={{ width: `${pct}%` }}
                    />
                    <div className="volume-marker mev" style={{ left: `${(vol.mev / vol.mrv) * 100}%` }} title="MEV" />
                    <div className="volume-marker mav" style={{ left: `${(vol.mav / vol.mrv) * 100}%` }} title="MAV" />
                  </div>
                </div>
                <span className="volume-sets">{vol.sets} sets</span>
              </div>
            );
          })}
        </div>
        <div className="volume-legend">
          <span><span className="legend-dot mev-dot" /> MEV (Minimum)</span>
          <span><span className="legend-dot mav-dot" /> MAV (Optimal)</span>
          <span><span className="legend-dot mrv-dot" /> MRV (Maximum)</span>
        </div>
      </section>

      {/* Recent PRs */}
      {recentPRs.length > 0 && (
        <section className="section">
          <h2>Recent Bests</h2>
          <div className="pr-list">
            {recentPRs.map((pr, i) => (
              <div key={i} className="pr-item">
                <span className="pr-name">{pr.name}</span>
                <span className="pr-detail">{pr.weight} lbs x {pr.reps}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Actions */}
      <section className="section actions-section">
        <button className="btn btn-secondary" onClick={() => navigate('/progress')}>
          View Progress
        </button>
        <button className="btn btn-secondary" onClick={() => navigate('/history')}>
          Workout History
        </button>
        <button className="btn btn-outline" onClick={() => {
          dispatch({ type: 'INCREMENT_WEEK' });
        }}>
          Advance to Week {currentWeek + 1}
        </button>
      </section>
    </div>
  );
}
