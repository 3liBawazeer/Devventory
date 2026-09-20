import { systemGateway } from '@/core/system.gateway';
import { aiRepository, backupRepository } from '@/features/settings/data/settings.repository';
import { PageHeader } from '../../components/common/PageLayout';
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
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { cn } from '../../lib/utils';
import { AI_PROVIDERS } from '../../lib/ai-providers';
import logoOutline from '../../assets/devventory-logo-outline.png';
import { APP_VERSION } from '@shared/constants/app';

type SettingsTab = 'language' | 'ai' | 'guide' | 'shortcuts' | 'backup';

const AiSettingsTabContent: React.FC<{ isRTL: boolean }> = () => {
  const [selectedProvider, setSelectedProvider] = useState('deepseek');
  const [model, setModel] = useState('deepseek-reasoner');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [savedProviders, setSavedProviders] = useState<Array<{ provider: string; model: string; hasKey: boolean }>>([]);
  const [isTesting, setIsTesting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [testResult, setTestResult] = useState<'idle' | 'ok' | 'error'>('idle');
  const [testError, setTestError] = useState('');

  const prov = AI_PROVIDERS.find((p) => p.id === selectedProvider) || AI_PROVIDERS[0];

  useEffect(() => {
    if (aiRepository.isAvailable()) {
      aiRepository
        .getSettings()
        .then((res: any) => {
          if (res.success && res.data) {
            setSelectedProvider(res.data.provider || 'deepseek');
            setModel(res.data.model || 'deepseek-reasoner');
            setSavedProviders(res.data.savedProviders || []);
          }
        })
        .catch(() => {});
    }
  }, []);

  const handleProviderSelect = (pId: string) => {
    setSelectedProvider(pId);
    const p = AI_PROVIDERS.find((item) => item.id === pId);
    if (p) setModel(p.models[0]);
    setApiKey('');
    setTestResult('idle');
    setTestError('');
  };

  const handleTest = async () => {
    const hasKey = savedProviders.some((sp) => sp.provider === selectedProvider && sp.hasKey);
    if (selectedProvider !== 'ollama' && !apiKey && !hasKey) return;
    if (!aiRepository.isAvailable()) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsTesting(true);
    setTestResult('idle');
    setTestError('');
    try {
      const res = await aiRepository.testConnection({
        provider: selectedProvider,
        apiKey: apiKey || '',
        model,
      });
      if (res.success) {
        setTestResult('ok');
      } else {
        setTestResult('error');
        setTestError(res.error || 'فشل الاتصال بالنموذج');
      }
    } catch (e: any) {
      setTestResult('error');
      setTestError(e.message || 'خطأ في الاتصال');
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = async () => {
    const hasKey = savedProviders.some((sp) => sp.provider === selectedProvider && sp.hasKey);
    if (selectedProvider !== 'ollama' && !apiKey && !hasKey) return;
    if (!aiRepository.isAvailable()) {
      setTestError('خدمة الذكاء الاصطناعي غير متوفرة في هذه الجلسة. أعد تشغيل التطبيق.');
      return;
    }

    setIsSaving(true);
    setTestError('');
    try {
      const res = await aiRepository.saveSettings({
        provider: selectedProvider,
        apiKey: apiKey || '',
        model,
      });
      if (res.success) {
        setTestResult('ok');
        const overview = await aiRepository.getSettings();
        if (overview.success && overview.data) {
          setSavedProviders(overview.data.savedProviders || []);
        }
      } else {
        setTestResult('error');
        setTestError(res.error || 'فشل الحفظ');
      }
    } catch (e: any) {
      setTestResult('error');
      setTestError(e.message || 'حدث خطأ عند الحفظ');
    } finally {
      setIsSaving(false);
    }
  };

  const currentHasKey = savedProviders.some((sp) => sp.provider === selectedProvider && sp.hasKey);

  return (
    <div className="space-y-6 animate-in fade-in-0 duration-150">
      <div>
        <h2 className="text-base font-bold text-foreground tracking-tight flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-400" />
          إدارة نماذج ومفاتيح الذكاء الاصطناعي (AI Models & Keys)
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          أدخل مفاتيح API للمزودات المفضلة لديك واستمتع بجميع نماذج الذكاء الاصطناعي مباشرة في الملاحظات والمهام.
        </p>
      </div>

      {/* Grid of Providers */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
        {AI_PROVIDERS.map((p) => {
          const isSaved = savedProviders.some((sp) => sp.provider === p.id && sp.hasKey);
          const isSelected = selectedProvider === p.id;
          return (
            <div
              key={p.id}
              onClick={() => handleProviderSelect(p.id)}
              className={cn(
                'p-3 rounded-xl border cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-2',
                isSelected
                  ? 'border-purple-500/80 bg-purple-950/20 shadow-subtle ring-1 ring-purple-500/50'
                  : 'border-border/60 hover:border-border/80 hover:bg-secondary/30'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">{p.name}</span>
                {isSaved ? (
                  <Badge variant="secondary" className="text-[9px] bg-emerald-500/15 text-emerald-400 border-emerald-500/30">
                    مُفعّل ✓
                  </Badge>
                ) : p.id === 'ollama' ? (
                  <Badge variant="secondary" className="text-[9px]">
                    محلي
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[9px] text-muted-foreground">
                    غير مضاف
                  </Badge>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground truncate">{p.models[0]}</p>
            </div>
          );
        })}
      </div>

      {/* Selected Provider Form Card */}
      <Card className="border-purple-500/30">
        <CardHeader className="py-3 px-4 border-b border-border/60 bg-purple-950/10">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xs font-bold text-purple-300 flex items-center gap-2">
              <Cpu className="h-4 w-4 text-purple-400" />
              إعدادات {prov.label}
            </CardTitle>
            <button
              type="button"
              onClick={() => systemGateway.openExternal(prov.docsUrl)}
              className="text-[11px] text-purple-400 hover:text-purple-300 flex items-center gap-1 hover:underline"
            >
              <ExternalLink className="h-3 w-3" />
              احصل على مفتاح API
            </button>
          </div>
        </CardHeader>

        <CardContent className="p-4 space-y-4 text-xs">
          {/* Model selector */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-foreground">النموذج النشط</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="flex h-9 w-full items-center rounded-md border border-input bg-background/50 px-3 py-2 text-xs shadow-sm focus:outline-none focus:ring-1 focus:ring-ring cursor-pointer"
              style={{ direction: 'rtl' }}
            >
              {prov.models.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* API Key input */}
          <div className="space-y-1.5">
            <label className="block font-semibold text-foreground">{prov.keyLabel}</label>
            <div className="relative">
              <Input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={
                  currentHasKey
                    ? '•••••••• (مفتاح محفوظ — اتركه فارغاً للاحتفاظ به)'
                    : prov.keyPlaceholder
                }
                className="h-9 pr-9 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            {currentHasKey && !apiKey && (
              <p className="text-[10px] text-emerald-400 flex items-center gap-1 font-medium pt-0.5">
                <Check className="h-3 w-3" />
                المفتاح محفوظ ومشفر آمن محلياً
              </p>
            )}
          </div>

          {/* Alert / Test result */}
          {testResult === 'ok' && (
            <div className="flex items-center gap-2 text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2 text-xs">
              <Check className="h-4 w-4 shrink-0" />
              <span>الاتصال ناجح وتم تعيين المزود بنجاح!</span>
            </div>
          )}
          {testResult === 'error' && (
            <div className="flex items-start gap-2 text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-lg px-3 py-2 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="break-all">{testError}</span>
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs gap-1.5"
              disabled={(selectedProvider !== 'ollama' && !apiKey && !currentHasKey) || isTesting}
              onClick={handleTest}
            >
              {isTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              اختبار الاتصال
            </Button>

            <Button
              type="button"
              size="sm"
              className="h-8 text-xs gap-1.5 bg-purple-600 hover:bg-purple-700 text-white font-medium shadow-subtle mr-auto"
              disabled={(selectedProvider !== 'ollama' && !apiKey && !currentHasKey) || isSaving}
              onClick={handleSave}
            >
              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              حفظ المفتاح وتعيينه كافتراضي
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export const SettingsView: React.FC = () => {
  const { language, setLanguage, isRTL, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<SettingsTab>('language');
  const [dbPath, setDbPath] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  const [shortcutSearch, setShortcutSearch] = useState('');
  const [copiedDb, setCopiedDb] = useState(false);
  const [savedLanguageNotification, setSavedLanguageNotification] = useState(false);

  useEffect(() => {
    backupRepository.getDbPath().then((res) => {
      if (res.success && res.data) {
        setDbPath(res.data.dbPath);
      }
    });
  }, []);

  const handleExportJson = async () => {
    setIsExporting(true);
    try {
      const res = await backupRepository.exportJson();
      if (res.success && res.data) {
        alert(
          isRTL
            ? `تم تصدير النسخة الاحتياطية بنجاح إلى:\n${res.data.filePath}`
            : `Backup exported successfully to:\n${res.data.filePath}`
        );
      }
    } catch (err: any) {
      console.error(err);
      alert(isRTL ? 'حدث خطأ أثناء تصدير البيانات' : 'Error exporting data');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyDbPath = () => {
    if (dbPath) {
      navigator.clipboard.writeText(dbPath);
      setCopiedDb(true);
      setTimeout(() => setCopiedDb(false), 2000);
    }
  };

  const handleSelectLanguage = (newLang: 'ar' | 'en') => {
    setLanguage(newLang);
    setSavedLanguageNotification(true);
    setTimeout(() => setSavedLanguageNotification(false), 2500);
  };

  const shortcutsList = [
    {
      category: isRTL ? 'التنقل ولوحة التحكم' : 'Navigation & Palette',
      items: [
        { keys: ['⌘', 'K'], win: ['Ctrl', 'K'], desc: isRTL ? 'البحث الشامل ولوحة الأوامر السريعة (Command Palette)' : 'Global search and Command Palette' },
        { keys: ['⌘', '1'], win: ['Ctrl', '1'], desc: isRTL ? 'الانتقال إلى صفحة النظرة العامة (Dashboard)' : 'Navigate to Dashboard' },
        { keys: ['⌘', '2'], win: ['Ctrl', '2'], desc: isRTL ? 'الانتقال إلى صفحة جميع المشاريع (Projects)' : 'Navigate to All Projects' },
        { keys: ['⌘', 'B'], win: ['Ctrl', 'B'], desc: isRTL ? 'إظهار / إخفاء الشريط الجانبي (Toggle Sidebar)' : 'Toggle Sidebar expand/collapse' },
        { keys: ['⌘', '3'], win: ['Ctrl', '3'], desc: isRTL ? 'الانتقال إلى تبويب المهام في المشروع' : 'Navigate to Tasks in project' },
        { keys: ['⌘', '4'], win: ['Ctrl', '4'], desc: isRTL ? 'الانتقال إلى تبويب الخدمات والتكاليف' : 'Navigate to Services in project' },
        { keys: ['⌘', '5'], win: ['Ctrl', '5'], desc: isRTL ? 'الانتقال إلى تبويب المشاكل والأخطاء' : 'Navigate to Issues in project' },
        { keys: ['⌘', '6'], win: ['Ctrl', '6'], desc: isRTL ? 'الانتقال إلى تبويب الملاحظات والتوثيق' : 'Navigate to Notes in project' },
        { keys: ['⌘', ','], win: ['Ctrl', ','], desc: isRTL ? 'الانتقال إلى صفحة الإعدادات واللغة' : 'Navigate to Settings & Language' },
        { keys: ['⌘', 'D'], win: ['Ctrl', 'D'], desc: isRTL ? 'تبديل المظهر بين الوضع الليلي والنهاري (Theme)' : 'Toggle Dark / Light Theme' },
        { keys: ['Esc'], win: ['Esc'], desc: isRTL ? 'إغلاق النوافذ المنبثقة' : 'Close modals and popovers' },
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
          'w-full md:w-56 bg-card flex flex-col shrink-0 overflow-y-auto p-3 space-y-1',
          isRTL ? 'border-l border-border/70' : 'border-r border-border/70'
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
        <nav className="flex md:block overflow-x-auto md:space-y-1" aria-label={t.settings.title}>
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
      <main className="page-shell flex-1 overflow-y-auto">
        <PageHeader breadcrumbs={[{ label: t.common.appName }, { label: t.settings.title, onClick: () => setActiveTab('language') }, { label: navTabs.find((tab) => tab.id === activeTab)?.label || t.settings.title }]} title={t.settings.title} description={isRTL ? 'إعدادات التطبيق والمظهر واللغة والنسخ الاحتياطي والتكاملات.' : 'Application appearance, language, backups and integrations.'} />
        {/* Notification when language changes */}
        {savedLanguageNotification && (
          <div className="p-3 rounded-xl bg-secondary/80 border border-border/80 text-foreground text-xs font-medium flex items-center gap-2 animate-in fade-in-0 duration-150 shadow-subtle">
            <Check className="h-4 w-4 shrink-0 text-foreground" />
            <span>{t.settings.language.saveSuccess}</span>
          </div>
        )}

        {/* TAB: AI SETTINGS & KEYS */}
        {activeTab === 'ai' && <AiSettingsTabContent isRTL={isRTL} />}

        {/* TAB 0: LANGUAGE SETTINGS */}
        {activeTab === 'language' && (
          <div className="space-y-5 animate-in fade-in-0 duration-150">
            <div>
              <h2 className="text-base font-bold text-foreground tracking-tight">
                {t.settings.language.title}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {t.settings.language.description}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {/* Arabic Card */}
              <div
                onClick={() => handleSelectLanguage('ar')}
                className={cn(
                  'p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-3',
                  language === 'ar'
                    ? 'border-foreground/80 bg-secondary/40 shadow-subtle'
                    : 'border-border/60 hover:border-border/80 hover:bg-secondary/30'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl select-none">🇸🇦</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-foreground">
                          {t.settings.language.arabic}
                        </h3>
                        <Badge variant="secondary" className="text-[10px] border border-border/70">
                          الافتراضية
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.settings.language.arabicDesc}
                      </p>
                    </div>
                  </div>
                  {language === 'ar' && (
                    <div className="h-5 w-5 rounded-full bg-foreground text-background flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </div>

              {/* English Card */}
              <div
                onClick={() => handleSelectLanguage('en')}
                className={cn(
                  'p-4 rounded-xl border-2 cursor-pointer transition-all duration-200 flex flex-col justify-between space-y-3',
                  language === 'en'
                    ? 'border-foreground/80 bg-secondary/40 shadow-subtle'
                    : 'border-border/60 hover:border-border/80 hover:bg-secondary/30'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl select-none">🇺🇸</span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">
                        {t.settings.language.english}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {t.settings.language.englishDesc}
                      </p>
                    </div>
                  </div>
                  {language === 'en' && (
                    <div className="h-5 w-5 rounded-full bg-foreground text-background flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: SYSTEM GUIDE & ABOUT */}
        {activeTab === 'guide' && (
          <div className="space-y-6 animate-in fade-in-0 duration-150">
            {/* About Devventory Hero Card */}
            <Card className="overflow-hidden border-border/80 bg-card/60 shadow-subtle">
              <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
                <div className="h-16 w-16 sm:h-18 sm:w-18 rounded-2xl bg-slate-900/95 dark:bg-slate-900/70 border border-border/80 p-2.5 flex items-center justify-center shrink-0 shadow-md">
                  <img
                    src={logoOutline}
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
                      {isRTL ? 'إصدار سطح المكتب' : 'Desktop Edition'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                    {isRTL
                      ? 'مساحة عمل متكاملة للمطورين لإدارة وتوثيق المشاريع، تنظيم المهام، ومتابعة الخدمات السحابية والتكاليف في بيئة عمل سريعة ومحلية بالكامل.'
                      : 'The unified developer workspace to organize and document projects, track tasks, and monitor cloud services in a fast, fully local environment.'}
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
                    • {isRTL ? 'التكامل الفوري مع VS Code و Xcode و WebStorm و Android Studio والترمنال لتصفح وتطوير المشروع بنقرة واحدة.' : 'One-click launch in VS Code, Terminal, Xcode, etc.'}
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

            <div className="space-y-4">
              {filteredShortcuts.map((cat, idx) => (
                <Card key={idx}>
                  <CardHeader className="py-2.5 px-4 border-b border-border/60 bg-muted/10">
                    <CardTitle className="text-xs font-bold text-foreground">
                      {cat.category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 divide-y divide-border/40">
                    {cat.items.map((item, iIdx) => (
                      <div
                        key={iIdx}
                        className="py-2.5 px-4 flex items-center justify-between gap-4 hover:bg-secondary/20 transition-colors"
                      >
                        <span className="text-xs text-muted-foreground">{item.desc}</span>
                        <div className="flex items-center gap-1 shrink-0 font-mono">
                          {item.keys.map((k, kIdx) => (
                            <React.Fragment key={kIdx}>
                              <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-foreground bg-muted/40 border border-border/80 rounded shadow-subtle">
                                {k}
                              </kbd>
                              {kIdx < item.keys.length - 1 && (
                                <span className="text-[10px] text-muted-foreground">+</span>
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    ))}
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
                {isRTL ? 'إدارة وقواعد البيانات والنسخ الاحتياطي' : 'Database & Backup Management'}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {isRTL ? 'إدارة قاعدة بيانات SQLite المحلية وتصدير البيانات والنسخ الاحتياطية' : 'Manage local SQLite database and export backups'}
              </p>
            </div>

            {/* Database Path Card */}
            <Card>
              <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-muted-foreground" />
                  <CardTitle className="text-xs font-bold">
                    {t.settings.backup.dbLocationTitle}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Input
                    type="text"
                    readOnly
                    value={dbPath || t.common.loading}
                    className="h-8 text-xs font-mono bg-muted/20 text-muted-foreground rounded-lg"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCopyDbPath}
                    className="h-8 text-xs shrink-0 rounded-lg gap-1 border-border/70"
                  >
                    {copiedDb ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-500" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>{t.common.copy}</span>
                      </>
                    )}
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {t.settings.backup.dbLocationNotice}
                </p>
              </CardContent>
            </Card>

            {/* Export JSON Card */}
            <Card>
              <CardHeader className="py-3 px-4 border-b border-border/60 bg-muted/10">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-muted-foreground" />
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
                  <Download className="h-3.5 w-3.5" />
                  <span>{isExporting ? t.common.loading : t.settings.backup.exportButton}</span>
                </Button>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};
