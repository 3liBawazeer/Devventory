import { withAuth } from '@/server/http/route-handler';
import { DashboardService } from '@/server/features/dashboard/dashboard.service';

export const GET = withAuth(async ({ userId }) => {
  return DashboardService.getDashboardData(userId);
});
