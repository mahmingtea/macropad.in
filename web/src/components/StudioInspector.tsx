import React from 'react';
import { Sliders, RotateCw, Lightbulb, Download, Upload as FileUpload } from 'lucide-react';
import { KeyEditor } from './KeyEditor';
import { EncoderControls } from './EncoderControls';
import { IndicatorLightsPanel } from './IndicatorLightsPanel';
import type { DeviceProfile, LedSleepConfig, OsColors, OsMode, ProfileFieldKey } from '../types/macropad';

interface StudioInspectorProps {
  selectedTarget: 'key' | 'knob' | 'rgb';
  onSelectTarget: (target: 'key' | 'knob' | 'rgb') => void;
  activeProfileIdx: number;
  selectedKeyIdx: number;
  currentProfile: DeviceProfile;
  currentKeyLabel: string;
  currentKeyCode: string;
  osMode: OsMode;
  osColors: OsColors;
  brightness: number;
  ledSleep: LedSleepConfig;
  onUpdateKey: (label: string, code: string) => void;
  onUpdateEncoder: (encoder: string[]) => void;
  onUpdateProfileField: (field: ProfileFieldKey, value: string) => void;
  onOpenPaletteModal: () => void;
  onChangeOsColor: (modeKey: OsMode, hex: string) => void;
  onToggleOsMode: () => void;
  onChangeBrightness: (brightness: number) => void;
  onChangeLedSleep: (mode: string, timeoutSec?: number) => void;
  onImportJson: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onExportJson: () => void;
}

/**
 * Right-hand inspector column in Device Studio (Key Editor, Rotary Knob, Indicator Lights, and JSON Backup).
 */
export const StudioInspector: React.FC<StudioInspectorProps> = ({
  selectedTarget,
  onSelectTarget,
  activeProfileIdx,
  selectedKeyIdx,
  currentProfile,
  currentKeyLabel,
  currentKeyCode,
  osMode,
  osColors,
  brightness,
  ledSleep,
  onUpdateKey,
  onUpdateEncoder,
  onUpdateProfileField,
  onOpenPaletteModal,
  onChangeOsColor,
  onToggleOsMode,
  onChangeBrightness,
  onChangeLedSleep,
  onImportJson,
  onExportJson,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="inspector-tab-row">
        <button
          type="button"
          className={`inspector-tab-btn ${selectedTarget === 'key' ? 'active' : ''}`}
          onClick={() => onSelectTarget('key')}
        >
          <Sliders size={14} />
          <span>Key #{selectedKeyIdx + 1}</span>
        </button>
        <button
          type="button"
          className={`inspector-tab-btn ${selectedTarget === 'knob' ? 'active' : ''}`}
          onClick={() => onSelectTarget('knob')}
        >
          <RotateCw size={14} />
          <span>Rotary Knob</span>
        </button>
        <button
          type="button"
          className={`inspector-tab-btn ${selectedTarget === 'rgb' ? 'active' : ''}`}
          onClick={() => onSelectTarget('rgb')}
        >
          <Lightbulb size={14} />
          <span>Indicator Lights</span>
        </button>
      </div>

      {selectedTarget === 'key' ? (
        <KeyEditor
          key={`${activeProfileIdx}-${selectedKeyIdx}`}
          selectedKeyIdx={selectedKeyIdx}
          currentLabel={currentKeyLabel}
          currentCode={currentKeyCode}
          onChangeKey={onUpdateKey}
          osMode={osMode}
        />
      ) : selectedTarget === 'knob' ? (
        <EncoderControls
          encoder={currentProfile.encoder}
          encoderLabel={currentProfile.encoder_label}
          onChangeEncoder={onUpdateEncoder}
          onChangeLabel={(lbl: string) => onUpdateProfileField('encoder_label', lbl)}
          osMode={osMode}
        />
      ) : (
        <IndicatorLightsPanel
          osMode={osMode}
          osColors={osColors}
          profileColor={currentProfile.color || '#FF3366'}
          brightness={brightness}
          ledSleep={ledSleep}
          onOpenPaletteModal={onOpenPaletteModal}
          onChangeOsColor={onChangeOsColor}
          onToggleOsMode={onToggleOsMode}
          onChangeProfileColor={(c) => onUpdateProfileField('color', c)}
          onChangeBrightness={onChangeBrightness}
          onChangeLedSleep={onChangeLedSleep}
        />
      )}

      {/* Offline File Backup Card */}
      <div className="studio-card" style={{ padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>File Backup &amp; Migration</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            <label>
              <input type="file" accept=".json" onChange={onImportJson} style={{ display: 'none' }} />
              <span
                role="button"
                className="ghost"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  fontSize: '0.78rem',
                  border: '1px solid var(--border-color)',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                <FileUpload size={13} />
                Import
              </span>
            </label>
            <button
              type="button"
              className="ghost"
              onClick={onExportJson}
              style={{ fontSize: '0.78rem', padding: '5px 10px' }}
            >
              <Download size={13} />
              Export
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
