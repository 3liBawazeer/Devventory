"use client";

import { issuesRepository } from '@/features/issues/data/issues.repository';
import { notesRepository } from '@/features/notes/data/notes.repository';
import React, { useEffect, useState } from 'react';
import { Issue } from '@/shared/features/issues/issue.types';
import { Note } from '@/shared/features/notes/note.types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function IssueNoteLinkModal({ issue, onClose, onSuccess }: { issue: Issue | null; onClose: () => void; onSuccess: () => void }) {
  const { isRTL, t } = useLanguage();
  const [notes, setNotes] = useState<Note[]>([]);
  const [noteId, setNoteId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!issue) return;
    setNoteId(issue.noteId ?? null);
    setError(null);
    setNotes([]);
    setLoading(true);
    notesRepository.getAll(issue.projectId ?? undefined).then((response) => {
      if (!active) return;
      if (!response.success) throw new Error(response.error || (isRTL ? 'تعذر تحميل الملاحظات' : 'Unable to load notes'));
      setNotes((response.data || []).filter((note: Note) => note.projectId === issue.projectId));
    }).catch((error) => { if (active) setError(error.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [issue]);
  const save = async () => {
    if (!issue) return;
    setSaving(true);
    setError(null);
    try {
      const response = await issuesRepository.update({ id: issue.id, noteId });
      if (!response.success) throw new Error(response.error || (isRTL ? 'تعذر حفظ الارتباط' : 'Unable to save link'));
      onSuccess();
      onClose();
    } catch (error: any) { setError(error.message); }
    finally { setSaving(false); }
  };
  return <Dialog open={!!issue} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-w-sm">
      <DialogHeader><DialogTitle>{isRTL ? 'ربط المشكلة بملاحظة' : 'Link issue to a note'}</DialogTitle></DialogHeader>
      <p className="text-sm font-semibold break-words">{issue?.title}</p>
      <Select value={noteId === null ? 'none' : String(noteId)} disabled={loading || saving} onValueChange={(value) => setNoteId(value === 'none' ? null : Number(value))}>
        <SelectTrigger aria-label={isRTL ? 'الملاحظة المرتبطة' : 'Linked note'}><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="none">{isRTL ? 'بدون ملاحظة' : 'No note'}</SelectItem>{notes.map((note) => <SelectItem key={note.id} value={String(note.id)}>{note.title}</SelectItem>)}</SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{isRTL ? 'عند الربط، تستخدم المشكلة تطبيق الملاحظة تلقائيًا.' : 'Linking automatically uses the note’s application.'}</p>
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      <DialogFooter><Button variant="outline" size="sm" disabled={saving} onClick={onClose}>{t.common.cancel}</Button><Button size="sm" disabled={saving || loading} onClick={save}>{saving ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : t.common.save}</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
