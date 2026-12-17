"use client";

import { AiSettingsPanel } from './components/AiSettingsPanel';
import { AccountSecurityPanel } from './components/AccountSecurityPanel';
import { systemGateway } from '@/core/system.gateway';
import { backupRepository, type BackupImportSummary } from '@/features/settings/data/settings.repository';
import { PageHeader } from '@/components/common/PageLayout';
import React, { useEffect, useState } from 'react';
import {
  HardDrive,
  BookOpen,
  Keyboard,
  Search,
  FolderKanban,
  FileText,
  CheckSquare,
  Server,
  ShieldCheck,
  Check,
  Copy,
  Globe,
  Download,
  Terminal,
  Sparkles,
  Cpu,
  ExternalLink,
  Loader2,
  Shield,
  Upload,
  CheckCircle2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { cn, isMac } from '@/lib/utils';
import { APP_VERSION } from '@/shared/constants/app';

type SettingsTab = 'language' | 'account' | 'ai' | 'guide' | 'shortcuts' | 'backup';

export const SettingsView: React.FC = () => {
  const { language, setLanguage, isRTL, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>('language');
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [importError, setImportError] = useState<string | null>(null);
  const [importSummary, setImportSummary] = useState<BackupImportSummary | null>(null);
  const [shortcutSearch, setShortcutSearch] = useState('');
  const [savedLanguageNotification, setSavedLanguageNotification] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportSummary(null);
    setIsImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await backupRepository.importJson(parsed, importMode);
      if (!res.success || !res.data) {
        setImportError(res.error || (isRTL ? 'تعذر استيراد النسخة الاحتياطية' : 'Failed to import backup'));
        return;
      }
      setImportSummary(res.data);
    } catch {
      setImportError(isRTL ? 'ملف JSON غير صالح أو تالف' : 'Invalid or corrupted JSON file');
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handleExportJson = async () => {
    setIsExporting(true);
    try {
      const res = await backupRepository.exportJson();
      if (res.success && res.data) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `devventory-backup-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err: unknown) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ أثناء تصدير البيانات' : 'Error exporting data');
    } finally {
      setIsExporting(false);
    }
  };

  useEffect(() => {
    if (!savedLanguageNotification) return;
    const timer = window.setTimeout(() => setSavedLanguageNotification(false), 2500);
    return () => window.clearTimeout(timer);
  }, [language, savedLanguageNotification]);

  const handleSelectLanguage = (newLang: 'ar' | 'en') => {
    if (newLang === language) return;
    setLanguage(newLang);
    setSavedLanguageNotification(true);
  };

  const shortcutsList = [
    {
      category: isRTL ? 'التنقل ولوحة التحكم' : 'Navigation & Palette',
      items: [
        { keys: ['⌘', 'K'], win: ['Ctrl', 'K'], desc: isRTL ? 'البحث الشامل ولوحة الأوامر السريعة (فتح / إغلاق)' : 'Global search & Command Palette (Toggle)' },
        { keys: ['⌘', '1'], win: ['Ctrl', '1'], desc: isRTL ? 'الانتقال إلى صفحة النظرة العامة (Dashboard)' : 'Navigate to Dashboard' },
        { keys: ['⌘', '2'], win: ['Ctrl', '2'], desc: isRTL ? 'الانتقال إلى صفحة جميع المشاريع (Projects)' : 'Navigate to All Projects' },
        { keys: ['⌘', 'B'], win: ['Ctrl', 'B'], desc: isRTL ? 'إظهار / إخفاء الشريط الجانبي (Toggle Sidebar)' : 'Toggle Sidebar expand/collapse' },
        { keys: ['⌘', '3'], win: ['Ctrl', '3'], desc: isRTL ? 'المهام (أو تبويب المهام في المشروع الحالي)' : 'Tasks (or Tasks tab in current project)' },
        { keys: ['⌘', '4'], win: ['Ctrl', '4'], desc: isRTL ? 'الخدمات والتكاليف (أو تبويب الخدمات في المشروع الحالي)' : 'Services (or Services tab in current project)' },
        { keys: ['⌘', '5'], win: ['Ctrl', '5'], desc: isRTL ? 'المشاكل والأخطاء (أو تبويب المشاكل في المشروع الحالي)' : 'Issues (or Issues tab in current project)' },
        { keys: ['⌘', '6'], win: ['Ctrl', '6'], desc: isRTL ? 'الملاحظات والتوثيق (أو تبويب الملاحظات في المشروع الحالي)' : 'Notes (or Notes tab in current project)' },
        { keys: ['⌘', ','], win: ['Ctrl', ','], desc: isRTL ? 'الانتقال إلى صفحة الإعدادات واللغة' : 'Navigate to Settings & Language' },
        { keys: ['⌘', 'D'], win: ['Ctrl', 'D'], desc: isRTL ? 'تبديل المظهر بين الوضع الليلي والنهاري (Theme)' : 'Toggle Dark / Light Theme' },
        { keys: ['Esc'], win: ['Esc'], desc: isRTL ? 'إغلاق النوافذ المنبثقة ولوحة الأوامر' : 'Close modals and popovers' },
      ],
    },
    {
      category: isRTL ? 'الإنشاء السريع (خارج حقول الكتابة)' : 'Quick Creation',
      items: [
        { keys: ['N'], win: ['N'], desc: isRTL ? 'إنشاء مهمة جديدة فوراً' : 'Quickly create a new task' },
        { keys: ['Shift', 'N'], win: ['Shift', 'N'], desc: isRTL ? 'إنشاء ملاحظة جديدة فوراً وفتح المحرر' : 'Create new note and open editor' },
        { keys: ['Shift', 'P'], win: ['Shift', 'P'], desc: isRTL ? 'إنشاء مشروع جديد' : 'Create new project' },
        { keys: ['Shift', 'I'], win: ['Shift', 'I'], desc: isRTL ? 'تسجيل مشكلة تقنية جديدة' : 'Report technical issue' },
        { keys: ['Shift', 'S'], win: ['Shift', 'S'], desc: isRTL ? 'إضافة خدمة أو اشتراك جديد' : 'Add new service/subscription' },
        { keys: ['T'], win: ['T'], desc: isRTL ? 'التبديل السريع للمظهر (Dark / Light)' : 'Quick theme toggle' },
      ],
    },
    {
      category: isRTL ? 'محرر الملاحظات المتقدم (Note Editor)' : 'Note Editor Shortcuts',
      items: [
        { keys: ['⌘', 'S'], win: ['Ctrl', 'S'], desc: isRTL ? 'حفظ الملاحظة فوراً' : 'Save note immediately' },
        { keys: ['⌘', 'B'], win: ['Ctrl', 'B'], desc: isRTL ? 'تنسيق خط عريض (Bold)' : 'Bold format' },
        { keys: ['⌘', 'I'], win: ['Ctrl', 'I'], desc: isRTL ? 'تنسيق خط مائل (Italic)' : 'Italic format' },
        { keys: ['⌘', 'U'], win: ['Ctrl', 'U'], desc: isRTL ? 'تنسيق خط تحتي (Underline)' : 'Underline format' },
        { keys: ['⌘', 'Z'], win: ['Ctrl', 'Z'], desc: isRTL ? 'تراجع عن آخر تعديل (Undo)' : 'Undo' },
        { keys: ['⌘', 'Shift', 'Z'], win: ['Ctrl', 'Y'], desc: isRTL ? 'إعادة التعديل (Redo)' : 'Redo' },
      ],
    },
  ];

  const filteredShortcuts = shortcutsList
    .map((cat) => ({
      ...cat,
      items: cat.items.filter((item) =>
        item.desc.toLowerCase().includes(shortcutSearch.toLowerCase())
      ),
    }))
    .filter((cat) => cat.items.length > 0);

  const navTabs = [
    {
      id: 'language' as SettingsTab,
      label: t.settings.tabs.language,
      icon: Globe,
    },
    {
      id: 'account' as SettingsTab,
      label: isRTL ? 'الحساب وكلمة المرور' : 'Account & Password',
      icon: Shield,
    },
    {
      id: 'ai' as SettingsTab,
      label: isRTL ? 'الذكاء الاصطناعي والمفاتيح' : 'AI Models & Keys',
      icon: Sparkles,
    },
    {
      id: 'guide' as SettingsTab,
      label: isRTL ? 'دليل النظام وحول البرنامج' : 'About & System Guide',
      icon: BookOpen,
    },
    {
      id: 'shortcuts' as SettingsTab,
      label: t.settings.tabs.shortcuts,
      icon: Keyboard,
    },
    {
      id: 'backup' as SettingsTab,
      label: t.settings.tabs.backup,
      icon: HardDrive,
    },
  ];

  return (
    <div className="flex flex-col md:flex-row h-full w-full overflow-hidden select-none bg-background animate-in fade-in-0 duration-200">
      {/* ===================== VERTICAL SETTINGS SIDEBAR ===================== */}
      <aside
        className={cn(
          'w-full md:w-56 bg-card flex flex-col shrink-0 overflow-y-auto p-3 space-y-1 border-b border-border/70 md:border-b-0',
          isRTL ? 'md:border-l md:border-border/70' : 'md:border-r md:border-border/70'
        )}
      >
        <div className="px-2 py-2 border-b border-border/60 mb-1.5 flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-foreground tracking-tight">
            {t.settings.title}
          </p>
          <Badge variant="outline" className="text-[10px] font-mono">
            {t.common.version}
          </Badge>
        </div>

        {/* Vertical Tabs List */}
        <nav className="flex md:block overflow-x-auto gap-1.5 md:space-y-1 pb-1 md:pb-0" aria-label={t.settings.title}>
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'w-auto md:w-full shrink-0 h-9 px-3 rounded-lg text-start transition-all duration-200 flex items-center gap-2.5 group',
                  isActive
                    ? 'bg-primary/10 text-primary border border-primary/20 font-semibold'
                    : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground border border-transparent'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-colors',
                    isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                  )}
                />
                <span className="text-xs truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* ===================== MAIN CONTENT AREA ===================== */}
      <main className="page-shell flex-1 overflow-y-auto" style={activeTab === 'ai' || activeTab === 'language' ? { maxWidth: 'none' } : undefined}>
        <PageHeader breadcrumbs={[{ label: t.common.appName }, { label: t.settings.title, onClick: () => setActiveTab('language') }, { label: navTabs.find((tab) => tab.id === activeTab)?.label || t.settings.title }]} title={t.settings.title} description={isRTL ? 'إعدادات التطبيق والمظهر واللغة والنسخ الاحتياطي والتكاملات.' : 'Application appearance, language, backups and integrations.'} />
        {/* TAB: ACCOUNT & PASSWORD */}
        {activeTab === 'account' && <AccountSecurityPanel />}

        {/* TAB: AI SETTINGS & KEYS */}
        {activeTab === 'ai' && <AiSettingsPanel />}

        {/* TAB 0: LANGUAGE SETTINGS */}
        {activeTab === 'language' && (
          <section className="w-full overflow-hidden rounded-xl border border-border bg-card" aria-labelledby="language-heading">
            <div className="flex items-start gap-3 border-b border-border p-5 sm:p-6">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 id="language-heading" className="text-base font-semibold text-foreground">
                  {isRTL ? 'لغة التطبيق' : 'App language'}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {isRTL ? 'اختر اللغة التي تفضّلها للقوائم والأزرار داخل التطبيق.' : 'Choose your preferred language for menus and buttons throughout the app.'}
                </p>
              </div>
            </div>

            <fieldset className="p-5 sm:p-6">
              <legend className="sr-only">{isRTL ? 'اختر لغة التطبيق' : 'Choose app language'}</legend>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {([
                  { id: 'ar', title: 'العربية', subtitle: 'Arabic', glyph: 'ع', direction: isRTL ? 'من اليمين إلى اليسار' : 'Right to left' },
                  { id: 'en', title: 'English', subtitle: 'الإنجليزية', glyph: 'Aa', direction: isRTL ? 'من اليسار إلى اليمين' : 'Left to right' },
                ] as const).map(option => {
                  const selected = language === option.id;
                  return (
                    <label key={option.id} className="relative block cursor-pointer">
                      <input
                        type="radio"
                        name="app-language"
                        value={option.id}
                        checked={selected}
                        onChange={() => handleSelectLanguage(option.id)}
                        aria-label={option.title}
                        className="peer sr-only"
                      />
                      <div className={cn(
                        'h-full rounded-xl border p-5 transition-colors peer-focus-visible:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card',
                        selected ? 'border-primary bg-primary/5' : 'border-border bg-background hover:border-primary/40 hover:bg-accent/40'
                      )}>
                        <div className="flex items-center justify-between gap-3">
                          <span lang={option.id} aria-hidden="true" className={cn(
                            'flex h-12 w-12 items-center justify-center rounded-lg text-xl font-semibold',
                            selected ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                          )}>{option.glyph}</span>
                          <span aria-hidden="true" className={cn(
                            'flex h-5 w-5 items-center justify-center rounded-full border',
                            selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card'
                          )}>{selected && <Check className="h-3.5 w-3.5" />}</span>
                        </div>
                        <div className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span lang={option.id} className="text-base font-semibold"><bdi>{option.title}</bdi></span>
                          <span className="text-sm text-muted-foreground"><bdi>{option.subtitle}</bdi></span>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">{option.direction}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-5 py-4 text-xs sm:px-6">
              <p className="text-muted-foreground">
                {isRTL ? 'يُحفظ اختيارك تلقائياً ويُطبّق فوراً.' : 'Your preference is saved automatically and applied immediately.'}
              </p>
              <p role="status" aria-live="polite" aria-atomic="true" className="flex items-center gap-1.5 font-medium text-primary">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                {savedLanguageNotification ? t.settings.language.saveSuccess : (isRTL ? 'اللغة الحالية: العربية' : 'Current language: English')}
              </p>
            </div>
          </section>
        )}

        {/* TAB 1: SYSTEM GUIDE & ABOUT */}
        {activeTab === 'guide' && (
          <div className="space-y-6 animate-in fade-in-0 duration-150">
            {/* About Devventory Hero Card */}
            <Card className="overflow-hidden border-border/80 bg-card/60 shadow-subtle">
              <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="h-16 w-16 sm:h-18 sm:w-18 rounded-2xl bg-slate-900/95 dark:bg-slate-900/70 border border-border/80 p-2.5 flex items-center justify-center shrink-0 shadow-md">
                  <img
                    src="/devventory-logo-outline.png"
                    alt="Devventory"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="text-xl font-bold tracking-tight text-foreground" dir="ltr">
                      Devventory
                    </h2>
                    <Badge variant="secondary" className="text-[11px] font-mono px-2 py-0.5">
                      v{APP_VERSION}
                    </Badge>
                    <Badge variant="outline" className="text-[11px] text-primary border-primary/30">
                      {isRTL ? 'إصدار الويب (Web / PWA)' : 'Web / PWA Edition'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                    {isRTL
                      ? 'مساحة عمل متكاملة على الويب للمطورين لإدارة وتوثيق المشاريع، تنظيم المهام، ومتابعة الخدمات السحابية والتكاليف مع قاعدة بيانات PostgreSQL.'
                      : 'The unified web workspace for developers to organize and document projects, track tasks, and monitor cloud services with PostgreSQL.'}
                  </p>
                  <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground font-medium">
                    <span>
                      {isRTL ? 'المطور:' : 'Developer:'}{' '}
                      <strong className="text-foreground">3li bawazir</strong>
                    </span>
                    <span>•</span>
                    <a
                      href="https://3libawazir.site"
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline inline-flex items-center gap-1"
                    >
                      3libawazir.site
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <span>•</span>
                    <span>{isRTL ? 'الترخيص:' : 'License:'} MIT</span>
                  </div>
                </div>
              </div>
            </Card>

            <div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isRTL ? 'دليل أقسام ومميزات النظام' : 'System Guide & Features'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRTL
                  ? 'تعرّف على كيفية الاستفادة من Devventory لإدارة مشاريعك البرمجية'
                  : 'Learn how to get the most out of Devventory for your software projects'}
              </p>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                  <div className="flex items-center gap-2">
                    <FolderKanban className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-xs font-bold">
                      {isRTL ? '١. إدارة المشاريع الشاملة (Projects)' : '1. Project Management'}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-4 text-xs text-muted-foreground leading-relaxed space-y-1.5">
                  <p>
                    • {isRTL ? 'إمكانية إضافة روابط المستودعات (Git Frontend & Backend) والروابط الحية.' : 'Add git repos, live URLs, folder paths, and tech stack.'}
                  </p>
                  <p>
                    • {isRTL ? 'تنظيم التطبيقات الفرعية، بيئات التجربة والإنتاج، وبيانات العميل والمالية في مكان واحد.' : 'Organize sub-apps, staging & production URLs, and client & financial details in one place.'}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <CardTitle className="text-xs font-bold">
                      {isRTL ? '٢. الملاحظات الذكية ومحرر Tiptap' : '2. Smart Notes & Editor'}
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="p-4 text-xs text-muted-foreground leading-relaxed space-y-1.5">
                  <p>
                    • {isRTL ? 'محرر توثيق متقدم يدعم الجداول، الأكواد البرمجية، إدراج الصور، وتحديد النصوص لربطها بمهام.' : 'Rich editor supporting code blocks, tables, images, and text-to-task anchors.'}
                  </p>
                  <p>
                    • {isRTL ? 'زر استخراج المهام الذكية بالذكاء الاصطناعي لتحويل أفكارك وملاحظاتك إلى مهام منفذة بضغطة زر.' : 'AI task extraction to automatically convert meeting notes to actionable task lists.'}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* TAB 2: KEYBOARD SHORTCUTS */}
        {activeTab === 'shortcuts' && (
          <div className="space-y-5 animate-in fade-in-0 duration-150">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-foreground tracking-tight">
                  {isRTL ? 'اختصارات المفاتيح السريعة' : 'Keyboard Shortcuts'}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isRTL ? 'استخدم اختصارات المفاتيح للتنقل والإنشاء السريع بسرعة فائقة' : 'Use keyboard shortcuts to navigate and create items faster'}
                </p>
              </div>

              <div className="relative w-full md:w-64">
                <Search className={cn("absolute top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground", isRTL ? "right-2.5" : "left-2.5")} />
                <Input
                  type="text"
                  placeholder={isRTL ? 'البحث في الاختصارات...' : 'Search shortcuts...'}
                  value={shortcutSearch}
                  onChange={(e) => setShortcutSearch(e.target.value)}
                  className={cn("h-8 text-xs rounded-lg", isRTL ? "pr-8" : "pl-8")}
                />
              </div>
            </div>

            {/* Arabic / Multilingual notice banner */}
            <div className="flex items-center gap-2.5 p-3 bg-primary/5 border border-primary/20 rounded-xl text-xs text-primary font-medium">
              <Keyboard className="h-4 w-4 shrink-0" />
              <span>
                {isRTL
                  ? 'جميع الاختصارات تعمل بتوافق تام على لوحة المفاتيح العربية والإنجليزية دون الحاجة لتبديل لغة الإدخال.'
                  : 'All shortcuts work seamlessly on both English and Arabic keyboard layouts without needing to switch input source.'}
              </span>
            </div>

            <div className="space-y-4">
              {filteredShortcuts.map((cat, idx) => (
                <Card key={idx}>
                  <CardHeader className="py-2.5 px-4 border-b border-border/60 bg-muted/10">
                    <CardTitle className="text-xs font-bold text-foreground">
                      {cat.category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 divide-y divide-border/40">
                    {cat.items.map((item, iIdx) => {
                      const displayKeys = isMac ? item.keys : (item.win || item.keys);
                      return (
                        <div
                          key={iIdx}
                          className="py-2.5 px-4 flex items-center justify-between gap-4 hover:bg-secondary/20 transition-colors"
                        >
                          <span className="text-xs text-muted-foreground">{item.desc}</span>
                          <div className="flex items-center gap-1 shrink-0 font-mono">
                            {displayKeys.map((k, kIdx) => (
                              <React.Fragment key={kIdx}>
                                <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-foreground bg-muted/40 border border-border/80 rounded shadow-subtle">
                                  {k}
                                </kbd>
                                {kIdx < displayKeys.length - 1 && (
                                  <span className="text-[10px] text-muted-foreground">+</span>
                                )}
                              </React.Fragment>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: BACKUP & DATABASE */}
        {activeTab === 'backup' && (
          <div className="space-y-5 animate-in fade-in-0 duration-150">
            <div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {isRTL ? 'النسخ الاحتياطي واستعادة البيانات (JSON)' : 'Backup & Restore (JSON)'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRTL
                  ? 'تصدير بياناتك كملف JSON أو رفع نسخة احتياطية لاستيراد المشاريع والمهام والملاحظات والخدمات'
                  : 'Export your data as JSON or upload a backup file to import projects, tasks, notes, and services'}
              </p>
            </div>

            {/* Export JSON Card */}
            <Card>
              <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-primary" />
                  <CardTitle className="text-xs font-bold">
                    {t.settings.backup.exportTitle}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.settings.backup.exportDesc}
                </p>
                <Button
                  onClick={handleExportJson}
                  disabled={isExporting}
                  className="h-8 text-xs bg-foreground text-background hover:bg-foreground/90 font-medium gap-1.5 shadow-subtle rounded-lg"
                >
                  {isExporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  <span>{isExporting ? t.common.loading : t.settings.backup.exportButton}</span>
                </Button>
              </CardContent>
            </Card>

            {/* Import JSON Card */}
            <Card>
              <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                <div className="flex items-center gap-2">
                  <Upload className="h-4 w-4 text-primary" />
                  <CardTitle className="text-xs font-bold">
                    {isRTL ? 'استيراد / استعادة نسخة احتياطية (JSON)' : 'Import / Restore JSON Backup'}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {isRTL
                    ? 'ارفع ملف JSON مُصدَّر من Devventory (الويب أو تطبيق سطح المكتب) لاستعادة جميع المشاريع والتطبيقات والمهام والملاحظات والمشاكل والخدمات.'
                    : 'Upload a JSON backup file exported from Devventory (web or desktop) to restore projects, apps, tasks, notes, issues, and services.'}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                      importMode === 'merge'
                        ? 'bg-primary/10 text-primary border-primary/40'
                        : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                    )}
                  >
                    {isRTL ? 'دمج مع البيانات الحالية' : 'Merge with existing data'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors',
                      importMode === 'replace'
                        ? 'bg-destructive/10 text-destructive border-destructive/40'
                        : 'bg-muted/30 text-muted-foreground border-border/60 hover:text-foreground'
                    )}
                  >
                    {isRTL ? 'استبدال البيانات الحالية بالكامل' : 'Replace all existing data'}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFileChange}
                  className="hidden"
                />

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isImporting}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 text-xs gap-2 border-dashed border-border hover:border-primary"
                  >
                    {isImporting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5 text-primary" />
                    )}
                    <span>
                      {isImporting
                        ? isRTL
                          ? 'جاري استيراد البيانات...'
                          : 'Importing backup...'
                        : isRTL
                          ? 'اختيار ملف JSON ورفعه'
                          : 'Choose & Upload JSON File'}
                    </span>
                  </Button>
                </div>

                {importError && (
                  <div className="rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2 text-xs text-destructive font-medium">
                    {importError}
                  </div>
                )}

                {importSummary && (
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-500 space-y-2">
                    <div className="flex items-center justify-between gap-2 font-bold">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>{isRTL ? 'تم استيراد النسخة الاحتياطية بنجاح' : 'Backup imported successfully'}</span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => window.location.reload()}
                        className="h-7 text-[11px] border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
                      >
                        {isRTL ? 'تحديث الواجهة' : 'Refresh App'}
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-foreground/80">
                      <span>{isRTL ? `المشاريع: ${importSummary.projects}` : `Projects: ${importSummary.projects}`}</span>
                      <span>{isRTL ? `التطبيقات: ${importSummary.apps}` : `Apps: ${importSummary.apps}`}</span>
                      <span>{isRTL ? `المهام: ${importSummary.tasks}` : `Tasks: ${importSummary.tasks}`}</span>
                      <span>{isRTL ? `الملاحظات: ${importSummary.notes}` : `Notes: ${importSummary.notes}`}</span>
                      <span>{isRTL ? `النقاط السريعة: ${importSummary.quickNotes}` : `Quick Notes: ${importSummary.quickNotes}`}</span>
                      <span>{isRTL ? `المشاكل: ${importSummary.issues}` : `Issues: ${importSummary.issues}`}</span>
                      <span>{isRTL ? `الخدمات: ${importSummary.services}` : `Services: ${importSummary.services}`}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};
