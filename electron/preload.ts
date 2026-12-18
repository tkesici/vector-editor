import { contextBridge, ipcRenderer } from 'electron';

const api = {
  platform: process.platform,
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  isMaximized: (): Promise<boolean> => ipcRenderer.invoke('window:is-maximized'),
  onMaximizedChanged: (cb: (val: boolean) => void) => {
    const h = (_: unknown, v: boolean) => cb(v);
    ipcRenderer.on('window:maximized-changed', h);
    return () => {
      ipcRenderer.removeListener('window:maximized-changed', h);
    };
  },
  openImageOrProject: (): Promise<
    | { kind: 'project'; filePath: string; content: string }
    | { kind: 'image'; filePath: string; name: string; dataUrl: string }
    | null
  > => ipcRenderer.invoke('dialog:open-image'),
  saveProject: (jsonText: string, defaultName: string): Promise<string | null> =>
    ipcRenderer.invoke('project:save', jsonText, defaultName),
  exportImage: (payload: {
    format: 'png' | 'jpg' | 'webp' | 'bmp' | 'ico' | 'svg' | 'pdf';
    defaultName: string;
    dataUrl?: string;
    svgText?: string;
    width?: number;
    height?: number;
  }): Promise<string | null> => ipcRenderer.invoke('export:image', payload),
};

contextBridge.exposeInMainWorld('vectoreditor', api);
export type VectorEditorApi = typeof api;
