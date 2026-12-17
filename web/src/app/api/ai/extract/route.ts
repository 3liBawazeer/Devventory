import { HttpError, parseBody, withAuth } from '@/server/http/route-handler';
import { AiService } from '@/server/features/ai/ai.service';
import type { ExtractionInput, ExtractionKind } from '@/shared/features/ai/ai.types';

export const POST = withAuth(async ({ userId, request }) => {
  const body = await parseBody<ExtractionInput & { kind: ExtractionKind }>(request);
  if (body.kind !== 'tasks' && body.kind !== 'issues') {
    throw new HttpError('نوع الاستخلاص غير صالح', 400);
  }
  return AiService.extract(userId, body.kind, body);
});
