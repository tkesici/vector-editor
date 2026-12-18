import type { VectorEditorApi } from '../../electron/preload';

declare global {
  interface Window {
    vectoreditor: VectorEditorApi;
  }
}
export {};
