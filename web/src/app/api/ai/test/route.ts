import { parseBody, withAuth } from '@/server/http/route-handler';
import { AiService } from '@/server/features/ai/ai.service';
import type { AiSettingsInput } from '@/shared/features/ai/ai.types';

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody<AiSettingsInput>(request);
  return AiService.testConnection(userId, input);
});
