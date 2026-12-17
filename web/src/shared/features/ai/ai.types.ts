export type ExtractionKind = 'tasks' | 'issues';
export interface AiProfile {
  id: string;
  name: string;
  provider: string;
  model: string;
  hasKey: boolean;
}
export interface AiSettingsInput {
  id?: string;
  name: string;
  provider: string;
  model: string;
  apiKey: string;
}
export interface ExtractionInput {
  noteContent: string;
  customPrompt?: string;
  profileId?: string;
  provider?: string;
  model?: string;
}
