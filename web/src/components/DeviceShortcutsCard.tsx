import React, { useState } from 'react';
import { ChevronDown, Keyboard } from 'lucide-react';
import { DEVICE_SHORTCUTS, DeviceShortcutCategory } from '../config/deviceShortcuts';

interface DeviceShortcutsCardProps {
  defaultOpen?: boolean;
}

const CATEGORY_LABELS: Record<DeviceShortcutCategory, string> = {
  mode: 'Profile & OS',
  lighting: 'LED Lighting',
  boot: 'USB Boot',
};

/**
 * Compact collapsible reference card showing hardcoded hardware combos under the 3x3 device.
 */
export const DeviceShortcutsCard: React.FC<DeviceShortcutsCardProps> = ({
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`device-shortcuts-card ${isOpen ? 'is-open' : ''}`}>
      <button
        type="button"
        className="device-shortcuts-toggle"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div className="device-shortcuts-toggle-main">
          <Keyboard size={15} className="device-shortcuts-icon" />
          <div className="device-shortcuts-heading">
            <span className="device-shortcuts-title">Hardware Shortcuts</span>
            <span className="device-shortcuts-subtitle">
              Mode + Knob / K1–K3 / Boot combos
            </span>
          </div>
        </div>
        <div className="device-shortcuts-toggle-right">
          <span className="device-shortcuts-count">{DEVICE_SHORTCUTS.length}</span>
          <ChevronDown size={15} className="device-shortcuts-chevron" />
        </div>
      </button>

      {isOpen && (
        <div className="device-shortcuts-body">
          <ul className="device-shortcuts-list">
            {DEVICE_SHORTCUTS.map((item) => (
              <li key={item.id} className="device-shortcuts-item">
                <div className="device-shortcuts-row-top">
                  <kbd className="device-shortcut-combo">{item.combo}</kbd>
                  <span className={`device-shortcut-cat cat-${item.category}`}>
                    {CATEGORY_LABELS[item.category]}
                  </span>
                </div>
                <div className="device-shortcut-action">{item.action}</div>
                <div className="device-shortcut-detail">{item.detail}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
