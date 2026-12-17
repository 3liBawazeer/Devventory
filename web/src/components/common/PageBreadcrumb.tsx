"use client";

import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../lib/i18n/LanguageContext';

export interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

export function PageBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  const { isRTL } = useLanguage();
  const Separator = isRTL ? ChevronLeft : ChevronRight;
  return <nav aria-label={isRTL ? 'مسار التنقل' : 'Breadcrumb'} className="hidden sm:block">
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-6 text-muted-foreground">
      {items.map((item, index) => {
        const current = index === items.length - 1;
        return <li key={index} className="flex min-w-0 max-w-full items-center gap-2">
          {index > 0 && <Separator aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />}
          {item.onClick && !current
            ? <button type="button" onClick={item.onClick} className="rounded-sm text-start break-words transition-colors hover:text-primary">{item.label}</button>
            : <span aria-current={current ? 'page' : undefined} className={`break-words ${current ? 'font-semibold text-foreground' : ''}`}>{item.label}</span>}
        </li>;
      })}
    </ol>
  </nav>;
}
