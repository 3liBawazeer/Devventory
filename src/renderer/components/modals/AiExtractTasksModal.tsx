import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Sparkles,
  Loader2,
  Trash2,
  ChevronUp,
  ChevronDown,
  Check,
  AlertCircle,
  Wand2,
  ListTodo,
  Settings2,
  Cpu,
} from 'lucide-react';

import { AI_PROVIDERS } from '../../lib/ai-providers';

// Priority config
const PRIORITY_CONFIG: Record<
  string,
  { label: string; className: string; badge: string }
> = {
  urgent: {
    label: 'عاجل',
    className: 'border-rose-500/60 bg-rose-500/10 text-rose-300',
    badge: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  },
  high: {
    label: 'عالية',
    className: 'border-amber-500/60 bg-amber-500/10 text-amber-300',
    badge: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  },
  medium: {
    label: 'متوسطة',
    className: 'border-sky-500/60 bg-sky-500/10 text-sky-300',
    badge: 'bg-sky-500/20 text-sky-300 border border-sky-500/30',
  },
  low: {
    label: 'منخفضة',
    className: 'border-muted/60 bg-muted/20 text-muted-foreground',
    badge: 'bg-muted/20 text-muted-foreground border border-muted/30',
  },
};

export interface ExtractedTask {
  title: string;
  description?: string;
  priority: 'urgent' | 'high' | 'medium' | 'low';
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  noteContent: string;
  noteId: number;
  projectId: number;
  onTasksSaved: () => void;
  onOpenSettings?: () => void;
}

