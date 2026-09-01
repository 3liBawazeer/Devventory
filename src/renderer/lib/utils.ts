import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getPriorityLabel(priority?: string | null, isRTL: boolean = true): string {
  if (!priority) return isRTL ? 'متوسطة' : 'MEDIUM';
  if (!isRTL) return priority.toUpperCase();
  switch (priority.toLowerCase()) {
    case 'urgent':
      return 'عاجل 🔴';
    case 'high':
      return 'عالية 🟠';
    case 'medium':
      return 'متوسطة 🔵';
    case 'low':
      return 'منخفضة ⚪';
    default:
      return priority;
  }
}
