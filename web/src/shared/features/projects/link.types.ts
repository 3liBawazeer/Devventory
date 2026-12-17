export type LinkType =
  | 'github'
  | 'production'
  | 'staging'
  | 'figma'
  | 'notion'
  | 'documentation'
  | 'api_docs'
  | 'hosting'
  | 'database'
  | 'custom';

export interface ProjectLink {
  id: number;
  projectId: number;
  title: string;
  url: string;
  type: LinkType;
  createdAt: string;
}

export interface CreateProjectLinkInput {
  projectId: number;
  title: string;
  url: string;
  type?: LinkType;
}
