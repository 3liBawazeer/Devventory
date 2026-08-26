export type EntityType = 'project' | 'task' | 'note' | 'issue';

export interface Tag {
  id: number;
  name: string;
  color?: string | null;
}

export interface EntityTag {
  id: number;
  tagId: number;
  entityType: EntityType;
  entityId: number;
}
