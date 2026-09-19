export type ExtractionKind = 'tasks' | 'issues';
export interface ExtractionInput {
  noteContent: string;
  customPrompt?: string;
  provider?: string;
  model?: string;
}
