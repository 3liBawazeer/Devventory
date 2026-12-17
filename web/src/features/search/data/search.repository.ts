import { apiRequest } from '@/lib/api-client';
import type { GlobalSearchResults } from '@/shared/features/search/search.types';

export const searchRepository = {
  global: (query: string) =>
    apiRequest<GlobalSearchResults>(`/api/search?q=${encodeURIComponent(query)}`),
};
