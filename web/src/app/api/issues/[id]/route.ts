import { parseBody, parsePositiveInt, withAuth } from '@/server/http/route-handler';
import { IssuesService } from '@/server/features/issues/issues.service';
import { updateIssueSchema } from '@/shared/features/issues/issue.schema';

export const PATCH = withAuth<{ id: string }>(async ({ userId, request }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشكلة');
  const body = await parseBody<Record<string, unknown>>(request);
  const input = updateIssueSchema.parse({ ...body, id });
  return IssuesService.update(userId, input);
});

export const DELETE = withAuth<{ id: string }>(async ({ userId }, params) => {
  const id = parsePositiveInt(params.id, 'معرف المشكلة');
  return IssuesService.delete(userId, id);
});
