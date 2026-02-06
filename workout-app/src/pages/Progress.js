import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { calculate1RM } from '../utils/programGenerator';
import { EXERCISES } from '../data/exercises';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, BarChart, Bar, Legend
} from 'recharts';
import './Progress.css';

export default function Progress() {
  const { state } = useApp();
  const navigate = useNavigate();
  const { workoutHistory } = state;
  const [selectedExercise, setSelectedExercise] = useState('');
  const [chartType, setChartType] = useState('e1rm');

  // Get all exercises that have been logged
  const loggedExercises = useMemo(() => {
    const exerciseIds = new Set();
    for (const workout of workoutHistory) {
      for (const ex of (workout.exercises || [])) {
        exerciseIds.add(ex.exerciseId);
      }
    }
    return Array.from(exerciseIds).map(id => {
      const exercise = EXERCISES.find(e => e.id === id);
      return { id, name: exercise?.name || id };
    });
  }, [workoutHistory]);

  // Set default selected exercise
  React.useEffect(() => {
    if (loggedExercises.length > 0 && !selectedExercise) {
      setSelectedExercise(loggedExercises[0].id);
    }
  }, [loggedExercises, selectedExercise]);

  // Build chart data for selected exercise
  const chartData = useMemo(() => {
    if (!selectedExercise) return [];
    return workoutHistory
      .filter(w => w.exercises?.some(e => e.exerciseId === selectedExercise))
      .map(w => {
        const ex = w.exercises.find(e => e.exerciseId === selectedExercise);
        const sets = ex?.sets || [];
        const bestWeight = Math.max(...sets.map(s => s.weight || 0), 0);
        const bestReps = Math.max(...sets.map(s => s.reps || 0), 0);
        const bestE1RM = Math.max(...sets.map(s => calculate1RM(s.weight || 0, s.reps || 0)), 0);
        const totalVolume = sets.reduce((sum, s) => sum + (s.weight || 0) * (s.reps || 0), 0);
        const avgRPE = sets.filter(s => s.rpe).length > 0
          ? sets.filter(s => s.rpe).reduce((sum, s) => sum + s.rpe, 0) / sets.filter(s => s.rpe).length
          : null;

        return {
          date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          weight: bestWeight,
          reps: bestReps,
          e1RM: bestE1RM,
          volume: totalVolume,
          rpe: avgRPE ? Number(avgRPE.toFixed(1)) : null,
          sets: sets.length,
        };
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [selectedExercise, workoutHistory]);

  // Volume per muscle group over time
  const volumeData = useMemo(() => {
    const weeklyData = {};
    for (const workout of workoutHistory) {
      const weekKey = getWeekKey(new Date(workout.date));
      if (!weeklyData[weekKey]) weeklyData[weekKey] = {};

      for (const ex of (workout.exercises || [])) {
        const exercise = EXERCISES.find(e => e.id === ex.exerciseId);
        if (!exercise) continue;
        for (const muscle of exercise.primaryMuscles) {
          weeklyData[weekKey][muscle] = (weeklyData[weekKey][muscle] || 0) + (ex.sets?.length || 0);
        }
      }
    }
    return Object.entries(weeklyData)
      .map(([week, muscles]) => ({ week, ...muscles }))
      .sort((a, b) => a.week.localeCompare(b.week));
  }, [workoutHistory]);

  if (workoutHistory.length === 0) {
    return (
      <div className="progress-page">
        <h1>Progress Tracking</h1>
        <div className="empty-state">
          <p>Complete some workouts to start tracking your progress.</p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="progress-page">
      <h1>Progress Tracking</h1>

      {/* Exercise Selector */}
      <div className="controls-row">
        <div className="control-group">
          <label>Exercise</label>
          <select
            value={selectedExercise}
            onChange={e => setSelectedExercise(e.target.value)}
          >
            {loggedExercises.map(ex => (
              <option key={ex.id} value={ex.id}>{ex.name}</option>
            ))}
          </select>
        </div>
        <div className="control-group">
          <label>Metric</label>
          <div className="toggle-group">
            {[
              { key: 'e1rm', label: 'Est. 1RM' },
              { key: 'volume', label: 'Volume' },
              { key: 'weight', label: 'Weight' },
            ].map(opt => (
              <button
                key={opt.key}
                className={`toggle-btn ${chartType === opt.key ? 'active' : ''}`}
                onClick={() => setChartType(opt.key)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Chart */}
      {chartData.length > 0 && (
        <div className="chart-container">
          <h2>
            {loggedExercises.find(e => e.id === selectedExercise)?.name || 'Exercise'} —{' '}
            {chartType === 'e1rm' ? 'Estimated 1RM' : chartType === 'volume' ? 'Total Volume' : 'Best Weight'}
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
              <Line
                type="monotone"
                dataKey={chartType}
                stroke="var(--primary)"
                strokeWidth={2}
                dot={{ fill: 'var(--primary)', r: 4 }}
                activeDot={{ r: 6 }}
              />
              {chartType === 'e1rm' && (
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="var(--text-secondary)"
                  strokeWidth={1}
                  strokeDasharray="5 5"
                  dot={false}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* RPE Trend */}
      {chartData.some(d => d.rpe !== null) && (
        <div className="chart-container">
          <h2>RPE Trend</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={chartData.filter(d => d.rpe !== null)}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[5, 10]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="rpe"
                stroke="#ef5350"
                strokeWidth={2}
                dot={{ fill: '#ef5350', r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Weekly Volume by Muscle */}
      {volumeData.length > 0 && (
        <div className="chart-container">
          <h2>Weekly Volume by Muscle Group (Sets)</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={volumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="chest" fill="#6366f1" stackId="a" />
              <Bar dataKey="back" fill="#10b981" stackId="a" />
              <Bar dataKey="quads" fill="#f59e0b" stackId="a" />
              <Bar dataKey="hamstrings" fill="#ef4444" stackId="a" />
              <Bar dataKey="shoulders" fill="#8b5cf6" stackId="a" />
              <Bar dataKey="biceps" fill="#06b6d4" stackId="a" />
              <Bar dataKey="triceps" fill="#ec4899" stackId="a" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="progress-actions">
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}

function getWeekKey(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split('T')[0];
}
