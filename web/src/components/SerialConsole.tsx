import type React from 'react';
import { useState, useRef, useEffect } from 'react';
import { Terminal, ChevronUp, ChevronDown, Trash2, Send } from 'lucide-react';
import type { SerialLogEntry } from '../types/macropad';

export interface SerialConsoleProps {
  logs: SerialLogEntry[];
  onClear: () => void;
  onSendCommand: (cmd: string) => void;
  isConnected: boolean;
}

export function SerialConsole({
  logs,
  onClear,
  onSendCommand,
  isConnected,
}: SerialConsoleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputCmd, setInputCmd] = useState('');
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, isOpen]);

  if (!isConnected) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!inputCmd.trim()) return;
    onSendCommand(inputCmd.trim());
    setInputCmd('');
  };

  return (
    <div className="serial-drawer">
      <div
        className="serial-drawer-header"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '0.84rem' }}>
          <Terminal size={15} />
          <span>USB Serial Live Log</span>
          <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            ({logs.length} events)
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isOpen && (
            <button
              className="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
              title="Clear terminal buffer"
              style={{ padding: '3px 8px', fontSize: '0.74rem' }}
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          )}
          {isOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </div>

      {isOpen && (
        <div>
          <div className="serial-log-window">
            {logs.length === 0 ? (
              <div style={{ color: '#6e7681', fontStyle: 'italic', padding: '10px 0' }}>
                No serial events recorded yet. Connect over USB Serial to view live communication.
              </div>
            ) : (
              logs.map((log, i) => (
                <div key={i} className={`serial-entry ${log.direction.toLowerCase()}`}>
                  <span className="time">[{log.time}]</span>
                  <span className="direction">{log.direction}:</span>
                  <span className="text">{log.text}</span>
                </div>
              ))
            )}
            <div ref={logEndRef} />
          </div>

          {/* Manual Serial Send Bar */}
          <form
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              gap: '8px',
              padding: '8px 12px',
              background: 'var(--bg-subtle)',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            <input
              type="text"
              value={inputCmd}
              onChange={(e) => setInputCmd(e.target.value)}
              placeholder="Send raw serial command (e.g. PING, GET_PROFILES, GET_STATUS)..."
              disabled={!isConnected}
              style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: '0.8rem', padding: '5px 10px' }}
            />
            <button
              type="submit"
              disabled={!isConnected || !inputCmd.trim()}
              className="primary"
              style={{ padding: '5px 12px', fontSize: '0.8rem' }}
            >
              <Send size={13} />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
