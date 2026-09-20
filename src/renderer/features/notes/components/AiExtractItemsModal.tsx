import { aiRepository } from '@/features/settings/data/settings.repository';
import { issuesRepository } from '@/features/issues/data/issues.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { ExtractionKind } from '@shared/features/ai/ai.types';
import { TaskPriority } from '@shared/features/tasks/task.types';
import { IssuePriority, IssueSeverity } from '@shared/features/issues/issue.types';
import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select';
import {
  Loader2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  AlertCircle,
  Pencil,
} from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AI_PROVIDERS } from '@/lib/ai-providers';

// Standard priority configuration matching project design
const PRIORITY_CONFIG: Record<
  string,
  {
    label: string;
    borderAccent: string;
    activeBadge: string;
  }
> = {
  critical: {
    label: 'حرجة',
    borderAccent: 'border-s-4 border-s-rose-500',
    activeBadge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 font-semibold',
  },
  urgent: {
    label: 'عاجل',
    borderAccent: 'border-s-4 border-s-rose-500',
    activeBadge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40 font-semibold',
  },
  high: {
    label: 'عالية',
    borderAccent: 'border-s-4 border-s-amber-500',
    activeBadge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 font-semibold',
  },
  medium: {
    label: 'متوسطة',
    borderAccent: 'border-s-4 border-s-sky-500',
    activeBadge: 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border-sky-500/40 font-semibold',
  },
  low: {
    label: 'منخفضة',
    borderAccent: 'border-s-4 border-s-slate-400 dark:border-s-slate-600',
    activeBadge: 'bg-muted text-foreground border-border font-semibold',
  },
};

// Arabic pluralization helper
const formatItemCount = (count: number, isIssues: boolean) => {
  if (isIssues) {
    if (count === 1) return 'مشكلة واحدة';
    if (count === 2) return 'مشكلتان';
    if (count >= 3 && count <= 10) return `${count} مشاكل`;
    return `${count} مشكلة`;
  } else {
    if (count === 1) return 'مهمة واحدة';
    if (count === 2) return 'مهمتان';
    if (count >= 3 && count <= 10) return `${count} مهام`;
    return `${count} مهمة`;
  }
};

export interface ExtractedItem {
  title: string;
  description?: string;
  priority: TaskPriority | IssuePriority;
  severity?: IssueSeverity;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  noteContent: string;
  noteId: number;
  projectId: number | null;
  appId?: number | null;
  kind: ExtractionKind;
  onItemsSaved: () => void;
  onOpenSettings?: () => void;
  noteTitle?: string;
}

