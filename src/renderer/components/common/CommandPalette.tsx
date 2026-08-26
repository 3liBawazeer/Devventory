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
import { GlobalSearchResults, SearchResultItem } from '@shared/types/search.types';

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
        const res = await window.api.search.global(query);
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
              placeholder="اكتب للبحث أو اختار إجراء سريع... (Cmd+K)"
              className="w-full h-12 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
              autoFocus
            />
          </div>

          <Command.List className="max-h-96 overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-6 text-center text-xs text-muted-foreground">
              لا توجد نتائج مطابقة لـ "{query}"
            </Command.Empty>

            {/* Quick Actions Group */}
            {!query.trim() && (
              <Command.Group heading="إجراءات سريعة" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_project');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <Plus className="h-4 w-4 text-sky-400" />
                  <span>إنشاء مشروع جديد</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_task');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <CheckSquare className="h-4 w-4 text-emerald-400" />
                  <span>إضافة مهمة جديدة</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_note');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <FileText className="h-4 w-4 text-amber-400" />
                  <span>كتابة ملاحظة جديدة</span>
                </Command.Item>

                <Command.Item
                  onSelect={() => {
                    onQuickAction('new_issue');
                    onClose();
                  }}
                  className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                  <span>تسجيل مشكلة جديدة</span>
                </Command.Item>
              </Command.Group>
            )}

            {/* Search Results Sections */}
            {results.projects.length > 0 && (
              <Command.Group heading="المشاريع" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.projects.map((item) => (
                  <Command.Item
                    key={`project-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <FolderKanban className="h-4 w-4 text-sky-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">{item.subtitle}</p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.tasks.length > 0 && (
              <Command.Group heading="المهام" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.tasks.map((item) => (
                  <Command.Item
                    key={`task-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <CheckSquare className="h-4 w-4 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.projectName} - {item.subtitle}
                      </p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.issues.length > 0 && (
              <Command.Group heading="المشاكل" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.issues.map((item) => (
                  <Command.Item
                    key={`issue-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.projectName} - {item.subtitle}
                      </p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.notes.length > 0 && (
              <Command.Group heading="الملاحظات" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.notes.map((item) => (
                  <Command.Item
                    key={`note-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.projectName} - {item.subtitle}
                      </p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.services.length > 0 && (
              <Command.Group heading="الخدمات والاشتراكات" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.services.map((item) => (
                  <Command.Item
                    key={`service-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <Server className="h-4 w-4 text-indigo-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {item.projectName} - {item.subtitle}
                      </p>
                    </div>
                  </Command.Item>
                ))}
              </Command.Group>
            )}

            {results.links.length > 0 && (
              <Command.Group heading="الروابط" className="text-[11px] font-semibold text-muted-foreground px-2 py-1">
                {results.links.map((item) => (
                  <Command.Item
                    key={`link-${item.id}`}
                    onSelect={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="flex items-center gap-3 px-3 py-2 text-xs rounded-lg text-foreground hover:bg-accent cursor-pointer transition-colors"
                  >
                    <LinkIcon className="h-4 w-4 text-sky-400 shrink-0" />
                    <div>
                      <p className="font-medium">{item.title}</p>
                      <p className="text-[11px] text-muted-foreground truncate max-w-md">
                        {item.url}
                      </p>
                    </div>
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
