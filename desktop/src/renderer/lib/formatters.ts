export function getCurrentLanguage(): 'ar' | 'en' {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('devventory_language') || localStorage.getItem('monjez_language');
    if (saved === 'en' || saved === 'ar') return saved;
  }
  return 'ar';
}

export function formatCurrency(amount: number, currency = 'USD', lang?: 'ar' | 'en'): string {
  const currentLang = lang || getCurrentLanguage();
  const locale = currentLang === 'ar' ? 'ar-SA' : 'en-US';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch (e) {
    return `$${amount.toFixed(2)}`;
  }
}

export function formatDate(dateString?: string | null, lang?: 'ar' | 'en'): string {
  const currentLang = lang || getCurrentLanguage();
  if (!dateString) return currentLang === 'ar' ? 'غير محدد' : 'Unspecified';
  try {
    // Date-only deadlines are local calendar dates, not UTC timestamps.
    const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(dateString) ? `${dateString}T00:00:00` : dateString);
    if (isNaN(d.getTime())) return dateString;
    const locale = currentLang === 'ar' ? 'ar-u-ca-gregory' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      calendar: 'gregory',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(d);
  } catch (e) {
    return dateString;
  }
}

export function formatRelativeTime(dateString?: string | null, lang?: 'ar' | 'en'): string {
  const currentLang = lang || getCurrentLanguage();
  if (!dateString) return '';
  try {
    const d = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (currentLang === 'ar') {
      if (diffMins < 1) return 'الآن';
      if (diffMins < 60) return `منذ ${diffMins} دقيقة`;
      if (diffHours < 24) return `منذ ${diffHours} ساعة`;
      if (diffDays === 1) return 'أمس';
      if (diffDays < 30) return `منذ ${diffDays} يومًا`;
      return formatDate(dateString, 'ar');
    } else {
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 30) return `${diffDays}d ago`;
      return formatDate(dateString, 'en');
    }
  } catch (e) {
    return dateString;
  }
}
