export type NoteType =
  | 'general'
  | 'idea'
  | 'documentation'
  | 'decision'
  | 'debug'
  | 'meeting'
  | 'deployment';

export interface Note {
  id: number;
  projectId: number | null;
  appId?: number | null;
  title: string;
  content?: string | null;
  contentHtml?: string | null;
  images?: string[] | null;
  imagesJson?: string | null;
  noteType: NoteType;
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNoteInput {
  projectId: number | null;
  appId?: number | null;
  title: string;
  content?: string;
  contentHtml?: string;
  images?: string[];
  imagesJson?: string;
  noteType?: NoteType;
  isPinned?: boolean;
}

export interface UpdateNoteInput extends Partial<CreateNoteInput> {
  id: number;
}
