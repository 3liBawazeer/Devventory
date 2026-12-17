export interface SystemActionResult {
  success: boolean;
  canceled?: boolean;
  error?: string;
  folderPath?: string | null;
  dataUrl?: string | null;
  fileName?: string;
}

export const systemGateway = {
  writeClipboard: async (data: { text: string; html?: string }): Promise<SystemActionResult> => {
    try {
      if (data.html && typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        const item = new ClipboardItem({
          'text/plain': new Blob([data.text], { type: 'text/plain' }),
          'text/html': new Blob([data.html], { type: 'text/html' }),
        });
        await navigator.clipboard.write([item]);
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(data.text);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: err instanceof Error ? err.message : 'Clipboard failed' };
    }
  },
  canSelectFolder: () => false,
  openExternal: async (url: string): Promise<SystemActionResult> => {
    if (typeof window !== 'undefined' && url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    return { success: true };
  },
  selectFolder: async (): Promise<SystemActionResult> => ({
    success: false,
    canceled: true,
    folderPath: null,
  }),
  selectImage: (): Promise<SystemActionResult> => {
    return new Promise((resolve) => {
      if (typeof document === 'undefined') {
        resolve({ success: false, dataUrl: null });
        return;
      }
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) {
          resolve({ success: false, canceled: true, dataUrl: null });
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          resolve({
            success: true,
            dataUrl: typeof reader.result === 'string' ? reader.result : null,
            fileName: file.name,
          });
        };
        reader.onerror = () => {
          resolve({ success: false, error: 'Failed to read image' });
        };
        reader.readAsDataURL(file);
      };
      input.click();
    });
  },
  openFolder: async (_folderPath: string): Promise<SystemActionResult> => ({
    success: false,
    error: 'غير مدعوم في نسخة الويب',
  }),
  openInApp: async (_input: { folderPath: string; appName: string }): Promise<SystemActionResult> => ({
    success: false,
    error: 'غير مدعوم في نسخة الويب',
  }),
  setTheme: async (_theme: 'dark' | 'light') => {},
  minimizeWindow: async () => {},
  maximizeWindow: async () => ({ success: true }),
  toggleFullScreen: async () => ({ success: true }),
  closeWindow: async () => {},
  isWindowMaximized: async () => false,
  isWindowFullScreen: async () => false,
  onWindowStateChanged: (_callback: (state: { isFullScreen: boolean; isMaximized: boolean }) => void) =>
    () => {},
};