export const AiExtractItemsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  noteContent,
  noteId,
  projectId,
  appId,
  kind,
  onItemsSaved,
  onOpenSettings,
  noteTitle,
}) => {
  const { dir } = useLanguage();
  const isIssues = kind === 'issues';
  const plural = isIssues ? 'المشاكل' : 'المهام';
  const singular = isIssues ? 'مشكلة' : 'مهمة';
  const [step, setStep] = useState<'prompt' | 'loading' | 'review' | 'saving' | 'done'>('prompt');
  const [customPrompt, setCustomPrompt] = useState('');
  const [tasks, setTasks] = useState<ExtractedItem[]>([]);
  const [error, setError] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItemTitle, setNewItemTitle] = useState('');
  const extractionRequest = useRef(0);

  // Available active models
  const [availableProviders, setAvailableProviders] = useState<Array<{ provider: string; model: string }>>([
    { provider: 'gemini', model: 'gemini-3.5-flash' },
  ]);
  const [selectedProvider, setSelectedProvider] = useState<string>('gemini');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.5-flash');

  // Extract clean text and word count
  const { plainText, wordCount } = useMemo(() => {
    const text = noteContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const count = text ? text.split(/\s+/).length : 0;
    return { plainText: text, wordCount: count };
  }, [noteContent]);

  useEffect(() => {
    extractionRequest.current++;
    if (!isOpen) return;
    let active = true;
    setStep('prompt');
    setTasks([]);
    setError('');
    setIsAddingItem(false);
    setNewItemTitle('');

    if (aiRepository.isAvailable()) {
      aiRepository.getSettings().then((res: any) => {
        if (!active) return;
        if (res.success && res.data) {
          const saved: Array<{ provider: string; model: string }> = res.data.savedProviders || [];
          if (!saved.some((p) => p.provider === 'ollama')) {
            saved.push({ provider: 'ollama', model: 'deepseek-r1' });
          }
          setAvailableProviders(saved.length > 0 ? saved : [{ provider: 'gemini', model: 'gemini-3.5-flash' }]);

          const activeProv = res.data.provider || saved[0]?.provider || 'gemini';
          const activeMod = res.data.model || saved[0]?.model || 'gemini-3.5-flash';

          setSelectedProvider(activeProv);
          setSelectedModel(activeMod);
        }
      }).catch(() => {});
    }
    return () => { active = false; extractionRequest.current++; };
  }, [isOpen, kind]);

  const handleProviderChange = (prov: string) => {
    setSelectedProvider(prov);
    const pObj = AI_PROVIDERS.find((p) => p.id === prov);
    if (pObj && pObj.models.length > 0) {
      setSelectedModel(pObj.models[0]);
    }
  };

  const handleClose = () => {
    if (step === 'saving') return;
    extractionRequest.current++;
    setStep('prompt');
    setTasks([]);
    setError('');
    setCustomPrompt('');
    setEditingIndex(null);
    setIsAddingItem(false);
    setNewItemTitle('');
    onClose();
  };

  // ── Step 1: Extract ──────────────────────────────────────────────────────
  const handleExtract = async () => {
    const request = ++extractionRequest.current;
    setStep('loading');
    setError('');
    try {
      if (!plainText || plainText.length < 10) {
        setError('الملاحظة فارغة أو قصيرة جداً.');
        setStep('prompt');
        return;
      }

      if (!aiRepository.isAvailable()) {
        setError('خدمة الذكاء الاصطناعي غير متوفرة حالياً.');
        setStep('prompt');
        return;
      }

      const extract = isIssues ? aiRepository.extractIssues : aiRepository.extractTasks;
      const res = await extract({
        noteContent: plainText,
        customPrompt: customPrompt.trim() || undefined,
        provider: selectedProvider,
        model: selectedModel,
      });
      if (request !== extractionRequest.current) return;

      if (!res.success) {
        setError(res.error || 'تعذر الاتصال بالخدمة. تحقق من مفتاح API.');
        setStep('prompt');
        return;
      }

      const extracted: ExtractedItem[] = (res.data as any[])
        .map((t: any) => ({
          title: String(t.title || '').trim(),
          description: t.description ? String(t.description).trim() : undefined,
          priority: ([isIssues ? 'critical' : 'urgent', 'high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium') as ExtractedItem['priority'],
          severity: isIssues ? (['critical', 'high', 'medium', 'low'].includes(t.severity) ? t.severity : 'medium') : undefined,
        }))
        .filter((t) => t.title.length > 0);

      if (extracted.length === 0) {
        setError(isIssues ? 'لم يتم العثور على مشاكل في هذه الملاحظة.' : 'لم يتم العثور على مهام في هذه الملاحظة.');
        setStep('prompt');
        return;
      }
      setTasks(extracted);
      setStep('review');
    } catch (e: any) {
      if (request !== extractionRequest.current) return;
      setError(e.message || 'حدث خطأ غير متوقع');
      setStep('prompt');
    }
  };

  // ── Task list manipulation ───────────────────────────────────────────────
  const removeTask = (i: number) => setTasks((p) => p.filter((_, idx) => idx !== i));

  const moveTask = (i: number, dirVal: -1 | 1) => {
    setTasks((p) => {
      const next = [...p];
      const target = i + dirVal;
      if (target < 0 || target >= next.length) return p;
      [next[i], next[target]] = [next[target], next[i]];
      return next;
    });
  };

  const updatePriority = (i: number, priority: ExtractedItem['priority']) => {
    setTasks((p) => p.map((t, idx) => (idx === i ? { ...t, priority } : t)));
  };

  const startEdit = (i: number) => {
    setEditingIndex(i);
    setEditTitle(tasks[i].title);
  };

  const commitEdit = (i: number) => {
    if (editTitle.trim()) {
      setTasks((p) => p.map((t, idx) => (idx === i ? { ...t, title: editTitle.trim() } : t)));
    }
    setEditingIndex(null);
  };

  const handleAddNewItem = () => {
    if (!newItemTitle.trim()) return;
    setTasks((prev) => [
      ...prev,
      {
        title: newItemTitle.trim(),
        priority: 'medium',
        severity: isIssues ? 'medium' : undefined,
      },
    ]);
    setNewItemTitle('');
    setIsAddingItem(false);
  };

  // ── Step 2: Save ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (tasks.length === 0) return;
    setStep('saving');
    try {
      const remaining = [...tasks];
      try {
        while (remaining.length) {
          const task = remaining[0];
          const common = { projectId, appId, noteId, title: task.title, description: task.description };
          const response = isIssues
            ? await issuesRepository.create({ ...common, priority: task.priority as IssuePriority, severity: task.severity || 'medium', status: 'open' })
            : await tasksRepository.create({ ...common, priority: task.priority as TaskPriority, status: 'todo' });
          if (!response.success) throw new Error(response.error || `تعذر حفظ ${singular}`);
          remaining.shift();
        }
      } catch (error) {
        setTasks(remaining);
        onItemsSaved();
        throw error;
      }
      setStep('done');
      setTimeout(() => {
        onItemsSaved();
        handleClose();
      }, 1000);
    } catch (e: any) {
      setError(e.message || `تعذر حفظ ${plural}`);
      setStep('review');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg text-start" dir={dir}>
        {/* Header matching standard project modal style */}
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-start">
            استخلاص {plural}
          </DialogTitle>
          {noteTitle && (
            <DialogDescription className="text-xs text-muted-foreground text-start">
              الملاحظة: {noteTitle}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* ── Prompt Step: Clean, standard form matching the project ── */}
        {step === 'prompt' && (
          <div className="space-y-3.5 text-xs pt-1 text-start" dir={dir}>
            {/* Model & Provider selection using project Radix Select for perfect RTL */}
            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="block font-semibold mb-1 text-start">المزود</label>
                <Select
                  value={selectedProvider || 'gemini'}
                  onValueChange={handleProviderChange}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="اختر المزود..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableProviders.map((p) => {
                      const pObj = AI_PROVIDERS.find((item) => item.id === p.provider);
                      return (
                        <SelectItem key={p.provider} value={p.provider}>
                          {pObj ? pObj.name : p.provider}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-start">النموذج</label>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onOpenSettings();
                      }}
                      className="text-[11px] text-primary hover:underline font-medium"
                    >
                      إدارة المفاتيح
                    </button>
                  )}
                </div>
                <Select
                  value={selectedModel || 'gemini-3.5-flash'}
                  onValueChange={(val) => setSelectedModel(val)}
                >
                  <SelectTrigger className="h-9 text-xs font-mono">
                    <SelectValue placeholder="اختر النموذج..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(
                      AI_PROVIDERS.find((p) => p.id === selectedProvider)?.models || (selectedModel ? [selectedModel] : [])
                    ).map((m) => (
                      <SelectItem key={m} value={m} className="font-mono text-xs">
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Custom instructions */}
            <div>
              <label className="block font-semibold mb-1 text-start">
                تعليمات إضافية <span className="text-muted-foreground font-normal">(اختياري)</span>
              </label>
              <textarea
                dir={dir}
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                rows={3}
                placeholder={
                  isIssues
                    ? 'مثال: ركّز على أخطاء واجهة المستخدم ومشاكل تسجيل الدخول...'
                    : 'مثال: ركّز على المهام التقنية ذات الأولوية العالية وقسمها لخطوات واضحة...'
                }
                className="w-full rounded-md border border-input bg-background/50 p-2.5 text-xs outline-none focus:ring-1 focus:ring-ring resize-none text-start"
              />
            </div>

            {/* Error message */}
            {error && (
              <div className="flex items-start gap-2 text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-2.5 text-xs text-start">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Standard project footer */}
            <DialogFooter className="pt-4 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={handleClose}>
                إلغاء
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                onClick={handleExtract}
                disabled={wordCount < 3}
              >
                استخلاص {plural}
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* ── Loading Step: Simple, clean loader ── */}
        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3" dir={dir}>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-semibold text-foreground">جارٍ استخلاص {plural}...</p>
            <p className="text-xs text-muted-foreground font-mono">{selectedModel}</p>
          </div>
        )}

        {/* ── Review Step: Clean, standard item cards with full RTL ── */}
        {step === 'review' && (
          <div className="flex flex-col min-h-0 flex-1 gap-3 pt-1 text-xs text-start" dir={dir}>
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <span className="text-muted-foreground">
                تم استخلاص <span className="font-bold text-foreground">{tasks.length}</span> {formatItemCount(tasks.length, isIssues)} — راجعها قبل الحفظ
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingItem((v) => !v)}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  + إضافة {singular}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('prompt')}
                  className="text-xs text-muted-foreground hover:text-foreground"
                >
                  إعادة الاستخلاص
                </button>
              </div>
            </div>

            {/* Quick Add */}
            {isAddingItem && (
              <div className="flex items-center gap-2 p-2 bg-muted/40 border border-border rounded-md">
                <Input
                  autoFocus
                  dir={dir}
                  placeholder={`عنوان ال${singular} الجديدة...`}
                  value={newItemTitle}
                  onChange={(e) => setNewItemTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddNewItem();
                    if (e.key === 'Escape') setIsAddingItem(false);
                  }}
                  className="h-8 text-xs text-start"
                />
                <Button size="sm" className="h-8 px-3 text-xs bg-primary" onClick={handleAddNewItem}>
                  إضافة
                </Button>
                <Button variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => setIsAddingItem(false)}>
                  إلغاء
                </Button>
              </div>
            )}

            {/* Items List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[50vh] pr-1">
              {tasks.map((task, i) => {
                const p = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
                const isEditing = editingIndex === i;
                return (
                  <div
                    key={i}
                    className={`rounded-lg border border-border ${p.borderAccent} bg-card p-3 space-y-2 transition-all`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex-1 min-w-0 text-start">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <Input
                              autoFocus
                              dir={dir}
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onBlur={() => commitEdit(i)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitEdit(i);
                                if (e.key === 'Escape') setEditingIndex(null);
                              }}
                              className="h-7 text-xs text-start"
                            />
                            <Button size="sm" className="h-7 px-2.5 text-xs bg-primary" onClick={() => commitEdit(i)}>
                              حفظ
                            </Button>
                          </div>
                        ) : (
                          <div
                            className="group flex items-start gap-1.5 cursor-pointer"
                            onClick={() => startEdit(i)}
                            title="انقر للتعديل"
                          >
                            <p className="text-xs font-semibold leading-relaxed text-foreground hover:text-primary transition-colors text-start">
                              {task.title}
                            </p>
                            <Pencil className="h-3 w-3 text-muted-foreground/40 group-hover:text-primary opacity-0 group-hover:opacity-100 transition-opacity mt-0.5 shrink-0" />
                          </div>
                        )}

                        {task.description && !isEditing && (
                          <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed text-start">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Controls on end side */}
                      <div className="flex items-center gap-0.5 shrink-0 text-muted-foreground ms-2">
                        <button
                          type="button"
                          onClick={() => moveTask(i, -1)}
                          disabled={i === 0}
                          title="تحريك لأعلى"
                          className="p-0.5 hover:text-foreground disabled:opacity-20 rounded"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTask(i, 1)}
                          disabled={i === tasks.length - 1}
                          title="تحريك لأسفل"
                          className="p-0.5 hover:text-foreground disabled:opacity-20 rounded"
                        >
                          <ChevronDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeTask(i)}
                          title="حذف"
                          className="p-0.5 hover:text-destructive rounded ms-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/40">
                      {isIssues && (
                        <div className="flex items-center gap-1.5 text-[11px]">
                          <span className="text-muted-foreground">الخطورة:</span>
                          <Select
                            value={task.severity || 'medium'}
                            onValueChange={(val: any) =>
                              setTasks((items) =>
                                items.map((item, index) =>
                                  index === i ? { ...item, severity: val as IssueSeverity } : item
                                )
                              )
                            }
                          >
                            <SelectTrigger className="h-6 w-24 text-[11px]">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="low">منخفضة</SelectItem>
                              <SelectItem value="medium">متوسطة</SelectItem>
                              <SelectItem value="high">عالية</SelectItem>
                              <SelectItem value="critical">حرجة</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className="flex items-center gap-1.5 ms-auto">
                        <span className="text-[11px] text-muted-foreground">الأولوية:</span>
                        <div className="flex items-center gap-1">
                          {Object.entries(PRIORITY_CONFIG)
                            .filter(([key]) => key !== (isIssues ? 'urgent' : 'critical'))
                            .map(([key, cfg]) => {
                              const isSelected = task.priority === key;
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => updatePriority(i, key as any)}
                                  className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                                    isSelected
                                      ? cfg.activeBadge
                                      : 'border-border text-muted-foreground hover:text-foreground'
                                  }`}
                                >
                                  {cfg.label}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-2.5 flex items-center gap-2 text-start">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <DialogFooter className="pt-4 border-t border-border/60">
              <Button type="button" variant="outline" size="sm" onClick={handleClose}>
                إلغاء
              </Button>
              <Button
                type="button"
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
                onClick={handleSave}
                disabled={tasks.length === 0}
              >
                اعتماد وحفظ ({formatItemCount(tasks.length, isIssues)})
              </Button>
            </DialogFooter>
          </div>
        )}

        {/* ── Saving Step ── */}
        {step === 'saving' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3" dir={dir}>
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm font-semibold text-foreground">جارٍ حفظ {plural}...</p>
          </div>
        )}

        {/* ── Done Step ── */}
        {step === 'done' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3" dir={dir}>
            <div className="h-12 w-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600">
              <Check className="h-6 w-6" />
            </div>
            <p className="text-sm font-bold text-foreground">تم حفظ {plural} بنجاح</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
