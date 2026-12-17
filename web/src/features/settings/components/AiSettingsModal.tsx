"use client";

import React, { useEffect, useState } from 'react';
import { AiProfile } from '@/shared/features/ai/ai.types';
import { aiRepository } from '../data/settings.repository';
import { systemGateway } from '@/core/system.gateway';
import { AI_PROVIDERS } from '@/lib/ai-providers';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';

interface Props { isOpen: boolean; onClose: () => void; profile?: AiProfile | null; onSaved?: () => void }
export const AiSettingsModal: React.FC<Props> = ({ isOpen, onClose, profile, onSaved }) => {
  const { dir } = useLanguage();
  const [name, setName] = useState('');
  const [provider, setProvider] = useState(AI_PROVIDERS[0].id);
  const [model, setModel] = useState(AI_PROVIDERS[0].models[0]);
  const [customModel, setCustomModel] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const [error, setError] = useState('');
  const [tested, setTested] = useState(false);
  const selected = AI_PROVIDERS.find(p => p.id === provider);
  const hasKey = profile?.provider === provider && profile.hasKey;
  useEffect(() => {
    if (!isOpen) return;
    setName(profile?.name || ''); setProvider(profile?.provider || AI_PROVIDERS[0].id);
    setCustomModel(Boolean(profile && !AI_PROVIDERS.find(p => p.id === profile.provider)?.models.includes(profile.model)));
    setModel(profile?.model || AI_PROVIDERS[0].models[0]); setApiKey('');
    setError(''); setTested(false);
  }, [isOpen, profile]);
  const valid = name.trim() && model.trim() && (apiKey.trim() || hasKey);
  const run = async (action: 'save' | 'test') => {
    if (!valid || busy) return;
    setBusy(action); setError(''); setTested(false);
    try {
      if (!aiRepository.isAvailable()) throw new Error('خدمة الذكاء الاصطناعي غير متاحة. أعد تشغيل التطبيق.');
      const input = { id: profile?.id, name: name.trim(), provider, model: model.trim(), apiKey: apiKey.trim() };
      const res = await (action === 'save' ? aiRepository.saveSettings(input) : aiRepository.testConnection(input));
      if (!res.success) throw new Error(res.error || 'تعذر إكمال العملية');
      if (action === 'save') { onSaved?.(); onClose(); } else setTested(true);
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذر إكمال العملية'); }
    finally { setBusy(null); }
  };
  const changed = () => { setTested(false); setError(''); };
  return <Dialog open={isOpen} onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent className="max-w-md" dir={dir}>
      <DialogHeader><DialogTitle>{profile ? 'تعديل النموذج' : 'إضافة نموذج'}</DialogTitle>
        <DialogDescription>سمّ النموذج وأضف مفتاحه ليظهر في أدوات الملاحظات.</DialogDescription></DialogHeader>
      <form className="space-y-4 text-sm" onSubmit={e => { e.preventDefault(); void run('save'); }}>
        <fieldset disabled={Boolean(busy)} className="space-y-4">
          <div><label htmlFor="ai-name" className="block mb-1.5">الاسم</label><Input id="ai-name" value={name} onChange={e => { setName(e.target.value); changed(); }} placeholder="مثال: مساعد العمل" maxLength={100} autoFocus /></div>
          <div><label className="block mb-1.5">مزود الخدمة</label><Select value={provider} onValueChange={value => { setProvider(value); setCustomModel(false); setModel(AI_PROVIDERS.find(p => p.id === value)?.models[0] || ''); setApiKey(''); changed(); }} disabled={Boolean(busy)}>
            <SelectTrigger aria-label="مزود الخدمة"><SelectValue /></SelectTrigger><SelectContent>
              {!selected && <SelectItem value={provider}>{provider}</SelectItem>}
              {AI_PROVIDERS.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent></Select></div>
          <div><label htmlFor="ai-model" className="block mb-1.5">النموذج</label>
            <Select value={customModel ? '__custom__' : model} disabled={Boolean(busy)} onValueChange={value => {
              setCustomModel(value === '__custom__'); setModel(value === '__custom__' ? '' : value); changed();
            }}>
              <SelectTrigger id="ai-model" className="text-xs"><SelectValue placeholder="اختر النموذج" /></SelectTrigger>
              <SelectContent>{selected?.models.map(m => <SelectItem key={m} value={m} className="text-xs">
                <bdi>{m}</bdi>{selected.modelHints?.[m] && <span className="text-muted-foreground"> · {selected.modelHints[m]}</span>}
              </SelectItem>)}<SelectItem value="__custom__">نموذج آخر (إدخال يدوي)</SelectItem></SelectContent>
            </Select>
            {customModel && <Input className="mt-2" aria-label="معرّف النموذج" dir="ltr" value={model} onChange={e => { setModel(e.target.value); changed(); }} placeholder="اكتب معرّف النموذج لدى المزود" />}
            <p className="mt-1 text-xs text-muted-foreground">ابدأ بخيار اقتصادي لتحليل الملاحظات واستخراج المهام.</p>
            {selected?.modelNote && <p className="mt-1 text-xs text-muted-foreground">{selected.modelNote}</p>}</div>
          <div><div className="flex justify-between items-center mb-1.5"><label htmlFor="ai-key">API Key</label>
            {selected && <button type="button" className="text-xs text-primary hover:underline" onClick={() => systemGateway.openExternal(selected.docsUrl)}>الحصول على مفتاح</button>}</div>
            <Input id="ai-key" dir="ltr" type="text" autoComplete="off" spellCheck={false} value={apiKey} onChange={e => { setApiKey(e.target.value); changed(); }} placeholder={hasKey ? 'اتركه فارغاً للاحتفاظ بالمفتاح المحفوظ' : selected?.keyPlaceholder || 'API Key'} /></div>
        </fieldset>
        {error && <p role="alert" className="text-xs text-destructive break-words">{error}</p>}
        {tested && <p role="status" className="text-xs text-emerald-600">نجح الاتصال بالنموذج.</p>}
        <DialogFooter><Button type="submit" disabled={!valid || Boolean(busy)}>{busy === 'save' && <Loader2 className="h-4 w-4 animate-spin me-2" />}حفظ النموذج</Button>
          <Button type="button" variant="outline" disabled={!valid || Boolean(busy)} onClick={() => void run('test')}>{busy === 'test' && <Loader2 className="h-4 w-4 animate-spin me-2" />}اختبار الاتصال</Button>
          <Button type="button" variant="ghost" disabled={Boolean(busy)} onClick={onClose}>إلغاء</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
};
