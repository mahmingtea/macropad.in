import type React from 'react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface ActionPresetOption {
  label: string;
  code: string;
}

export interface ActionPresetGroup {
  group: string;
  items: ActionPresetOption[];
}

export interface ActionPresetComboboxProps {
  groups: ActionPresetGroup[];
  isMac: boolean;
  currentCode?: string;
  onSelectPreset: (preset: ActionPresetOption) => void;
}

function formatCode(code: string, isMac: boolean): string {
  return isMac ? code.replace(/\bALT\b/g, 'OPT') : code;
}

/**
 * Searchable autocomplete combobox for loading an OS-aware Action Preset in KeyEditor.
 */
export function ActionPresetCombobox({
  groups,
  isMac,
  currentCode = '',
  onSelectPreset,
}: ActionPresetComboboxProps) {
  const inputId = useId();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const normalizedCurrent = currentCode.trim().toUpperCase();

  // Filter groups & maintain a flat index list for keyboard navigation
  const { filteredGroups, flatItems } = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const nextGroups: Array<{ group: string; items: Array<ActionPresetOption & { displayCode: string; flatIdx: number }> }> = [];
    const nextFlat: Array<ActionPresetOption & { displayCode: string }> = [];

    for (const grp of groups) {
      const matchedItems: Array<ActionPresetOption & { displayCode: string; flatIdx: number }> = [];
      for (const item of grp.items) {
        const displayCode = formatCode(item.code, isMac);
        const haystack = `${item.label} ${displayCode} ${item.code} ${grp.group}`.toLowerCase();
        if (tokens.length === 0 || tokens.every((tok) => haystack.includes(tok))) {
          const flatIdx = nextFlat.length;
          nextFlat.push({ ...item, displayCode });
          matchedItems.push({ ...item, displayCode, flatIdx });
        }
      }
      if (matchedItems.length > 0) {
        nextGroups.push({ group: grp.group, items: matchedItems });
      }
    }

    return { filteredGroups: nextGroups, flatItems: nextFlat };
  }, [groups, isMac, query]);

  // Clamp activeIdx when list length changes
  useEffect(() => {
    if (flatItems.length === 0) {
      setActiveIdx(-1);
    } else if (activeIdx < 0 || activeIdx >= flatItems.length) {
      setActiveIdx(0);
    }
  }, [flatItems.length, activeIdx]);

  // Keep keyboard-highlighted option scrolled into view
  useEffect(() => {
    if (!isOpen || activeIdx < 0) return;
    optionRefs.current[activeIdx]?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, isOpen]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const handleChoose = (item: ActionPresetOption) => {
    onSelectPreset(item);
    setQuery('');
    setIsOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIdx(0);
      } else if (flatItems.length > 0) {
        setActiveIdx((prev) => (prev + 1) % flatItems.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setActiveIdx(Math.max(0, flatItems.length - 1));
      } else if (flatItems.length > 0) {
        setActiveIdx((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      }
      return;
    }

    if (e.key === 'Enter') {
      if (isOpen && activeIdx >= 0 && flatItems[activeIdx]) {
        e.preventDefault();
        handleChoose(flatItems[activeIdx]);
      } else if (!isOpen) {
        e.preventDefault();
        setIsOpen(true);
        setActiveIdx(0);
      }
      return;
    }

    if (e.key === 'Escape') {
      if (query) {
        e.preventDefault();
        setQuery('');
        setActiveIdx(0);
      } else if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
      return;
    }

    if (e.key === 'Tab') {
      setIsOpen(false);
    }
  };

  const activeOptionId = isOpen && activeIdx >= 0 ? `${listboxId}-opt-${activeIdx}` : undefined;

  return (
    <div className="form-field preset-combobox-field" ref={containerRef}>
      <label className="form-label" htmlFor={inputId}>
        Load Action Preset ({isMac ? 'macOS' : 'Windows'})
      </label>

      <div className={`preset-combobox-wrap ${isOpen ? 'is-open' : ''}`}>
        <Search size={14} className="preset-combobox-search-icon" aria-hidden="true" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId}
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="done"
          className="preset-combobox-input"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActiveIdx(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Search presets (e.g. copy, screenshot, CMD+Z)..."
        />

        {query ? (
          <button
            type="button"
            className="preset-combobox-icon-btn"
            onClick={() => {
              setQuery('');
              setIsOpen(true);
              setActiveIdx(0);
            }}
            aria-label="Clear preset search"
            title="Clear search"
          >
            <X size={13} />
          </button>
        ) : null}

        <button
          type="button"
          className="preset-combobox-icon-btn"
          tabIndex={-1}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-label={isOpen ? 'Close preset list' : 'Show all presets'}
          title={isOpen ? 'Close list' : 'Browse all presets'}
        >
          <ChevronDown size={14} className={isOpen ? 'rotated' : ''} />
        </button>

        {isOpen && (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Action Presets"
            className="preset-combobox-menu"
          >
            {filteredGroups.length === 0 ? (
              <div className="preset-combobox-empty">
                No presets match "{query.trim()}"
              </div>
            ) : (
              filteredGroups.map((grp) => (
                <div key={grp.group} className="preset-combobox-group">
                  <div className="preset-combobox-group-label">{grp.group}</div>
                  {grp.items.map((item) => {
                    const isActive = item.flatIdx === activeIdx;
                    const isCurrent =
                      Boolean(normalizedCurrent) &&
                      (normalizedCurrent === item.code.toUpperCase() ||
                        normalizedCurrent === item.displayCode.toUpperCase());
                    return (
                      <button
                        key={`${grp.group}-${item.label}`}
                        id={`${listboxId}-opt-${item.flatIdx}`}
                        ref={(el) => {
                          optionRefs.current[item.flatIdx] = el;
                        }}
                        type="button"
                        role="option"
                        aria-selected={isCurrent}
                        className={`preset-combobox-option ${isActive ? 'is-active' : ''} ${isCurrent ? 'is-current' : ''}`}
                        onMouseDown={(e) => e.preventDefault()}
                        onMouseEnter={() => setActiveIdx(item.flatIdx)}
                        onClick={() => handleChoose(item)}
                      >
                        <span className="preset-option-left">
                          {isCurrent && <Check size={12} className="preset-option-check" aria-hidden="true" />}
                          <span className="preset-option-label">{item.label}</span>
                        </span>
                        <code className="preset-option-code">{item.displayCode}</code>
                      </button>
                    );
                  })}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
