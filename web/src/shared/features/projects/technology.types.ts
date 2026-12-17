export interface Technology {
  id: number;
  name: string;
  category?: string | null;
  iconName?: string | null;
}

export interface CreateTechnologyInput {
  name: string;
  category?: string;
  iconName?: string;
}