export const AiExtractTasksModal: React.FC<Props> = ({
  isOpen,
  onClose,
  noteContent,
  noteId,
  projectId,
  onTasksSaved,
  onOpenSettings,
}) => {
  const [step, setStep] = useState<'prompt' | 'loading' | 'review' | 'saving' | 'done'>('prompt');
  const [customPrompt, setCustomPrompt] = useState('');
  const [tasks, setTasks] = useState<ExtractedTask[]>([]);
  const [error, setError] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState('');

  // Available active models (only those with API keys saved)
  const [availableProviders, setAvailableProviders] = useState<Array<{ provider: string; model: string }>>([]);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setStep('prompt');
    setTasks([]);
    setError('');

    if (window.api?.ai) {
      window.api.ai.getSettings().then((res: any) => {
        if (res.success && res.data) {
          const saved: Array<{ provider: string; model: string }> = res.data.savedProviders || [];
          // Ollama is always available locally
          if (!saved.some((p) => p.provider === 'ollama')) {
            saved.push({ provider: 'ollama', model: 'deepseek-r1' });
          }
          setAvailableProviders(saved);

          const activeProv = res.data.provider || saved[0]?.provider || 'deepseek';
          const activeMod = res.data.model || saved[0]?.model || 'deepseek-reasoner';

          setSelectedProvider(activeProv);
          setSelectedModel(activeMod);
        }
      }).catch(() => {});
    }
  }, [isOpen]);

  const handleProviderChange = (prov: string) => {
    setSelectedProvider(prov);
    const pObj = AI_PROVIDERS.find((p) => p.id === prov);
    if (pObj && pObj.models.length > 0) {
      setSelectedModel(pObj.models[0]);
    }
  };

  const handleClose = () => {
    setStep('prompt');
    setTasks([]);
    setError('');
    setCustomPrompt('');
    setEditingIndex(null);
    onClose();
  };

  // ── Step 1: Extract ──────────────────────────────────────────────────────
  const handleExtract = async () => {
    setStep('loading');
    setError('');
    try {
      const plainText = noteContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!plainText || plainText.length < 10) {
        setError('الملاحظة فارغة أو قصيرة جداً. أضف محتوى أكثر.');
        setStep('prompt');
        return;
      }

      if (!window.api?.ai) {
        setError('خدمة الذكاء الاصطناعي غير متوفرة. أعد تشغيل التطبيق.');
        setStep('prompt');
        return;
      }

      const res = await window.api.ai.extractTasks({
        noteContent: plainText,
        customPrompt: customPrompt.trim() || undefined,
        provider: selectedProvider,
        model: selectedModel,
      });

      if (!res.success) {
        setError(res.error || 'تعذر الاتصال بالذكاء الاصطناعي');
        setStep('prompt');
        return;
      }

      const extracted: ExtractedTask[] = (res.data as any[])
        .map((t: any) => ({
          title: String(t.title || '').trim(),
          description: t.description ? String(t.description).trim() : undefined,
          priority: (['urgent', 'high', 'medium', 'low'].includes(t.priority) ? t.priority : 'medium') as any,
        }))
        .filter((t) => t.title.length > 0);

      if (extracted.length === 0) {
        setError('لم يتم العثور على مهام قابلة للتنفيذ في هذه الملاحظة.');
        setStep('prompt');
        return;
      }
      setTasks(extracted);
      setStep('review');
    } catch (e: any) {
      setError(e.message || 'خطأ غير متوقع');
      setStep('prompt');
    }
  };

  // ── Task list manipulation ───────────────────────────────────────────────
  const removeTask = (i: number) => setTasks((p) => p.filter((_, idx) => idx !== i));

  const moveTask = (i: number, dir: -1 | 1) => {
    setTasks((p) => {
      const next = [...p];
      const target = i + dir;
      if (target < 0 || target >= next.length) return p;
      [next[i], next[target]] = [next[target], next[i]];
      return next;
    });
  };

  const updatePriority = (i: number, priority: ExtractedTask['priority']) => {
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

  // ── Step 2: Save ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (tasks.length === 0) return;
    setStep('saving');
    try {
      for (const task of tasks) {
        await window.api.tasks.create({
          projectId,
          noteId,
          title: task.title,
          description: task.description,
          priority: task.priority,
          status: 'todo',
        });
      }
      setStep('done');
      setTimeout(() => {
        onTasksSaved();
        handleClose();
      }, 1200);
    } catch (e: any) {
      setError(e.message || 'تعذر حفظ المهام');
      setStep('review');
    }
  };

  const hasConfiguredKeys = availableProviders.filter((p) => p.provider !== 'ollama').length > 0;

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-bold text-purple-400">
            <Sparkles className="h-4 w-4" />
            استخراج مهام بالذكاء الاصطناعي
          </DialogTitle>
        </DialogHeader>

        {/* ── Prompt step ── */}
        {step === 'prompt' && (
          <div className="space-y-4 py-2 text-xs">
            {/* Active Model Selector (Only models with API keys saved) */}
            <div className="space-y-2 p-3 bg-purple-950/20 border border-purple-500/20 rounded-lg">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-purple-300 flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-purple-400" />
                  اختر نموذج الذكاء الاصطناعي
                </label>
                {onOpenSettings && (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onOpenSettings();
                    }}
                    className="text-[10px] text-purple-400 hover:text-purple-300 flex items-center gap-1 hover:underline"
                  >
                    <Settings2 className="h-3 w-3" />
                    إدارة المفاتيح
                  </button>
                )}
              </div>

              {hasConfiguredKeys || availableProviders.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {/* Provider selection */}
                  <select
                    value={selectedProvider}
                    onChange={(e) => handleProviderChange(e.target.value)}
                    className="h-8 rounded-md border border-purple-500/30 bg-background/80 px-2 text-xs font-medium focus:outline-none"
                    style={{ direction: 'rtl' }}
                  >
                    {availableProviders.map((p) => {
                      const pObj = AI_PROVIDERS.find((item) => item.id === p.provider);
                      return (
                        <option key={p.provider} value={p.provider}>
                          {pObj ? pObj.label : p.provider}
                        </option>
                      );
                    })}
                  </select>

                  {/* Model selection */}
                  <select
                    value={selectedModel}
                    onChange={(e) => setSelectedModel(e.target.value)}
                    className="h-8 rounded-md border border-purple-500/30 bg-background/80 px-2 text-xs font-medium focus:outline-none"
                    style={{ direction: 'rtl' }}
                  >
                    {(
                      AI_PROVIDERS.find((p) => p.id === selectedProvider)?.models || [selectedModel]
                    ).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="flex items-center justify-between p-2 bg-amber-500/10 border border-amber-500/20 rounded text-[11px] text-amber-300">
                  <span>لا يوجد مفتاح API مفعل حالياً.</span>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={() => {
                        handleClose();
                        onOpenSettings();
                      }}
                      className="px-2 py-0.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 rounded text-amber-200 font-semibold"
                    >
                      إضافة مفتاح API
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="block font-semibold text-foreground">
                تعليمات إضافية <span className="text-muted-foreground font-normal">(اختياري)</span>
              </label>
              <textarea
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="مثال: ركّز على المهام التقنية فقط، أو استخرج فقط المهام ذات الأولوية العالية..."
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-md px-3 py-2 text-[11px]">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={handleClose}>
                إلغاء
              </Button>
              <Button
                size="sm"
                className="h-7 text-[11px] gap-1.5 bg-purple-600 hover:bg-purple-700 text-white"
                onClick={handleExtract}
              >
                <Wand2 className="h-3.5 w-3.5" />
                استخراج المهام
              </Button>
            </div>
          </div>
        )}

        {/* ── Loading step ── */}
        {step === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <div className="relative">
              <div className="h-14 w-14 rounded-full border-2 border-purple-500/20 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-purple-500 animate-pulse" />
              </div>
              <Loader2 className="absolute -top-1 -right-1 h-5 w-5 text-purple-400 animate-spin" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-semibold text-foreground">
                يحلل الملاحظة عبر {AI_PROVIDERS.find((p) => p.id === selectedProvider)?.label || selectedProvider}...
              </p>
              <p className="text-[11px] text-muted-foreground">جارٍ استخراج المهام القابلة للتنفيذ ({selectedModel})</p>
            </div>
          </div>
        )}

        {/* ── Review step ── */}
        {step === 'review' && (
          <div className="flex flex-col min-h-0 flex-1 gap-3 py-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                تم استخراج <span className="text-foreground font-bold">{tasks.length}</span> مهمة — راجعها وعدّل قبل الحفظ
              </span>
              <button
                type="button"
                className="text-primary hover:underline text-[10px]"
                onClick={() => setStep('prompt')}
              >
                إعادة الاستخراج
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
              {tasks.map((task, i) => {
                const p = PRIORITY_CONFIG[task.priority] || PRIORITY_CONFIG.medium;
                const isEditing = editingIndex === i;
                return (
                  <div
                    key={i}
                    className={`rounded-lg border p-3 space-y-2 transition-all ${p.className}`}
                  >
                    <div className="flex items-start gap-2">
                      {/* Reorder */}
                      <div className="flex flex-col gap-0.5 shrink-0 mt-0.5">
                        <button
                          type="button"
                          onClick={() => moveTask(i, -1)}
                          disabled={i === 0}
                          className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-0.5 rounded"
                        >
                          <ChevronUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveTask(i, 1)}
                          disabled={i === tasks.length - 1}
                          className="text-muted-foreground hover:text-foreground disabled:opacity-20 p-0.5 rounded"
                        >
                          <ChevronDown className="h-3 w-3" />
                        </button>
                      </div>

                      {/* Title / Edit */}
                      <div className="flex-1 min-w-0">
                        {isEditing ? (
                          <Input
                            autoFocus
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => commitEdit(i)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(i);
                              if (e.key === 'Escape') setEditingIndex(null);
                            }}
                            className="h-6 text-xs bg-background/50"
                          />
                        ) : (
                          <p
                            className="text-xs font-semibold cursor-pointer hover:underline"
                            onClick={() => startEdit(i)}
                            title="انقر للتعديل"
                          >
                            {task.title}
                          </p>
                        )}
                        {task.description && !isEditing && (
                          <p className="text-[10px] opacity-75 mt-0.5 leading-relaxed">
                            {task.description}
                          </p>
                        )}
                      </div>

                      {/* Remove */}
                      <button
                        type="button"
                        onClick={() => removeTask(i)}
                        className="shrink-0 text-muted-foreground hover:text-rose-400 transition-colors p-0.5 rounded"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Priority selector */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => updatePriority(i, key as any)}
                          className={`text-[10px] px-2 py-0.5 rounded border font-medium transition-all ${
                            task.priority === key
                              ? cfg.badge + ' ring-1 ring-current'
                              : 'border-muted/40 text-muted-foreground hover:opacity-80'
                          }`}
                        >
                          {cfg.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {error && (
              <div className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-md px-3 py-2 flex gap-2">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {error}
              </div>
            )}

            <div className="flex items-center gap-2 pt-1 shrink-0">
              <Button variant="ghost" size="sm" className="h-7 text-[11px]" onClick={handleClose}>
                إلغاء
              </Button>
              <Button
                size="sm"
                className="h-7 text-[11px] gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white mr-auto"
                onClick={handleSave}
                disabled={tasks.length === 0}
              >
                <ListTodo className="h-3.5 w-3.5" />
                اعتماد وحفظ {tasks.length} مهمة
              </Button>
            </div>
          </div>
        )}

        {/* ── Saving step ── */}
        {step === 'saving' && (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="h-8 w-8 text-emerald-400 animate-spin" />
            <p className="text-sm font-semibold text-foreground">جارٍ حفظ المهام...</p>
          </div>
        )}

        {/* ── Done step ── */}
        {step === 'done' && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <div className="h-14 w-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Check className="h-7 w-7 text-emerald-400" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-bold text-emerald-400">تم حفظ المهام بنجاح!</p>
              <p className="text-[11px] text-muted-foreground">
                تم إضافة {tasks.length} مهمة إلى قائمة مهام الملاحظة
              </p>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
