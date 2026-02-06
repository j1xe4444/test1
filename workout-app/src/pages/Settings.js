import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { getTrainingLevel } from '../utils/programGenerator';
import './Settings.css';

export default function Settings() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const { profile, program, workoutHistory } = state;
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  if (!profile) {
    navigate('/');
    return null;
  }

  const level = getTrainingLevel(profile);

  const regenerateProgram = () => {
    dispatch({ type: 'GENERATE_PROGRAM' });
    navigate('/');
  };

  const resetAll = () => {
    dispatch({ type: 'RESET_ALL' });
    navigate('/');
  };

  return (
    <div className="settings-page">
      <h1>Settings & Profile</h1>

      {/* Profile Summary */}
      <section className="settings-section">
        <h2>Profile</h2>
        <div className="profile-grid">
          <div className="profile-item">
            <span className="profile-label">Name</span>
            <span className="profile-value">{profile.name}</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Age</span>
            <span className="profile-value">{profile.age}</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Height</span>
            <span className="profile-value">{profile.height}" ({Math.floor(profile.height / 12)}'{profile.height % 12}")</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Weight</span>
            <span className="profile-value">{profile.weight} lbs</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Experience</span>
            <span className="profile-value">{profile.trainingYears} years ({level})</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Goal</span>
            <span className="profile-value capitalize">{profile.goal}</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Days/Week</span>
            <span className="profile-value">{profile.daysPerWeek}</span>
          </div>
          <div className="profile-item">
            <span className="profile-label">Workouts Logged</span>
            <span className="profile-value">{workoutHistory.length}</span>
          </div>
        </div>
      </section>

      {/* Estimated 1RMs */}
      {profile.maxes && Object.keys(profile.maxes).length > 0 && (
        <section className="settings-section">
          <h2>Estimated 1RMs</h2>
          <div className="maxes-list">
            {Object.entries(profile.maxes).map(([id, max]) => (
              <div key={id} className="max-item">
                <span>{id.replace(/_/g, ' ')}</span>
                <span className="max-value">{max} lbs</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Current Program */}
      {program && (
        <section className="settings-section">
          <h2>Current Program</h2>
          <div className="program-info">
            <p><strong>{program.name}</strong></p>
            <p className="program-desc">{program.description}</p>
            <p className="program-meta">
              Level: {program.level} | Goal: {program.goal} |
              Mesocycle: {program.mesoLength} weeks | Week: {state.currentWeek}
            </p>
          </div>
          <button className="btn btn-secondary" onClick={regenerateProgram}>
            Regenerate Program
          </button>
        </section>
      )}

      {/* Science References */}
      <section className="settings-section">
        <h2>Scientific References</h2>
        <div className="references">
          <p>This app's programming is based on the following research:</p>
          <ul>
            <li>Schoenfeld et al. (2016) - Training frequency meta-analysis: 2x/week per muscle group superior for hypertrophy</li>
            <li>Schoenfeld et al. (2017) - Dose-response for volume: 10+ weekly sets per muscle group for maximum growth</li>
            <li>Helms et al. (2014) - Evidence-based recommendations for natural bodybuilding contest preparation</li>
            <li>Zourdos et al. (2016) - RPE-based autoregulation for resistance training</li>
            <li>Israetel, Hoffmann, Smith - Scientific Principles of Hypertrophy Training (RP)</li>
            <li>Morton et al. (2018) - Protein intake meta-analysis: 1.6-2.2 g/kg/day optimal</li>
            <li>Plotkin et al. (2022) - Progressive overload mechanisms beyond load progression</li>
            <li>NSCA - Essentials of Strength Training and Conditioning (4th ed.)</li>
          </ul>
        </div>
      </section>

      {/* Danger Zone */}
      <section className="settings-section danger-zone">
        <h2>Data Management</h2>
        {!showResetConfirm ? (
          <button className="btn btn-danger" onClick={() => setShowResetConfirm(true)}>
            Reset All Data
          </button>
        ) : (
          <div className="reset-confirm">
            <p>This will delete all your profile data, programs, and workout history. Are you sure?</p>
            <div className="reset-actions">
              <button className="btn btn-danger" onClick={resetAll}>
                Yes, Delete Everything
              </button>
              <button className="btn btn-secondary" onClick={() => setShowResetConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
