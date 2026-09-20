import { systemGateway } from '@/core/system.gateway';
import { aiRepository } from '@/features/settings/data/settings.repository';
import React, { useState, useEffect } from 'react';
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
import { Check, Loader2, Eye, EyeOff, ExternalLink, AlertCircle } from 'lucide-react';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { AI_PROVIDERS } from '@/lib/ai-providers';

const PROVIDERS = AI_PROVIDERS;

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const AiSettingsModal: React.FC<Props> = ({ isOpen, onClose }) => {
  const { dir } = useLanguage();
  const [provider, setProvider] = useState<string>('gemini');
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-3.5-flash');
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

    if (!aiRepository.isAvailable()) {
      setTestError('IPC غائب: يبدو أن التطبيق يحتاج إعادة تشغيل لتفعيل خدمات الذكاء الاصطناعي.');
      return;
    }

    aiRepository
      .getSettings()
      .then((res: any) => {
        if (res.success && res.data) {
          setProvider(res.data.provider as string || 'gemini');
          setModel(res.data.model || 'gemini-3.5-flash');
          setHasExistingKey(res.data.hasKey);
        } else {
          setHasExistingKey(false);
        }
      })
      .catch(() => { });
  }, [isOpen]);

  const handleProviderChange = (newProvider: string) => {
    const p = PROVIDERS.find((item) => item.id === newProvider);
    if (p) {
      setProvider(p.id);
      setModel(p.models[0]);
    }
    setTestResult('idle');
    setTestError('');
  };

  const handleTest = async () => {
    if (provider !== 'ollama' && !apiKey && !hasExistingKey) return;
    if (!aiRepository.isAvailable()) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsTesting(true);
    setTestResult('idle');
    setTestError('');
    try {
      const res = await aiRepository.testConnection({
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
    if (!aiRepository.isAvailable()) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsSaving(true);
    setTestError('');
    try {
      const res = await aiRepository.saveSettings({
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
      <DialogContent className="max-w-md text-start" dir={dir}>
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-start">
            إعدادات المساعد الذكي
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground text-start">
            تكوين مفاتيح API ونماذج الذكاء الاصطناعي المفضلة
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 text-xs pt-1 text-start" dir={dir}>
          {/* Provider */}
          <div>
            <label className="block font-semibold mb-1 text-start">مزود الخدمة</label>
            <Select value={provider} onValueChange={handleProviderChange}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Model */}
          <div>
            <label className="block font-semibold mb-1 text-start">النموذج الافتراضي</label>
            <Select value={model} onValueChange={setModel}>
              <SelectTrigger className="h-9 text-xs font-mono">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {selectedProvider.models.map((m) => (
                  <SelectItem key={m} value={m} className="font-mono text-xs">
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* API Key */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block font-semibold text-start">{selectedProvider.keyLabel}</label>
              <button
                type="button"
                onClick={() => systemGateway.openExternal(selectedProvider.docsUrl)}
                className="text-[11px] text-primary hover:underline flex items-center gap-1 font-medium"
              >
                <ExternalLink className="h-3 w-3" />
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
                className="h-9 pe-9 font-mono text-xs text-start"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {hasExistingKey && !apiKey && (
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 font-medium mt-1">
                <Check className="h-3.5 w-3.5" />
                مفتاح محفوظ ومشفّر محلياً
              </p>
            )}
          </div>

          {/* Test result */}
          {testResult === 'ok' && (
            <div className="flex items-center gap-2 text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-md p-2.5 text-xs text-start">
              <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span className="font-medium">الاتصال نجح! النموذج جاهز للعمل.</span>
            </div>
          )}
          {testResult === 'error' && (
            <div className="flex items-start gap-2 text-destructive bg-destructive/10 border border-destructive/20 rounded-md p-2.5 text-xs text-start">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="break-all">{testError}</span>
            </div>
          )}

          {/* Actions */}
          <DialogFooter className="pt-4 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1.5"
              disabled={isActionDisabled || isTesting}
              onClick={handleTest}
            >
              {isTesting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              اختبار الاتصال
            </Button>

            <Button
              type="button"
              size="sm"
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-medium"
              disabled={isActionDisabled || isSaving}
              onClick={handleSave}
            >
              {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin ms-1" />}
              حفظ الإعدادات
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
};
