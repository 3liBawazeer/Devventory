import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Sparkles, Check, Loader2, Eye, EyeOff, ExternalLink, AlertCircle } from 'lucide-react';

import { AI_PROVIDERS } from '../../lib/ai-providers';

const PROVIDERS = AI_PROVIDERS;

// Native select to avoid radix context crash
const NativeSelect: React.FC<{
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}> = ({ value, onChange, children }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="flex h-9 w-full items-center rounded-md border border-input bg-background/50 px-3 py-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer text-foreground font-medium"
    style={{ direction: 'rtl' }}
  >
    {children}
  </select>
);

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const AiSettingsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const [provider, setProvider] = useState<string>('deepseek');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('deepseek-reasoner');
  const [showKey, setShowKey] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'ok' | 'error'>('idle');
  const [testError, setTestError] = useState('');
  const [hasExistingKey, setHasExistingKey] = useState(false);

  const selectedProvider = PROVIDERS.find((p) => p.id === provider) ?? PROVIDERS[0];

  // Load saved settings when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setTestResult('idle');
    setTestError('');
    setApiKey('');

    if (!window.api?.ai) {
      setTestError('IPC غائب: يبدو أن التطبيق يحتاج إعادة تشغيل لتفعيل خدمات الذكاء الاصطناعي.');
      return;
    }

    window.api.ai
      .getSettings()
      .then((res: any) => {
        if (res.success && res.data) {
          setProvider(res.data.provider as string);
          setModel(res.data.model);
          setHasExistingKey(res.data.hasKey);
        } else {
          setHasExistingKey(false);
        }
      })
      .catch(() => { });
  }, [isOpen]);

  const handleProviderChange = (newProvider: string) => {
    const p = PROVIDERS.find((p) => p.id === newProvider);
    if (p) {
      setProvider(p.id);
      setModel(p.models[0]);
    }
    setTestResult('idle');
    setTestError('');
  };

  const handleTest = async () => {
    if (provider !== 'ollama' && !apiKey && !hasExistingKey) return;
    if (!window.api?.ai) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsTesting(true);
    setTestResult('idle');
    setTestError('');
    try {
      const res = await window.api.ai.testConnection({
        provider,
        apiKey: apiKey || '',
        model,
      });
      if (res.success) {
        setTestResult('ok');
      } else {
        setTestResult('error');
        setTestError(res.error || 'الاتصال فشل');
      }
    } catch (e: any) {
      setTestResult('error');
      setTestError(e.message || 'خطأ في الاتصال');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    if (provider !== 'ollama' && !apiKey && !hasExistingKey) return;
    if (!window.api?.ai) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsSaving(true);
    setTestError('');
    try {
      const res = await window.api.ai.saveSettings({
        provider,
        apiKey: apiKey || '',
        model,
      });
      if (res.success) {
        onClose();
      } else {
        setTestResult('error');
        setTestError(res.error || 'تعذر حفظ الإعدادات');
      }
    } catch (e: any) {
      setTestResult('error');
      setTestError(e.message || 'خطأ أثناء الحفظ');
    } finally {
      setIsSaving(false);
    }
  };

  const isActionDisabled = provider !== 'ollama' && !apiKey && !hasExistingKey;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-bold text-purple-400">
            <Sparkles className="h-4 w-4" />
            إعدادات المساعد الذكي
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2 text-xs">
          {/* Provider */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-foreground">مزود الذكاء الاصطناعي</label>
            <NativeSelect value={provider} onChange={handleProviderChange}>
              {PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </NativeSelect>
          </div>

          {/* Model */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-foreground">النموذج</label>
            <NativeSelect value={model} onChange={setModel}>
              {selectedProvider.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </NativeSelect>
          </div>

          {/* API Key */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-semibold text-foreground">{selectedProvider.keyLabel}</label>
              <button
                type="button"
                onClick={() => window.api.system.openExternal(selectedProvider.docsUrl)}
                className="text-[10px] text-primary hover:text-primary/80 flex items-center gap-1"
              >
                <ExternalLink className="h-2.5 w-2.5" />
                احصل على المفتاح
              </button>
            </div>

            <div className="relative">
              <Input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  hasExistingKey
                    ? '•••••••• (مفتاح محفوظ — اتركه فارغاً للاحتفاظ به)'
                    : selectedProvider.keyPlaceholder
                }
                className="h-8 pr-8 font-mono text-[11px]"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            {hasExistingKey && !apiKey && (
              <p className="text-[10px] text-emerald-500 flex items-center gap-1 font-medium">
                <Check className="h-3 w-3" />
                مفتاح محفوظ ومشفر محلياً
              </p>
            )}
          </div>

          {/* Test result */}
          {testResult === 'ok' && (
            <div className="flex items-center gap-1.5 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-md px-3 py-2">
              <Check className="h-3.5 w-3.5 shrink-0" />
              <span>الاتصال نجح! النموذج جاهز للاستخدام.</span>
            </div>
          )}
          {testResult === 'error' && (
            <div className="flex items-start gap-1.5 text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-md px-3 py-2">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span className="break-all">{testError}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[11px] gap-1"
              disabled={isActionDisabled || isTesting}
              onClick={handleTest}
            >
              {isTesting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
              اختبار الاتصال
            </Button>

            <Button
              type="button"
              size="sm"
              className="h-7 text-[11px] gap-1 bg-purple-600 hover:bg-purple-700 text-white mr-auto"
              disabled={isActionDisabled || isSaving}
              onClick={handleSave}
            >
              {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
              حفظ الإعدادات
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
