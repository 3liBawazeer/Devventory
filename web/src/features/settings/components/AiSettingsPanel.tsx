"use client";

import React, { useEffect, useState } from 'react';
import { AiProfile } from '@/shared/features/ai/ai.types';
import { aiRepository } from '../data/settings.repository';
import { AiSettingsModal } from './AiSettingsModal';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { AI_PROVIDERS } from '@/lib/ai-providers';

export const AiSettingsPanel: React.FC = () => {
  const [profiles, setProfiles] = useState<AiProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<AiProfile | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const load = async () => {
    setLoading(true); setError('');
    try {
      if (!aiRepository.isAvailable()) throw new Error('خدمة الذكاء الاصطناعي غير متاحة. أعد تشغيل التطبيق.');
      const res = await aiRepository.getSettings();
      if (!res.success) throw new Error(res.error);
      setProfiles(res.data?.profiles || []);
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذر تحميل النماذج'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);
  const remove = async (id: string) => {
    setDeleting(id); setError('');
    try { const res = await aiRepository.deleteProfile(id); if (!res.success) throw new Error(res.error); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'تعذر حذف النموذج'); }
    finally { setDeleting(null); }
  };
  return <div className="w-full min-w-0 space-y-5">
    <div className="flex items-center justify-between gap-4"><div><h2 className="text-base font-semibold">نماذج الذكاء الاصطناعي</h2><p className="text-sm text-muted-foreground mt-1">النماذج التي تضيفها بمفتاح API تظهر عند استخدام الذكاء الاصطناعي في الملاحظات.</p></div>
      <Button className="shrink-0 gap-2" disabled={loading} onClick={() => { setEditing(null); setOpen(true); }}><Plus size={16} />إضافة نموذج</Button></div>
    {error && <div role="alert" className="text-sm text-destructive">{error}<Button variant="ghost" size="sm" onClick={() => void load()}>إعادة المحاولة</Button></div>}
    {loading ? <p className="text-sm text-muted-foreground">جارٍ تحميل النماذج...</p> : !profiles.length ? <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">لم تضف أي نموذج بعد. اضغط «إضافة نموذج» للبدء.</div> :
      <div className="divide-y rounded-xl border bg-card">{profiles.map(p => <div key={p.id} className="flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1"><p className="font-medium truncate">{p.name}</p><p className="text-xs text-muted-foreground mt-1 break-all">{AI_PROVIDERS.find(provider => provider.id === p.provider)?.name || p.provider} · <bdi>{p.model}</bdi></p></div>
        <span className="text-xs text-muted-foreground">{p.hasKey ? 'مفتاح محفوظ' : 'بدون مفتاح'}</span>
        <Button variant="ghost" size="icon" aria-label={`تعديل ${p.name}`} disabled={Boolean(deleting)} onClick={() => { setEditing(p); setOpen(true); }}><Pencil size={16} /></Button>
        <Button variant="ghost" size="icon" aria-label={`حذف ${p.name}`} disabled={Boolean(deleting)} onClick={() => void remove(p.id)}><Trash2 size={16} /></Button>
      </div>)}</div>}
    <AiSettingsModal isOpen={open} profile={editing} onClose={() => { setOpen(false); setEditing(null); }} onSaved={() => void load()} />
  </div>;
};
