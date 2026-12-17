import { HttpError, parseBody, withAuth } from '@/server/http/route-handler';
import { AiService } from '@/server/features/ai/ai.service';
import type { AiSettingsInput } from '@/shared/features/ai/ai.types';

export const GET = withAuth(async ({ userId }) => {
  return AiService.getSettings(userId);
});

export const POST = withAuth(async ({ userId, request }) => {
  const input = await parseBody<AiSettingsInput>(request);
  await AiService.saveSettings(userId, input);
  return null;
});

export const DELETE = withAuth(async ({ userId, request }) => {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) throw new HttpError('معرف النموذج مطلوب', 400);
  await AiService.deleteProfile(userId, id);
  return null;
});
