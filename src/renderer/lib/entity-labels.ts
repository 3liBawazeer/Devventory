import { IssueStatus } from '@shared/types/issue.types';
import { NoteType } from '@shared/types/note.types';
import { BillingCycle, ServiceStatus } from '@shared/types/service.types';

export const issueStatusLabel = (value: IssueStatus, ar: boolean) => ({
  open: ['مفتوحة', 'Open'], in_progress: ['قيد المعالجة', 'In progress'], blocked: ['متوقفة', 'Blocked'], resolved: ['محلولة', 'Resolved'], closed: ['مغلقة', 'Closed'],
}[value][ar ? 0 : 1]);
export const noteTypeLabel = (value: NoteType, ar: boolean) => ({
  general: ['عامة', 'General'], idea: ['فكرة', 'Idea'], documentation: ['توثيق', 'Documentation'], decision: ['قرار', 'Decision'], debug: ['تصحيح', 'Debug'], meeting: ['اجتماع', 'Meeting'], deployment: ['نشر', 'Deployment'],
}[value][ar ? 0 : 1]);
export const billingCycleLabel = (value: BillingCycle, ar: boolean) => ({
  monthly: ['شهري', 'Monthly'], yearly: ['سنوي', 'Yearly'], one_time: ['مرة واحدة', 'One time'], free: ['مجاني', 'Free'],
}[value][ar ? 0 : 1]);
export const serviceStatusLabel = (value: ServiceStatus, ar: boolean) => ({
  active: ['نشطة', 'Active'], cancelled: ['ملغاة', 'Cancelled'], expired: ['منتهية', 'Expired'],
}[value][ar ? 0 : 1]);
