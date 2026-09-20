type AiSettingsInput = { provider: string; apiKey: string; model: string };
type ExtractionInput = { noteContent: string; customPrompt?: string; provider?: string; model?: string };

export const aiRepository = {
  isAvailable: () => Boolean(window.api?.ai),
  getSettings: () => window.api.ai.getSettings(),
  saveSettings: (input: AiSettingsInput) => window.api.ai.saveSettings(input),
  testConnection: (input: AiSettingsInput) => window.api.ai.testConnection(input),
  extractTasks: (input: ExtractionInput) => window.api.ai.extractTasks(input),
  extractIssues: (input: ExtractionInput) => window.api.ai.extractIssues(input),
};

export const backupRepository = {
  exportJson: () => window.api.backup.exportJson(),
  getDbPath: () => window.api.backup.getDbPath(),
};
