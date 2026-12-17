import { apiRequest } from '@/lib/api-client';
import type { AiProfile, AiSettingsInput, ExtractionInput } from '@/shared/features/ai/ai.types';

export const aiRepository = {
  deleteProfile: (id: string) =>
    apiRequest<null>(`/api/ai/settings?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  isAvailable: () => true,
  getSettings: () => apiRequest<{ profiles: AiProfile[] }>('/api/ai/settings'),
  saveSettings: (input: AiSettingsInput) =>
    apiRequest<null>('/api/ai/settings', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  testConnection: (input: AiSettingsInput) =>
    apiRequest<string>('/api/ai/test', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  extractTasks: (input: ExtractionInput) =>
    apiRequest<Array<{ title: string; description?: string; priority: string }>>('/api/ai/extract', {
      method: 'POST',
      body: JSON.stringify({ ...input, kind: 'tasks' }),
    }),
  extractIssues: (input: ExtractionInput) =>
    apiRequest<Array<{ title: string; description?: string; priority: string; severity?: string }>>(
      '/api/ai/extract',
      {
        method: 'POST',
        body: JSON.stringify({ ...input, kind: 'issues' }),
      }
    ),
};

export interface BackupImportSummary {
  projects: number;
  apps: number;
  notes: number;
  quickNotes: number;
  issues: number;
  tasks: number;
  services: number;
}

export const backupRepository = {
  exportJson: () => apiRequest<unknown>('/api/backup'),
  importJson: (payload: unknown, mode: 'merge' | 'replace' = 'merge') =>
    apiRequest<BackupImportSummary>('/api/backup', {
      method: 'POST',
      body: JSON.stringify({ payload, mode }),
    }),
};
