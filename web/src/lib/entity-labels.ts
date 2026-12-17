import { IssueStatus } from '@/shared/features/issues/issue.types';
import { NoteType } from '@/shared/features/notes/note.types';
import { BillingCycle, ServiceStatus } from '@/shared/features/services/service.types';
import { ProjectStatus } from '@/shared/features/projects/project.types';

export const projectStatusLabel = (value: ProjectStatus, ar: boolean) => ({
  active: ['نشط', 'Active'],
  waiting_client: ['بانتظار العميل', 'Waiting for client'],
  waiting_payment: ['بانتظار الدفع', 'Waiting for payment'],
  waiting_content: ['بانتظار المحتوى', 'Waiting for content'],
  paused: ['متوقف', 'Paused'],
  completed: ['مكتمل', 'Completed'],
  archived: ['مؤرشف', 'Archived'],
}[value][ar ? 0 : 1]);

export const projectStatusDot = (value: ProjectStatus) => ({
  active: 'bg-emerald-500',
  waiting_client: 'bg-sky-500',
  waiting_payment: 'bg-violet-500',
  waiting_content: 'bg-cyan-500',
  paused: 'bg-amber-500',
  completed: 'bg-primary',
  archived: 'bg-muted-foreground',
}[value]);

export const issueStatusLabel = (value: IssueStatus, ar: boolean) => ({
  open: ['مفتوحة', 'Open'], in_progress: ['قيد المعالجة', 'In progress'], blocked: ['متوقفة', 'Blocked'], resolved: ['محلولة', 'Resolved'], closed: ['مغلقة', 'Closed'],
}[value][ar ? 0 : 1]);
export const noteTypeLabel = (value: NoteType, ar: boolean) => ({
  general: ['عامة', 'General'], idea: ['فكرة', 'Idea'], documentation: ['توثيق', 'Documentation'], decision: ['قرار', 'Decision'], debug: ['تصحيح', 'Debug'], meeting: ['اجتماع', 'Meeting'], deployment: ['نشر', 'Deployment'],
}[value][ar ? 0 : 1]);
export const billingCycleLabel = (value: BillingCycle, ar: boolean) => ({
  daily: ['يومي', 'Daily'], other: ['أخرى', 'Other'],
  monthly: ['شهري', 'Monthly'], yearly: ['سنوي', 'Yearly'], one_time: ['مرة واحدة', 'One time'], free: ['مجاني', 'Free'],
}[value][ar ? 0 : 1]);
export const serviceStatusLabel = (value: ServiceStatus, ar: boolean) => ({
  active: ['نشطة', 'Active'], cancelled: ['ملغاة', 'Cancelled'], expired: ['منتهية', 'Expired'],
}[value][ar ? 0 : 1]);
