"use client";

import React, { useEffect, useState } from 'react';
import { Task, TaskPriority, TaskStatus } from '@/shared/features/tasks/task.types';
import { tasksRepository } from '../data/tasks.repository';
import { AppScopeSelect } from '@/components/common/AppScopeSelect';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguage } from '@/lib/i18n/LanguageContext';

export function EditTaskModal({ task, onClose, onSaved }: { task: Task | null; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const { isRTL } = useLanguage();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [appId, setAppId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!task) return;
    setTitle(task.title); setDescription(task.description || ''); setStatus(task.status);
    setPriority(task.priority); setDueDate(task.dueDate || ''); setAppId(task.appId || null); setError('');
  }, [task]);
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!task || !title.trim() || saving) return;
    setSaving(true); setError('');
    try {
      const response = await tasksRepository.update({ id: task.id, title: title.trim(), description: description.trim(), status, priority, dueDate, appId });
      if (!response.success) throw new Error(response.error || (isRTL ? 'تعذر حفظ المهمة' : 'Could not save task'));
      await onSaved(); onClose();
    } catch (reason) { setError(reason instanceof Error ? reason.message : (isRTL ? 'تعذر حفظ المهمة' : 'Could not save task')); }
    finally { setSaving(false); }
  };
  return <Dialog open={Boolean(task)} onOpenChange={open => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>{isRTL ? 'تعديل المهمة' : 'Edit task'}</DialogTitle><DialogDescription>{isRTL ? 'حدّث تفاصيل المهمة وحالتها.' : 'Update the task details and status.'}</DialogDescription></DialogHeader>
      <form onSubmit={save} className="space-y-4 text-xs">
        <fieldset disabled={saving} className="space-y-4">
          <div><label htmlFor="edit-task-title" className="mb-1 block font-semibold">{isRTL ? 'العنوان' : 'Title'}</label><Input id="edit-task-title" value={title} onChange={event => setTitle(event.target.value)} maxLength={200} autoFocus /></div>
          <div><label htmlFor="edit-task-description" className="mb-1 block font-semibold">{isRTL ? 'الوصف' : 'Description'}</label><textarea id="edit-task-description" value={description} onChange={event => setDescription(event.target.value)} rows={3} className="w-full rounded-md border border-input bg-background p-2.5 outline-none focus:ring-1 focus:ring-ring" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block font-semibold">{isRTL ? 'الحالة' : 'Status'}</label><Select value={status} onValueChange={value => setStatus(value as TaskStatus)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todo">{isRTL ? 'قيد الانتظار' : 'To do'}</SelectItem><SelectItem value="in_progress">{isRTL ? 'قيد التنفيذ' : 'In progress'}</SelectItem><SelectItem value="done">{isRTL ? 'مكتملة' : 'Done'}</SelectItem><SelectItem value="cancelled">{isRTL ? 'ملغاة' : 'Cancelled'}</SelectItem></SelectContent></Select></div>
            <div><label className="mb-1 block font-semibold">{isRTL ? 'الأولوية' : 'Priority'}</label><Select value={priority} onValueChange={value => setPriority(value as TaskPriority)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="low">{isRTL ? 'منخفضة' : 'Low'}</SelectItem><SelectItem value="medium">{isRTL ? 'متوسطة' : 'Medium'}</SelectItem><SelectItem value="high">{isRTL ? 'عالية' : 'High'}</SelectItem><SelectItem value="urgent">{isRTL ? 'عاجلة' : 'Urgent'}</SelectItem></SelectContent></Select></div>
          </div>
          {task?.projectId !== null && <div><label className="mb-1 block font-semibold">{isRTL ? 'التطبيق' : 'Application'}</label><AppScopeSelect projectId={task?.projectId} value={appId} onChange={setAppId} /></div>}
          <div><label htmlFor="edit-task-due" className="mb-1 block font-semibold">{isRTL ? 'تاريخ الاستحقاق' : 'Due date'}</label><Input id="edit-task-due" type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} /></div>
        </fieldset>
        {error && <p role="alert" className="text-destructive">{error}</p>}
        <DialogFooter><Button type="submit" disabled={!title.trim() || saving}>{isRTL ? 'حفظ التعديلات' : 'Save changes'}</Button><Button type="button" variant="outline" disabled={saving} onClick={onClose}>{isRTL ? 'إلغاء' : 'Cancel'}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
