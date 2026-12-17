"use client";

import { systemGateway } from '@/core/system.gateway';
import { PageHeader } from '@/components/common/PageLayout';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckSquare, FileText, AlertTriangle, Server, Code, Globe, GitBranch, Edit, Plus, Folder, Terminal } from 'lucide-react';
import { ProjectApp } from '@/shared/features/apps/app.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { OpenInAppMenu } from '@/components/common/OpenInAppMenu';
import { useLanguage } from '@/lib/i18n/LanguageContext';

type ContentTab = 'tasks' | 'issues' | 'notes' | 'services';
interface Props {
  app?: ProjectApp;
  initialOverview?: boolean;
  projectName: string;
  activeTab: string;
  counts: Record<ContentTab, number>;
  onTabChange: (tab: ContentTab) => void;
  onBack: () => void;
  onBackToProjects: () => void;
  onEdit: () => void;
  onAdd: (tab: ContentTab) => void;
  children: React.ReactNode;
}

/** A separate application workspace; project controls stay on the parent page. */
export function AppDetailView({ app, initialOverview = true, projectName, activeTab, counts, onTabChange, onBack, onBackToProjects, onEdit, onAdd, children }: Props) {
  const { isRTL, t } = useLanguage();
  const [overview, setOverview] = useState(initialOverview);
  const hasOpenedApp = useRef(false);
  const pageRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (app) {
      setOverview(hasOpenedApp.current ? true : initialOverview);
      hasOpenedApp.current = true;
    }
    if (app) { pageRef.current?.scrollIntoView({ block: 'start' }); titleRef.current?.focus({ preventScroll: true }); }
  }, [app?.id]);
  if (!app) return <>{children}</>;
  const tabs = [
    { id: 'tasks' as const, label: t.tasks.title, icon: CheckSquare, add: isRTL ? 'إضافة مهمة' : 'Add task' },
    { id: 'issues' as const, label: t.sidebar.issues, icon: AlertTriangle, add: isRTL ? 'تسجيل مشكلة' : 'Report issue' },
    { id: 'notes' as const, label: t.sidebar.notes, icon: FileText, add: isRTL ? 'إضافة ملاحظة' : 'Add note' },
    { id: 'services' as const, label: t.services.title, icon: Server, add: isRTL ? 'ربط خدمة' : 'Add service' },
  ];
  const openTab = (tab: ContentTab) => { setOverview(false); onTabChange(tab); };
  const current = tabs.find((tab) => tab.id === activeTab);
  const openUrl = (url: string) => systemGateway.openExternal(url);
  return <section ref={pageRef} className="space-y-6" aria-label={isRTL ? 'صفحة تفاصيل التطبيق' : 'Application details'}>
    <PageHeader title={app.name} titleRef={titleRef}
      description={isRTL ? `مساحة عمل هذا التطبيق في مشروع ${projectName}. كل العناصر هنا مرتبطة به.` : `Workspace for this application in ${projectName}. All items here belong to it.`}
      breadcrumbs={[
        { label: t.projects.title, onClick: onBackToProjects },
        { label: projectName, onClick: onBack },
        { label: t.apps.title, onClick: onBack },
        { label: app.name, onClick: () => setOverview(true) },
        { label: overview ? (isRTL ? 'نظرة عامة' : 'Overview') : current?.label || app.name },
      ]}
      metadata={<><Badge variant="secondary">{isRTL ? 'تطبيق' : 'Application'}</Badge><Badge variant="outline">{t.apps.types[app.appType]}</Badge></>}>
      <Button variant="outline" size="sm" onClick={onBack}>{isRTL ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}{isRTL ? 'العودة للمشروع' : 'Back to project'}</Button>
      <Button variant="outline" size="sm" onClick={onEdit}><Edit className="h-4 w-4" />{isRTL ? 'تعديل التطبيق' : 'Edit app'}</Button>
    </PageHeader>
      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-4">
        <OpenInAppMenu folderPath={app.folderPath} />
        {app.liveUrl && <Button variant="outline" size="sm" onClick={() => openUrl(app.liveUrl!)}><Globe className="h-3.5 w-3.5 me-2" />{isRTL ? 'فتح التطبيق' : 'Open application'}</Button>}
        {app.repoUrl && <Button variant="outline" size="sm" onClick={() => openUrl(app.repoUrl!)}><GitBranch className="h-3.5 w-3.5 me-2" />GitHub</Button>}
      </div>
    <nav className="flex gap-1 overflow-x-auto border-b border-border" aria-label={isRTL ? 'أقسام التطبيق' : 'Application sections'}>
      <button aria-current={overview ? 'page' : undefined} className={`shrink-0 px-4 py-3 text-sm border-b-2 ${overview ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted-foreground'}`} onClick={() => setOverview(true)}>{isRTL ? 'نظرة عامة' : 'Overview'}</button>
      {tabs.map(({ id, label, icon: Icon }) => <button key={id} aria-current={!overview && activeTab === id ? 'page' : undefined} onClick={() => openTab(id)} className={`flex items-center gap-2 shrink-0 px-4 py-3 text-sm border-b-2 ${!overview && activeTab === id ? 'border-primary text-primary font-semibold' : 'border-transparent text-muted-foreground'}`}><Icon className="h-4 w-4" />{label}<span className="rounded bg-secondary px-1.5 text-xs">{counts[id]}</span></button>)}
    </nav>
    {overview ? <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} onClick={() => openTab(id)} className="text-start rounded-xl border border-border bg-card p-4 space-y-3 hover:border-primary/50 hover:bg-primary/5 transition-colors"><div className="flex items-center justify-between text-muted-foreground"><Icon className="h-5 w-5" /><span className="text-2xl font-bold text-foreground">{counts[id]}</span></div><p className="text-sm font-semibold">{label}</p><p className="text-sm text-muted-foreground">{isRTL ? 'عرض المرتبط بهذا التطبيق' : 'View application items'}</p></button>)}
      </div>
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="px-4 py-3 border-b border-border/50">
          <h2 className="font-semibold text-sm">{isRTL ? 'معلومات التطبيق' : 'Application information'}</h2>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 p-4 text-xs">
          <div className="min-w-0 rounded-lg border border-border/60 bg-secondary/25 p-3">
            <dt className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground"><Code className="h-3.5 w-3.5 shrink-0" />{isRTL ? 'التقنيات المستخدمة' : 'Tech stack'}</dt>
            <dd dir="ltr" className="mt-2 min-h-5 font-mono text-start text-foreground break-words">{app.techStack || '—'}</dd>
          </div>
          <div className="min-w-0 rounded-lg border border-border/60 bg-secondary/25 p-3">
            <dt className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground"><Folder className="h-3.5 w-3.5 shrink-0" />{isRTL ? 'مجلد التطبيق' : 'Application folder'}</dt>
            <dd dir="ltr" className="mt-2 min-h-5 font-mono text-start text-foreground break-all" title={app.folderPath || undefined}>{app.folderPath || '—'}</dd>
          </div>
          <div className="min-w-0 rounded-lg border border-border/60 bg-secondary/25 p-3">
            <dt className="flex items-center gap-2 text-[11px] font-semibold text-muted-foreground"><Terminal className="h-3.5 w-3.5 shrink-0" />{isRTL ? 'أمر التشغيل' : 'Run command'}</dt>
            <dd dir="ltr" className="mt-2 min-h-5 font-mono text-start text-foreground break-all">{app.runCommand || '—'}</dd>
          </div>
        </dl>
        {app.notes && <div className="mx-4 mb-4 rounded-lg border border-border/60 bg-secondary/20 p-3"><p className="text-[11px] font-semibold text-muted-foreground mb-1.5 flex items-center gap-2"><FileText className="h-3.5 w-3.5" />{isRTL ? 'ملاحظات التطبيق' : 'Application notes'}</p><p className="text-xs whitespace-pre-wrap leading-relaxed text-foreground/80">{app.notes}</p></div>}
      </div>
    </div> : <div className="space-y-4">
      <div className="flex items-center justify-between gap-3"><div><h2 className="text-base font-bold">{current?.label} — {app.name}</h2><p className="text-sm text-muted-foreground mt-1">{isRTL ? 'العناصر المرتبطة بهذا التطبيق فقط' : 'Items linked to this application only'}</p></div>{current && <Button size="sm" onClick={() => onAdd(current.id)}><Plus className="h-4 w-4 me-2" />{current.add}</Button>}</div>
      {children}
    </div>}
  </section>;
}
