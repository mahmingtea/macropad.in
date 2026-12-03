import { useState, useMemo } from 'react';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';
import {
  Laptop,
  Search,
  ArrowRight,
  Copy,
  Trash2,
  Download,
  Upload as FileUpload,
  RotateCw,
  FolderDown,
  Save,
  Sparkles,
} from 'lucide-react';

export function PcLibraryView({
  pcLibrary,
  activeDeviceProfile,
  activeSlotIdx,
  onSaveCurrentSlotToPc,
  onSaveAllSlotsToPc,
  onLoadProfileToSlot,
  onDeletePcProfile,
  onDuplicatePcProfile,
  onImportLibrary,
  onExportLibrary,
  onOpenAiModal,
  isConnected = false,
}: any) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [slotDropdownOpenId, setSlotDropdownOpenId] = useState(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  useBodyScrollLock(saveModalOpen);
  const [customPresetName, setCustomPresetName] = useState('');

  // Filtered PC profiles
  const filteredProfiles = useMemo(() => {
    return pcLibrary.filter((p) => {
      const matchesSearch =
        (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.encoder_label || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.key_labels || []).some((l) => l.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        selectedCategory === 'all' || (p.icon || 'custom').toLowerCase() === selectedCategory.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [pcLibrary, searchQuery, selectedCategory]);

  const handleOpenSaveModal = () => {
    setCustomPresetName(activeDeviceProfile?.name || 'My Preset');
    setSaveModalOpen(false);
    setSaveModalOpen(true);
  };

  const handleConfirmSave = (e) => {
    e.preventDefault();
    if (!customPresetName.trim()) return;
    onSaveCurrentSlotToPc(customPresetName.trim());
    setSaveModalOpen(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Compact Toolbar */}
      <div className="studio-card" style={{ padding: '12px 16px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: 'var(--accent-subtle)',
              color: 'var(--accent)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Laptop size={16} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.98rem', fontWeight: 700 }}>Local Library</span>
                <span style={{
                  fontSize: '0.72rem',
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-subtle)',
                  padding: '1px 7px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                }}>
                  {filteredProfiles.length} Presets
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {onOpenAiModal && (
              <button
                type="button"
                className="ghost"
                onClick={onOpenAiModal}
                title="Create a new preset with AI"
                style={{ fontSize: '0.8rem', padding: '6px 11px', color: '#a855f7', borderColor: 'rgba(168, 85, 247, 0.35)' }}
              >
                <Sparkles size={13} />
                <span>AI Preset</span>
              </button>
            )}

            {isConnected && (
              <>
                <button
                  className="primary"
                  onClick={handleOpenSaveModal}
                  title="Save active device profile into local library"
                  style={{ fontSize: '0.8rem', padding: '6px 11px' }}
                >
                  <Save size={13} />
                  <span>Save #{(activeSlotIdx ?? 0) + 1} to Local</span>
                </button>

                <button
                  className="ghost"
                  onClick={onSaveAllSlotsToPc}
                  title="Backup all active slots to local library"
                  style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                >
                  <FolderDown size={13} />
                  <span>Snapshot All</span>
                </button>
              </>
            )}

            <button
              className="ghost"
              onClick={onExportLibrary}
              title="Download entire local library as JSON backup"
              style={{ fontSize: '0.8rem', padding: '6px 10px' }}
            >
              <Download size={13} />
              <span>Export</span>
            </button>

            <label style={{ margin: 0, cursor: 'pointer' }}>
              <input
                type="file"
                accept=".json"
                onChange={onImportLibrary}
                style={{ display: 'none' }}
              />
              <span
                role="button"
                className="ghost"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 10px',
                  fontSize: '0.8rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                <FileUpload size={13} />
                Import
              </span>
            </label>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          marginTop: '10px',
          paddingTop: '10px',
          borderTop: '1px solid var(--border-color)',
          flexWrap: 'wrap',
        }}>
          <div style={{ position: 'relative', flex: '1', minWidth: '180px', maxWidth: '300px' }}>
            <Search size={13} style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search presets or keys..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '28px', width: '100%', fontSize: '0.8rem', paddingBlock: '4px' }}
            />
          </div>

          <div style={{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' }}>
            {['all', 'work', 'editing', 'streaming', 'gaming', 'numpad', 'custom'].map((cat) => (
              <button
                key={cat}
                type="button"
                className={`ghost ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
                style={{
                  fontSize: '0.74rem',
                  padding: '4px 8px',
                  textTransform: 'capitalize',
                  backgroundColor: selectedCategory === cat ? 'var(--bg-subtle)' : 'transparent',
                  borderColor: selectedCategory === cat ? 'var(--accent)' : 'transparent',
                  color: selectedCategory === cat ? 'var(--accent)' : 'var(--text-muted)',
                }}
              >
                {cat === 'all' ? 'All' : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Preset Cards Grid */}
      {filteredProfiles.length === 0 ? (
        <div className="studio-card" style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Laptop size={28} style={{ opacity: 0.4, margin: '0 auto 8px auto' }} />
          <p style={{ fontWeight: 600, fontSize: '0.9rem', margin: '0 0 4px 0' }}>No local presets match your search</p>
          <p style={{ fontSize: '0.8rem', margin: 0 }}>Try adjusting your query, or click "Save Slot to Local" to add presets.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: '12px',
        }}>
          {filteredProfiles.map((preset) => {
            const isDropdownOpen = slotDropdownOpenId === preset.id;
            const updatedDate = preset.updatedAt
              ? new Date(preset.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              : 'Built-in';
            const dotColor = preset.color || '#FF3366';

            return (
              <div
                key={preset.id}
                className="studio-card"
                style={{
                  padding: '12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  position: 'relative',
                  border: '1px solid var(--border-color)',
                  transition: 'all 0.15s ease',
                }}
              >
                {/* Header */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                      <span
                        style={{
                          width: '9px',
                          height: '9px',
                          borderRadius: '50%',
                          backgroundColor: dotColor,
                          boxShadow: `0 0 6px ${dotColor}`,
                          display: 'inline-block',
                          flexShrink: 0,
                        }}
                        title={`Indicator Color: ${dotColor}`}
                      />
                      <h3 style={{ fontSize: '0.88rem', fontWeight: 700, margin: 0 }}>{preset.name}</h3>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <button
                        className="ghost"
                        onClick={() => onDuplicatePcProfile(preset.id)}
                        title="Duplicate Preset"
                        style={{ padding: '3px 5px', color: 'var(--text-muted)' }}
                      >
                        <Copy size={12} />
                      </button>
                      <button
                        className="ghost"
                        onClick={() => onDeletePcProfile(preset.id)}
                        title="Delete Preset"
                        style={{ padding: '3px 5px', color: 'var(--danger)' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    <span style={{ textTransform: 'capitalize' }}>{preset.icon || 'custom'}</span>
                    <span>•</span>
                    <span>{updatedDate}</span>
                  </div>
                </div>

                {/* 3x3 Matrix Thumbnail Preview */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '4px',
                  padding: '6px',
                  backgroundColor: 'var(--bg-subtle)',
                  borderRadius: '5px',
                  border: '1px solid var(--border-color)',
                }}>
                  {Array.from({ length: 9 }).map((_, keyIdx) => {
                    const label = (preset.key_labels && preset.key_labels[keyIdx]) || `K${keyIdx + 1}`;
                    const code = (preset.keymap && preset.keymap[keyIdx]) || 'NO';
                    const hasAction = code && code !== 'NO';

                    return (
                      <div
                        key={keyIdx}
                        title={`Key #${keyIdx + 1}: ${label} (${code})`}
                        style={{
                          height: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: hasAction ? 'var(--bg-panel)' : 'transparent',
                          border: `1px solid ${hasAction ? 'var(--border-color)' : 'transparent'}`,
                          borderRadius: '3px',
                          fontSize: '0.64rem',
                          fontWeight: hasAction ? 600 : 400,
                          color: hasAction ? 'var(--text-main)' : 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          padding: '0 3px',
                        }}
                      >
                        {label.slice(0, 7)}
                      </div>
                    );
                  })}
                </div>

                {/* Rotary Knob Preview */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  backgroundColor: 'var(--bg-subtle)',
                  padding: '4px 7px',
                  borderRadius: '4px',
                }}>
                  <RotateCw size={11} />
                  <span>Knob: {preset.encoder_label || 'Volume'}</span>
                </div>

                {/* Action: Load into Device Slot (only when hardware is connected) */}
                {isConnected && (
                  <div style={{ position: 'relative' }}>
                    <button
                      className="primary"
                      onClick={() => setSlotDropdownOpenId(isDropdownOpen ? null : preset.id)}
                      style={{
                        width: '100%',
                        justifyContent: 'center',
                        fontSize: '0.78rem',
                        padding: '6px 10px',
                      }}
                    >
                      <span>Load into Device Slot...</span>
                      <ArrowRight size={12} />
                    </button>

                    {isDropdownOpen && (
                      <div style={{
                        position: 'absolute',
                        bottom: '105%',
                        left: 0,
                        right: 0,
                        backgroundColor: 'var(--bg-panel)',
                        border: '1px solid var(--border-color)',
                        borderRadius: '8px',
                        padding: '5px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                        zIndex: 100,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}>
                        <div style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--text-muted)', padding: '3px 6px' }}>
                          Choose Target Profile (#1–#4):
                        </div>
                        {[0, 1, 2, 3].map((slotIdx) => (
                          <button
                            key={slotIdx}
                            type="button"
                            className="ghost"
                            onClick={() => {
                              if (onLoadProfileToSlot) onLoadProfileToSlot(preset, slotIdx);
                              setSlotDropdownOpenId(null);
                            }}
                            style={{
                              justifyContent: 'flex-start',
                              fontSize: '0.76rem',
                              padding: '5px 8px',
                              textAlign: 'left',
                              borderRadius: '4px',
                            }}
                          >
                            <span style={{ fontWeight: 700, width: '32px', fontFamily: 'var(--font-mono)' }}>#{slotIdx + 1}</span>
                            <span>{slotIdx === activeSlotIdx ? 'Active Profile' : `Device #${slotIdx + 1}`}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Save Slot Modal Dialog */}
      {saveModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.6)',
          backdropFilter: 'blur(3px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '16px',
        }}>
          <form
            onSubmit={handleConfirmSave}
            className="studio-card"
            style={{
              width: '100%',
              maxWidth: '380px',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              boxShadow: '0 16px 48px rgba(0,0,0,0.4)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                width: '30px',
                height: '30px',
                borderRadius: '6px',
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Save size={15} />
              </div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>Save to Local Library</h3>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', margin: 0 }}>
              Save current <strong>Slot #{activeSlotIdx + 1} ({activeDeviceProfile?.name || 'Profile'})</strong> as a permanent preset in your browser’s local storage.
            </p>

            <div className="form-field">
              <label className="form-label">Preset Name</label>
              <input
                type="text"
                maxLength={16}
                value={customPresetName}
                onChange={(e) => setCustomPresetName(e.target.value)}
                autoFocus
                placeholder="e.g. Video Cut"
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
              <button
                type="button"
                className="ghost"
                onClick={() => setSaveModalOpen(false)}
              >
                Cancel
              </button>
              <button type="submit" className="primary">
                Save to Local Library
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
