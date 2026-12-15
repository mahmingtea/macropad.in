/// <reference types="vite/client" />

declare module 'virtual:firmware-bundle' {
  export interface FirmwareFile {
    name: string;
    size: number;
    crc32: string;
    base64: string;
    deviceCrc?: string | null;
    changeType?: 'same' | 'modified' | 'new' | 'unknown';
  }

  export interface FirmwareBundle {
    version: string;
    model: string;
    productName: string;
    bundleHash: string;
    crcMap: Record<string, string>;
    files: FirmwareFile[];
  }

  export const FIRMWARE_BUNDLE: FirmwareBundle;
}

declare module 'virtual:firmware-drive-bundle' {
  export interface DriveAssetFile {
    path: string;
    size: number;
    base64: string;
  }

  export const FIRMWARE_DRIVE_ASSETS: {
    libFiles: DriveAssetFile[];
    defaultProfiles: DriveAssetFile | null;
  };
}

declare namespace React {
  interface ButtonHTMLAttributes<T> {
    popovertarget?: string;
    popovertargetaction?: 'toggle' | 'show' | 'hide' | string;
  }
}

// Web Serial API types
interface SerialPort extends EventTarget {
  readable: ReadableStream<Uint8Array> | null;
  writable: WritableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
  setSignals?(signals: { dataTerminalReady?: boolean; requestToSend?: boolean; break?: boolean }): Promise<void>;
  getInfo(): { usbVendorId?: number; usbProductId?: number };
}

interface Navigator {
  serial?: {
    requestPort(options?: { filters?: Array<{ usbVendorId?: number; usbProductId?: number }> }): Promise<SerialPort>;
    getPorts(): Promise<SerialPort[]>;
    addEventListener(type: string, listener: EventListenerOrEventListenerObject): void;
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject): void;
  };
}

// File System Access API
interface Window {
  showDirectoryPicker(options?: { id?: string; mode?: 'read' | 'readwrite' }): Promise<FileSystemDirectoryHandle>;
}
