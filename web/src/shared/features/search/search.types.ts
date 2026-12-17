export type SearchCategory = 'project' | 'task' | 'issue' | 'note' | 'service' | 'link';

export interface SearchResultItem {
  id: number;
  category: SearchCategory;
  title: string;
  subtitle?: string;
  projectId?: number | null;
  projectName?: string;
  url?: string;
  metadata?: Record<string, unknown>;
}

export interface GlobalSearchResults {
  projects: SearchResultItem[];
  tasks: SearchResultItem[];
  issues: SearchResultItem[];
  notes: SearchResultItem[];
  services: SearchResultItem[];
  links: SearchResultItem[];
}
