"use client";

import { PageBreadcrumb, BreadcrumbItem } from './PageBreadcrumb';
import React from 'react';
import { Loader2, Search, SearchX, AlertCircle } from 'lucide-react';
import { Input } from '../ui/input';
import { EmptyState } from './EmptyState';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export function PageHeader({ title, description, count, breadcrumbs, metadata, titleRef, titleContent, children }: {
  title: string;
  description?: string;
  count?: number;
  breadcrumbs?: BreadcrumbItem[];
  metadata?: React.ReactNode;
  titleRef?: React.Ref<HTMLHeadingElement>;
  titleContent?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const { t } = useLanguage();
  return <header className="space-y-1.5 sm:space-y-3">
    <PageBreadcrumb items={breadcrumbs ?? [{ label: t.common.appName }, { label: title }]} />
    <div className="page-header">
      <div className={`min-w-0 flex-1 space-y-1 sm:space-y-2 ${titleContent ? 'basis-full lg:basis-64' : ''}`}>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <h1 ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={`page-title break-words outline-none ${titleContent ? 'w-full min-w-0' : ''}`}>{titleContent ?? title}</h1>
          {count !== undefined && <span className="rounded-md bg-secondary px-2 py-1 text-xs font-semibold tabular-nums">{count}</span>}
          {metadata && <div className="flex flex-wrap items-center gap-2">{metadata}</div>}
        </div>
        {description && <p className="page-description">{description}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  </header>;
}

export function SearchField({ value, onChange, placeholder, className }: { value: string; onChange: (value: string) => void; placeholder: string; className?: string }) {
  return <div className={`relative w-full sm:w-56 md:w-64 shrink-0 ${className ?? ''}`}>
    <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground pointer-events-none" />
    <Input type="search" aria-label={placeholder} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-8 sm:h-9 ps-9 text-xs sm:text-sm" />
  </div>;
}

export function FilterTabs({ tabs, value, onChange }: { tabs: { id: string; label: string }[]; value: string; onChange: (value: string) => void }) {
  const { isRTL } = useLanguage();
  return <div role="group" aria-label={isRTL ? 'تصفية حسب الحالة' : 'Filter by status'} className="filter-tabs shrink-0">
    {tabs.map((tab) => <button type="button" key={tab.id} aria-pressed={value === tab.id} onClick={() => onChange(tab.id)} className={`filter-tab ${value === tab.id ? 'filter-tab-active' : ''}`}>{tab.label}</button>)}
  </div>;
}

export function LoadingState() {
  const { t } = useLanguage();
  return <div role="status" className="flex min-h-48 items-center justify-center gap-3 rounded-xl border border-border bg-card text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin text-primary" /><span>{t.common.loading}</span></div>;
}

export function NoResults({ onReset }: { onReset: () => void }) {
  const { isRTL } = useLanguage();
  return <EmptyState icon={SearchX} title={isRTL ? 'لا توجد نتائج مطابقة' : 'No matching results'} description={isRTL ? 'جرّب كلمة بحث أخرى أو أعد ضبط التصفية.' : 'Try another search or reset your filters.'} actionLabel={isRTL ? 'مسح البحث والتصفية' : 'Reset search and filters'} onAction={onReset} />;
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  const { isRTL } = useLanguage();
  return <div role="alert"><EmptyState icon={AlertCircle} title={isRTL ? 'تعذر تحميل البيانات' : 'Unable to load data'} description={message} actionLabel={isRTL ? 'إعادة المحاولة' : 'Try again'} onAction={onRetry} /></div>;
}
