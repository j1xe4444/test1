import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MAIN_LIFTS } from '../data/exercises';
import { calculate1RM } from '../utils/programGenerator';
import './Onboarding.css';

const STEPS = ['basics', 'experience', 'maxes', 'goals'];

export default function Onboarding() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState({
    name: '',
    age: '',
    height: '',
    weight: '',
    gender: 'male',
    trainingYears: '',
    daysPerWeek: 4,
    goal: 'hypertrophy',
    maxes: {},
    maxInputs: {},
  });

  const update = (field, value) => setProfile(p => ({ ...p, [field]: value }));

  const updateMax = (exerciseId, field, value) => {
    const inputs = { ...profile.maxInputs, [exerciseId]: { ...profile.maxInputs[exerciseId], [field]: value } };
    const maxes = { ...profile.maxes };
    const inp = inputs[exerciseId];
    if (inp?.weight && inp?.reps) {
      maxes[exerciseId] = calculate1RM(Number(inp.weight), Number(inp.reps));
    }
    setProfile(p => ({ ...p, maxInputs: inputs, maxes }));
  };

  const canProceed = () => {
    switch (STEPS[step]) {
      case 'basics': return profile.name && profile.age && profile.weight;
      case 'experience': return profile.trainingYears !== '';
      case 'maxes': return true; // Optional
      case 'goals': return true;
      default: return true;
    }
  };

  const handleSubmit = () => {
    const finalProfile = {
      ...profile,
      age: Number(profile.age),
      height: Number(profile.height),
      weight: Number(profile.weight),
      trainingYears: Number(profile.trainingYears),
    };
    delete finalProfile.maxInputs;
    dispatch({ type: 'SET_PROFILE', payload: finalProfile });
    dispatch({ type: 'GENERATE_PROGRAM' });
  };

  const renderStep = () => {
    switch (STEPS[step]) {
      case 'basics':
        return (
          <div className="step-content">
            <h2>Let's get to know you</h2>
            <p className="step-description">
              Basic metrics help us calibrate your program's intensity and volume.
            </p>
            <div className="form-group">
              <label>Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={e => update('name', e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Age</label>
                <input
                  type="number"
                  value={profile.age}
                  onChange={e => update('age', e.target.value)}
                  placeholder="25"
                  min="13" max="100"
                />
              </div>
              <div className="form-group">
                <label>Gender</label>
                <select value={profile.gender} onChange={e => update('gender', e.target.value)}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Height (inches)</label>
                <input
                  type="number"
                  value={profile.height}
                  onChange={e => update('height', e.target.value)}
                  placeholder="70"
                  min="48" max="96"
                />
              </div>
              <div className="form-group">
                <label>Body Weight (lbs)</label>
                <input
                  type="number"
                  value={profile.weight}
                  onChange={e => update('weight', e.target.value)}
                  placeholder="180"
                  min="50" max="500"
                />
              </div>
            </div>
          </div>
        );

      case 'experience':
        return (
          <div className="step-content">
            <h2>Training Experience</h2>
            <p className="step-description">
              Your experience level determines starting volume, intensity, and progression rate.
              Research shows beginners respond to lower volume while advanced lifters need more
              stimulus (Rhea et al., 2003).
            </p>
            <div className="form-group">
              <label>Years of consistent resistance training</label>
              <input
                type="number"
                value={profile.trainingYears}
                onChange={e => update('trainingYears', e.target.value)}
                placeholder="2"
                min="0" max="40" step="0.5"
              />
              <div className="level-indicator">
                {Number(profile.trainingYears) < 1 && <span className="badge beginner">Beginner</span>}
                {Number(profile.trainingYears) >= 1 && Number(profile.trainingYears) < 3 && <span className="badge intermediate">Intermediate</span>}
                {Number(profile.trainingYears) >= 3 && Number(profile.trainingYears) < 6 && <span className="badge advanced">Advanced</span>}
                {Number(profile.trainingYears) >= 6 && <span className="badge elite">Elite</span>}
              </div>
            </div>
            <div className="form-group">
              <label>How many days per week can you train?</label>
              <div className="day-selector">
                {[3, 4, 5, 6].map(d => (
                  <button
                    key={d}
                    className={`day-btn ${profile.daysPerWeek === d ? 'active' : ''}`}
                    onClick={() => update('daysPerWeek', d)}
                  >
                    {d} days
                  </button>
                ))}
              </div>
            </div>
          </div>
        );

      case 'maxes':
        return (
          <div className="step-content">
            <h2>Current Strength Levels</h2>
            <p className="step-description">
              Enter your best recent performance on each lift. We'll calculate your estimated
              1-rep max using the Epley formula. If you don't know, leave blank and we'll
              start conservatively.
            </p>
            {MAIN_LIFTS.map(lift => (
              <div key={lift.id} className="max-input-group">
                <h4>{lift.name}</h4>
                <div className="form-row">
                  <div className="form-group">
                    <label>Weight (lbs)</label>
                    <input
                      type="number"
                      value={profile.maxInputs[lift.id]?.weight || ''}
                      onChange={e => updateMax(lift.id, 'weight', e.target.value)}
                      placeholder="0"
                    />
                  </div>
                  <div className="form-group">
                    <label>Reps</label>
                    <input
                      type="number"
                      value={profile.maxInputs[lift.id]?.reps || ''}
                      onChange={e => updateMax(lift.id, 'reps', e.target.value)}
                      placeholder="0"
                      min="1" max="30"
                    />
                  </div>
                  <div className="form-group estimated-1rm">
                    <label>Est. 1RM</label>
                    <span className="e1rm-value">
                      {profile.maxes[lift.id] ? `${profile.maxes[lift.id]} lbs` : '—'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        );

      case 'goals':
        return (
          <div className="step-content">
            <h2>Training Goals</h2>
            <p className="step-description">
              Your primary goal shapes the program's rep ranges, rest periods, and
              exercise selection.
            </p>
            <div className="goal-cards">
              <div
                className={`goal-card ${profile.goal === 'strength' ? 'active' : ''}`}
                onClick={() => update('goal', 'strength')}
              >
                <h3>Strength</h3>
                <p>Maximize 1RM on compound lifts</p>
                <ul>
                  <li>Lower rep ranges (1-6)</li>
                  <li>Higher intensity (%1RM)</li>
                  <li>Longer rest periods (3-5 min)</li>
                  <li>Focus on compound movements</li>
                </ul>
              </div>
              <div
                className={`goal-card ${profile.goal === 'hypertrophy' ? 'active' : ''}`}
                onClick={() => update('goal', 'hypertrophy')}
              >
                <h3>Hypertrophy</h3>
                <p>Maximize muscle growth</p>
                <ul>
                  <li>Moderate rep ranges (6-15)</li>
                  <li>Higher volume (sets per muscle)</li>
                  <li>Moderate rest (1.5-3 min)</li>
                  <li>Mix of compounds + isolations</li>
                </ul>
              </div>
              <div
                className={`goal-card ${profile.goal === 'balanced' ? 'active' : ''}`}
                onClick={() => update('goal', 'balanced')}
              >
                <h3>Balanced</h3>
                <p>Build strength and size</p>
                <ul>
                  <li>Varied rep ranges (3-12)</li>
                  <li>Periodized intensity</li>
                  <li>Best of both approaches</li>
                  <li>DUP-style programming</li>
                </ul>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="onboarding">
      <div className="onboarding-header">
        <h1>Evidence-Based Training</h1>
        <p>Science-driven programming for optimal results</p>
      </div>
      <div className="progress-bar">
        {STEPS.map((s, i) => (
          <div key={s} className={`progress-step ${i <= step ? 'active' : ''} ${i < step ? 'completed' : ''}`}>
            <div className="step-dot">{i < step ? '✓' : i + 1}</div>
            <span className="step-label">{s.charAt(0).toUpperCase() + s.slice(1)}</span>
          </div>
        ))}
      </div>
      {renderStep()}
      <div className="step-actions">
        {step > 0 && (
          <button className="btn btn-secondary" onClick={() => setStep(s => s - 1)}>
            Back
          </button>
        )}
        {step < STEPS.length - 1 ? (
          <button
            className="btn btn-primary"
            disabled={!canProceed()}
            onClick={() => setStep(s => s + 1)}
          >
            Continue
          </button>
        ) : (
          <button className="btn btn-primary" onClick={handleSubmit}>
            Generate My Program
          </button>
        )}
      </div>
    </div>
  );
}
