export type AppScopeFilter = 'all' | 'project' | `app:${number}`;

export function appIdForScope(scope: AppScopeFilter): number | null {
  return scope.startsWith('app:') ? Number(scope.slice(4)) : null;
}

export function matchesAppScope(item: { appId?: number | null; appIds?: number[] }, scope: AppScopeFilter) {
  if (scope === 'all') return true;
  if (scope === 'project') return item.appId == null && !item.appIds?.length;
  const appId = appIdForScope(scope);
  return item.appId === appId || (appId !== null && !!item.appIds?.includes(appId));
}
