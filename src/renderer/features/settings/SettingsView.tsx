import React, { useEffect, useState } from 'react';
import {
  Database,
  Download,
  HardDrive,
  ShieldCheck,
  BookOpen,
  Keyboard,
  Search,
  FolderKanban,
  FileText,
  CheckSquare,
  AlertTriangle,
  Server,
  Sparkles,
  Command,
  HelpCircle,
  ExternalLink,
  Laptop,
  Check,
  Copy,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';

type SettingsTab = 'guide' | 'shortcuts' | 'backup';

export const SettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('guide');
  const [dbPath, setDbPath] = useState<string>('');
  const [isExporting, setIsExporting] = useState(false);
  const [shortcutSearch, setShortcutSearch] = useState('');
  const [copiedDb, setCopiedDb] = useState(false);

  useEffect(() => {
    window.api.backup.getDbPath().then((res) => {
      if (res.success && res.data) {
        setDbPath(res.data.dbPath);
      }
    });
  }, []);

  const handleExportJson = async () => {
    setIsExporting(true);
    try {
      const res = await window.api.backup.exportJson();
      if (res.success && res.data) {
        alert(`تم تصدير النسخة الاحتياطية بنجاح إلى:\n${res.data.filePath}`);
      }
    } catch (err: any) {
      console.error(err);
      alert('حدث خطأ أثناء تصدير البيانات');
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

  const shortcutsList = [
    {
      category: 'التنقل ولوحة التحكم',
      items: [
        { keys: ['⌘', 'K'], win: ['Ctrl', 'K'], desc: 'البحث الشامل ولوحة الأوامر السريعة (Command Palette)' },
        { keys: ['⌘', '1'], win: ['Ctrl', '1'], desc: 'الانتقال إلى صفحة النظرة العامة (Dashboard)' },
        { keys: ['⌘', '2'], win: ['Ctrl', '2'], desc: 'الانتقال إلى صفحة المشاريع (Projects)' },
        { keys: ['⌘', '3'], win: ['Ctrl', '3'], desc: 'الانتقال إلى صفحة المهام (Tasks)' },
        { keys: ['⌘', '4'], win: ['Ctrl', '4'], desc: 'الانتقال إلى صفحة الملاحظات والتوثيق (Notes)' },
        { keys: ['⌘', '5'], win: ['Ctrl', '5'], desc: 'الانتقال إلى صفحة المشاكل (Issues)' },
        { keys: ['⌘', '6'], win: ['Ctrl', '6'], desc: 'الانتقال إلى صفحة التكاليف والخدمات (Services)' },
        { keys: ['⌘', ','], win: ['Ctrl', ','], desc: 'الانتقال إلى صفحة الإعدادات والدليل' },
        { keys: ['⌘', 'D'], win: ['Ctrl', 'D'], desc: 'تبديل المظهر بين الوضع الليلي والنهاري (Theme)' },
        { keys: ['Esc'], win: ['Esc'], desc: 'إغلاق النوافذ المنبثقة والـ Lightbox' },
      ],
    },
    {
      category: 'الإنشاء السريع (خارج حقول الكتابة)',
      items: [
        { keys: ['N'], win: ['N'], desc: 'إنشاء مهمة جديدة فوراً' },
        { keys: ['Shift', 'N'], win: ['Shift', 'N'], desc: 'إنشاء ملاحظة جديدة فوراً وفتح المحرر' },
        { keys: ['Shift', 'P'], win: ['Shift', 'P'], desc: 'إنشاء مشروع جديد' },
        { keys: ['Shift', 'I'], win: ['Shift', 'I'], desc: 'تسجيل مشكلة تقنية جديدة' },
        { keys: ['Shift', 'S'], win: ['Shift', 'S'], desc: 'إضافة خدمة أو اشتراك جديد' },
        { keys: ['T'], win: ['T'], desc: 'التبديل السريع للمظهر (Dark / Light)' },
      ],
    },
    {
      category: 'محرر الملاحظات المتقدم (Note Editor)',
      items: [
        { keys: ['⌘', 'S'], win: ['Ctrl', 'S'], desc: 'حفظ الملاحظة فوراً (مع تعطيل الزر تلقائياً عند عدم وجود تعديلات)' },
        { keys: ['⌘', 'B'], win: ['Ctrl', 'B'], desc: 'تنسيق خط عريض (Bold)' },
        { keys: ['⌘', 'I'], win: ['Ctrl', 'I'], desc: 'تنسيق خط مائل (Italic)' },
        { keys: ['⌘', 'U'], win: ['Ctrl', 'U'], desc: 'تنسيق خط تحتي (Underline)' },
        { keys: ['⌘', 'Z'], win: ['Ctrl', 'Z'], desc: 'تراجع عن آخر تعديل (Undo)' },
        { keys: ['⌘', 'Shift', 'Z'], win: ['Ctrl', 'Y'], desc: 'إعادة التعديل (Redo)' },
        { keys: ['Ctrl', 'V'], win: ['Ctrl', 'V'], desc: 'لصق صورة مباشرة من الحافظة في مكان المؤشر' },
        { keys: ['Double Click'], win: ['Double Click'], desc: 'نقر مزدوج على أي صورة لتكبيرها شاشة كاملة (Lightbox)' },
      ],
    },
  ];

  const filteredShortcuts = shortcutsList
    .map((cat) => ({
      ...cat,
      items: cat.items.filter(
        (it) =>
          it.desc.toLowerCase().includes(shortcutSearch.toLowerCase()) ||
          it.keys.join('+').toLowerCase().includes(shortcutSearch.toLowerCase()) ||
          it.win.join('+').toLowerCase().includes(shortcutSearch.toLowerCase())
      ),
    }))
    .filter((cat) => cat.items.length > 0);

  return (
    <div className="p-8 space-y-6 w-full animate-in fade-in-0 duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-5">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <span>مركز الإعدادات والمعرفة</span>
            <Badge variant="secondary" className="text-[10px] font-mono">منجز v1.0</Badge>
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            دليل استخدام البرنامج، قائمة الاختصارات السريعة، وإدارة النسخ الاحتياطية.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-secondary/80 p-1 rounded-xl shrink-0 border border-border/60">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'guide'
                ? 'bg-card text-foreground shadow-xs border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-primary" />
            <span>دليل الاستخدام والشرح</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shortcuts')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'shortcuts'
                ? 'bg-card text-foreground shadow-xs border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 text-amber-500" />
            <span>اختصارات لوحة المفاتيح</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'backup'
                ? 'bg-card text-foreground shadow-xs border border-border/60'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Database className="h-3.5 w-3.5 text-sky-500" />
            <span>النسخ وقاعدة البيانات</span>
          </button>
        </div>
      </div>

      {/* TAB 1: USER GUIDE & MANUAL */}
      {activeTab === 'guide' && (
        <div className="space-y-6 animate-in fade-in-0 duration-150">
          {/* Welcome Banner */}
          <div className="p-6 rounded-2xl bg-linear-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 space-y-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              <h2 className="text-base font-bold text-foreground">مرحباً بك في "منجز" — مركز قيادة المشاريع التقنية</h2>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              تطبيق مكتبي مبني وفق فلسفة <strong>Local-First</strong> لإدارة كافة جوانب مشاريعك التقنية والبرمجية في بيئة واحدة متكاملة وسريعة بدون إنترنت، تحفظ بياناتك على جهازك بأعلى معايير الخصوصية والسرعة.
            </p>
          </div>

          {/* Core Modules Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. Projects */}
            <Card className="hover:border-primary/40 transition-colors">
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <FolderKanban className="h-4.5 w-4.5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">1. إدارة المشاريع (Projects)</CardTitle>
                  <p className="text-[11px] text-muted-foreground">مركز التحكم بالمشروع ومساره المحلي</p>
                </div>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>• أنشئ مشروعاً وحدد نوعه (Web, Mobile, Backend, Tool, إلخ).</p>
                <p>• <strong>ربط المجلد المحلي:</strong> اربط المشروع بمجلده على جهازك لتشغيله بضغطة زر واحدة في VS Code أو Cursor أو Terminal أو Finder.</p>
                <p>• اطلع على كافة إحصائيات المشروع والمهام والملاحظات والتكاليف في صفحة تفاصيل موحدة.</p>
              </CardContent>
            </Card>

            {/* 2. Note Editor */}
            <Card className="hover:border-amber-500/40 transition-colors">
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="h-9 w-9 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
                  <FileText className="h-4.5 w-4.5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">2. محرر الملاحظات والتوثيق (TipTap Rich Editor)</CardTitle>
                  <p className="text-[11px] text-muted-foreground">محرر WYSIWYG متكامل مع دعم Markdown</p>
                </div>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>• يدعم كافة التنسيقات: عناوين H1-H3، قوائم تفاعلية مع مربعات اختيار، قوالب أكواد مظللة، واقتباسات.</p>
                <p>• <strong>الصور والتحجيم:</strong> الصق الصور مباشرة من الحافظة (<kbd className="px-1 py-0.5 bg-secondary rounded text-[10px] font-mono">Ctrl+V</kbd>)، واستخدم شريط التحكم العائم لاختيار الأحجام (25%, 50%, 75%, 100%) أو اسحب المقابض للتحجيم الحر.</p>
                <p>• <strong>الحفظ التلقائي:</strong> اضغط <kbd className="px-1 py-0.5 bg-secondary rounded text-[10px] font-mono">⌘S</kbd> / <kbd className="px-1 py-0.5 bg-secondary rounded text-[10px] font-mono">Ctrl+S</kbd> للحفظ السريع مع مؤشر لحالة التعديلات.</p>
              </CardContent>
            </Card>

            {/* 3. Tasks */}
            <Card className="hover:border-emerald-500/40 transition-colors">
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="h-9 w-9 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
                  <CheckSquare className="h-4.5 w-4.5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">3. المهام والتنقل المباشر للملاحظات</CardTitle>
                  <p className="text-[11px] text-muted-foreground">تتبع الإنجاز وربط المهام بالتوثيق</p>
                </div>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>• أضف مهاماً عامة أو مهاماً مرتبطة مباشرة بملاحظة تقنية معينة.</p>
                <p>• <strong>الربط الذكي:</strong> انقر على أي مهمة مرتبطة بملاحظة للانتقال فوراً لمحتوى الملاحظة ومراجعة التفاصيل، مع إمكانية الرجوع بضغطة واحدة.</p>
                <p>• صنف المهام حسب الأولوية وتاريخ التسليم ومستوى الإنجاز.</p>
              </CardContent>
            </Card>

            {/* 4. Services & Costs */}
            <Card className="hover:border-purple-500/40 transition-colors">
              <CardHeader className="flex flex-row items-center gap-3 pb-2">
                <div className="h-9 w-9 rounded-xl bg-purple-500/15 text-purple-500 flex items-center justify-center shrink-0">
                  <Server className="h-4.5 w-4.5" />
                </div>
                <div>
                  <CardTitle className="text-sm font-bold">4. إدارة الخدمات والتكاليف (Services & Costs)</CardTitle>
                  <p className="text-[11px] text-muted-foreground">حساب النفقات والاشتراكات السحابية</p>
                </div>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-2 leading-relaxed">
                <p>• سجل استضافاتك واشتراكات الذكاء الاصطناعي والدومينات وقواعد البيانات.</p>
                <p>• <strong>ربط المسارات ولوحات التحكم:</strong> اضف رابط لوحة التحكم لفتحها مباشرة، أو مسار مجلد محلي إذا كانت الخدمة مشروعاً محلياً.</p>
                <p>• احسب التكلفة الشهرية والسنوية تلقائياً مع تواريخ التجديد القادمة.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: KEYBOARD SHORTCUTS */}
      {activeTab === 'shortcuts' && (
        <div className="space-y-5 animate-in fade-in-0 duration-150">
          {/* Search bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="relative w-72">
              <Search className="h-3.5 w-3.5 absolute right-2.5 top-[9px] text-muted-foreground" />
              <Input
                value={shortcutSearch}
                onChange={(e) => setShortcutSearch(e.target.value)}
                placeholder="ابحث عن اختصار..."
                className="pr-8 h-8 text-xs bg-card"
              />
            </div>
            <span className="text-[11px] text-muted-foreground font-mono">
              يدعم نظامي macOS و Windows
            </span>
          </div>

          {/* Shortcuts Grid */}
          <div className="space-y-5">
            {filteredShortcuts.map((category, idx) => (
              <div key={idx} className="space-y-2">
                <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                  <span>{category.category}</span>
                </h3>

                <div className="bg-card border border-border/60 rounded-xl overflow-hidden divide-y divide-border/30">
                  {category.items.map((item, i) => (
                    <div
                      key={i}
                      className="p-3 flex items-center justify-between gap-4 hover:bg-secondary/40 transition-colors text-xs"
                    >
                      <span className="text-foreground font-medium flex-1 leading-relaxed">
                        {item.desc}
                      </span>

                      {/* Keys Badge */}
                      <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                        {item.keys.map((k, kIdx) => (
                          <kbd
                            key={kIdx}
                            className="min-w-6 h-6 px-1.5 rounded-md bg-secondary border border-border/80 text-[11px] font-mono font-bold text-foreground flex items-center justify-center shadow-2xs"
                          >
                            {k}
                          </kbd>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BACKUP & DATABASE */}
      {activeTab === 'backup' && (
        <div className="space-y-6 animate-in fade-in-0 duration-150">
          {/* Database Location Card */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
                <Database className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <CardTitle className="text-sm font-bold">مكان قاعدة البيانات المحلية (SQLite Database)</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  ملف قاعدة بيانات SQLite مستقل تماماً ومحفوظ محلياً على جهازك.
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="flex-1 p-2.5 rounded-xl bg-muted/60 border border-border text-xs font-mono select-all break-all text-left" dir="ltr">
                  {dbPath || 'جاري تحديد المسار...'}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCopyDbPath}
                  className="h-9 px-3 gap-1.5 shrink-0 text-xs"
                >
                  {copiedDb ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedDb ? 'تم النسخ' : 'نسخ المسار'}</span>
                </Button>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>البيانات غير مرتبطة بأي خوادم خارجية ولا تحتاج لاتصال بالإنترنت.</span>
              </div>
            </CardContent>
          </Card>

          {/* Export JSON Backup */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">تصدير نسخة احتياطية شاملة (Export JSON)</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  قم بتصدير كافة المشاريع والمهام والملاحظات والخدمات والمشاكل في ملف JSON مقروء لنسخه وحفظه بأمان.
                </p>
              </div>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">
                يشمل التصدير كافة الكيانات والأنشطة والعلاقات لضمان سهولة الاسترجاع.
              </p>
              <Button
                onClick={handleExportJson}
                disabled={isExporting}
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold gap-2 rounded-xl"
              >
                <Download className="h-4 w-4" />
                <span>تصدير البيانات الآن</span>
              </Button>
            </CardContent>
          </Card>

          {/* Specs */}
          <Card>
            <CardHeader className="flex flex-row items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                <HardDrive className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold">معلومات الأمان والأداء</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-xs text-muted-foreground leading-relaxed">
              <p>• نمط التشغيل: Local-First / Offline-First بنسبة 100%</p>
              <p>• محرك قاعدة البيانات: SQLite + Drizzle ORM (وضع WAL عالي السرعة)</p>
              <p>• الحماية: Context Isolation & Secure IPC Allowlist Enabled</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};
