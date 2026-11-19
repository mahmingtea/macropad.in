import React from 'react';
import { Plus, Copy, Trash2, Laptop, HardDrive, BookmarkPlus, ArrowRight, Lightbulb, Sparkles } from 'lucide-react';
import { DEFAULT_PROFILE_COLORS } from '../utils/storage';

const MAX_PROFILES = 5;

export function ProfileTabs({
  profiles,
  activeIdx,
  onSelectProfile,
  onAddProfile,
  onDuplicateProfile,
  onDeleteProfile,
  onUpdateProfileField,
  viewMode = 'device',
  onChangeViewMode,
  pcLibraryCount = 0,
  onSaveCurrentSlotToPc,
  onOpenRgbModal,
  onOpenAiModal,
}) {
  const currentProfile = profiles[activeIdx] || {};
  const currentColor = currentProfile.color || DEFAULT_PROFILE_COLORS[activeIdx % DEFAULT_PROFILE_COLORS.length];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Top Toolbar: Device Profiles vs Local Library + Quick Actions */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '10px',
      }}>
        <div className="view-mode-segmented">
          <button
            type="button"
            className={`view-mode-btn ${viewMode === 'device' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('device')}
          >
            <HardDrive size={15} />
            <span>Device</span>
            <span className="view-mode-badge">{profiles.length}/5</span>
          </button>

          <button
            type="button"
            className={`view-mode-btn ${viewMode === 'pc_library' ? 'active' : ''}`}
            onClick={() => onChangeViewMode('pc_library')}
          >
            <Laptop size={15} />
            <span>Local Library</span>
            <span className="view-mode-badge">{pcLibraryCount}</span>
          </button>
        </div>

        {viewMode === 'device' && (
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            {onOpenAiModal && (
              <button
                type="button"
                className="ghost"
                onClick={onOpenAiModal}
                title="Create a custom preset with AI (ChatGPT / Claude)"
                style={{ fontSize: '0.8rem', padding: '6px 12px', color: '#a855f7', borderColor: 'rgba(168, 85, 247, 0.3)' }}
              >
                <Sparkles size={14} />
                <span>AI Preset</span>
              </button>
            )}

            {onOpenRgbModal && (
              <button
                type="button"
                className="ghost"
                onClick={onOpenRgbModal}
                title="Configure indicator light colors"
                style={{ fontSize: '0.8rem', padding: '6px 10px', color: 'var(--accent)' }}
              >
                <Lightbulb size={14} />
                <span>Light Colors</span>
              </button>
            )}

            <button
              type="button"
              className="ghost"
              onClick={onSaveCurrentSlotToPc}
              title={`Save #${activeIdx + 1} as a preset in Local Library`}
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
            >
              <BookmarkPlus size={14} />
              <span>Save to Library</span>
            </button>

            <button
              type="button"
              className="ghost"
              onClick={() => onChangeViewMode('pc_library')}
              title="Browse and load presets from Local Library"
              style={{ fontSize: '0.8rem', padding: '6px 12px' }}
            >
              <Laptop size={14} />
              <span>Browse</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>

      {/* Redesigned Profile Tabs Dock + Metadata Card */}
      {viewMode === 'device' && (
        <>
          <div className="profiles-tabs-container" role="tablist" aria-label="Device Profiles">
            <div className="profile-tab-list">
              {profiles.map((p, idx) => {
                const tabColor = p.color || DEFAULT_PROFILE_COLORS[idx % DEFAULT_PROFILE_COLORS.length];
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`profile-tab-item ${isActive ? 'active' : ''}`}
                    style={{ ['--tab-color' as any]: tabColor }}
                    onClick={() => onSelectProfile(idx)}
                  >
                    <span className="tab-badge">#{idx + 1}</span>
                    <span
                      className="tab-color-dot"
                      style={{
                        backgroundColor: tabColor,
                        boxShadow: isActive ? `0 0 8px ${tabColor}` : `0 0 4px ${tabColor}66`,
                      }}
                    />
                    <span className="tab-name">{p.name || `Profile ${idx + 1}`}</span>
                  </button>
                );
              })}

              {profiles.length < MAX_PROFILES && (
                <button
                  type="button"
                  className="tab-add-btn"
                  onClick={onAddProfile}
                  title="Add a new hardware profile (up to 5 max)"
                >
                  <Plus size={14} />
                  <span>New</span>
                </button>
              )}
            </div>

            <div className="profile-tab-actions">
              <span className="tab-counter-pill">
                #{activeIdx + 1} / {profiles.length}
              </span>
              <button
                type="button"
                className="ghost"
                onClick={onDuplicateProfile}
                disabled={profiles.length >= MAX_PROFILES}
                title="Duplicate active profile"
                style={{ padding: '5px 9px', fontSize: '0.78rem' }}
              >
                <Copy size={13} />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                className="ghost"
                onClick={onDeleteProfile}
                disabled={profiles.length <= 1}
                title="Delete active profile (at least 1 must remain)"
                style={{ padding: '5px 9px', fontSize: '0.78rem', color: 'var(--danger)' }}
              >
                <Trash2 size={13} />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Active Profile Metadata Card */}
          <div className="studio-card" style={{ padding: '14px 16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
              <div className="form-field">
                <label className="form-label">Profile Name (#{activeIdx + 1})</label>
                <input
                  type="text"
                  maxLength={12}
                  value={currentProfile.name || ''}
                  onChange={(e) => onUpdateProfileField('name', e.target.value)}
                  placeholder="e.g. Dev"
                />
              </div>

              <div className="form-field">
                <label className="form-label">Category</label>
                <select
                  value={currentProfile.icon || 'work'}
                  onChange={(e) => onUpdateProfileField('icon', e.target.value)}
                >
                  <option value="default">Default</option>
                  <option value="work">Work / Development</option>
                  <option value="gaming">Gaming / Media</option>
                  <option value="editing">Editing / Timeline</option>
                  <option value="streaming">Streaming / Broadcast</option>
                  <option value="numpad">Numpad / Math</option>
                  <option value="custom">Custom Macros</option>
                </select>
              </div>

              <div className="form-field">
                <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Profile Light Color</span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{currentColor}</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="color"
                    value={currentColor}
                    onChange={(e) => onUpdateProfileField('color', e.target.value)}
                    style={{
                      width: '36px',
                      height: '36px',
                      padding: '2px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                    }}
                  />
                  <input
                    type="text"
                    maxLength={7}
                    value={currentColor}
                    onChange={(e) => onUpdateProfileField('color', e.target.value)}
                    placeholder="#FF3366"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  />
                </div>
              </div>

              <div className="form-field">
                <label className="form-label">Encoder Label</label>
                <input
                  type="text"
                  maxLength={16}
                  value={currentProfile.encoder_label || ''}
                  onChange={(e) => onUpdateProfileField('encoder_label', e.target.value)}
                  placeholder="e.g. Master Vol"
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
