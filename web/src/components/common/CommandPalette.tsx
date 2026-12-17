"use client";

import { searchRepository } from '@/features/search/data/search.repository';
import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import {
  Search,
  FolderKanban,
  CheckSquare,
  FileText,
  AlertTriangle,
  Server,
  Link as LinkIcon,
  Plus,
} from 'lucide-react';
import { GlobalSearchResults, SearchResultItem } from '@/shared/features/search/search.types';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { modKey } from '../../lib/utils';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectResult: (item: SearchResultItem) => void;
  onQuickAction: (action: 'new_project' | 'new_task' | 'new_note' | 'new_issue' | 'new_service') => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectResult,
  onQuickAction,
}) => {
  const { isRTL, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GlobalSearchResults>({
    projects: [],
    tasks: [],
    issues: [],
    notes: [],
    services: [],
    links: [],
  });

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setResults({
        projects: [],
        tasks: [],
        issues: [],
        notes: [],
        services: [],
        links: [],
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({
        projects: [],
        tasks: [],
        issues: [],
        notes: [],
        services: [],
        links: [],
      });
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchRepository.global(query);
        if (res.success && res.data) {
          setResults(res.data);
        }
      } catch (err) {
        console.error('Failed to execute global search:', err);
      }
    }, 150);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start justify-center pt-20 px-4 animate-in fade-in-0 duration-150">
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-10">
        <Command className="w-full">
          <div className="flex items-center px-4 border-b border-border/80 gap-3">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder={isRTL ? `اكتب للبحث أو اختار إجراء سريع... (${modKey}K)` : `Type to search or choose quick action... (${modKey}K)`}
              className="w-full h-12 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              autoFocus
            />
          </div>

          <Command.List className="max-h-96 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
              {isRTL ? `لا توجد نتائج مطابقة لـ "${query}"` : `No results found for "${query}"`}
            </Command.Empty>

            {/* Quick Actions Group */}
            {!query.trim() && (
              <Command.Group heading={isRTL ? 'إجراءات سريعة' : 'Quick Actions'} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_project');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4 text-sky-400" />
                  <span>{isRTL ? 'إنشاء مشروع جديد' : 'Create New Project'}</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_task');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <CheckSquare className="h-4 w-4 text-emerald-400" />
                  <span>{isRTL ? 'إضافة مهمة جديدة' : 'Add New Task'}</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_note');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <FileText className="h-4 w-4 text-amber-400" />
                  <span>{isRTL ? 'كتابة ملاحظة جديدة' : 'Create New Note'}</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_issue');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                  <span>{isRTL ? 'تسجيل مشكلة جديدة' : 'Report New Issue'}</span>
                </Command.Item>
              </Command.Group>
            )}

            {/* Search Results Sections */}
            {results.projects.length > 0 && (
              <Command.Group heading={t.sidebar.projects} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.projects.map((item) => (
                  <Command.Item
                    key={`project-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FolderKanban className="h-4 w-4 text-sky-400" />
                      <span className="font-semibold">{item.title}</span>
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {isRTL ? 'مشروع' : 'Project'}
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.tasks.length > 0 && (
              <Command.Group heading={t.tasks.title} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.tasks.map((item) => (
                  <Command.Item
                    key={`task-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <CheckSquare className="h-4 w-4 text-emerald-400" />
                      <span>{item.title}</span>
                    </div>
                    {item.projectName && (
                      <span className="text-[10px] text-muted-foreground font-mono">{item.projectName}</span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.issues.length > 0 && (
              <Command.Group heading={t.sidebar.issues} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.issues.map((item) => (
                  <Command.Item
                    key={`issue-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-400" />
                      <span>{item.title}</span>
                    </div>
                    {item.projectName && (
                      <span className="text-[10px] text-muted-foreground font-mono">{item.projectName}</span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.services.length > 0 && (
              <Command.Group heading={t.services.title} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.services.map((item) => (
                  <Command.Item
                    key={`service-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Server className="h-4 w-4 text-purple-400" />
                      <span>{item.title}</span>
                    </div>
                    {item.projectName && (
                      <span className="text-[10px] text-muted-foreground font-mono">{item.projectName}</span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.notes.length > 0 && (
              <Command.Group heading={t.sidebar.notes} className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.notes.map((item) => (
                  <Command.Item
                    key={`note-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center justify-between px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-amber-400" />
                      <span>{item.title}</span>
                    </div>
                    {item.projectName && (
                      <span className="text-[10px] text-muted-foreground font-mono">{item.projectName}</span>
                    )}
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
};
