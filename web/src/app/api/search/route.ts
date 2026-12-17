import { withAuth } from '@/server/http/route-handler';
import { SearchService } from '@/server/features/search/search.service';

export const GET = withAuth(async ({ userId, request }) => {
  const q = request.nextUrl.searchParams.get('q') || '';
  return SearchService.searchAll(userId, q);
});
