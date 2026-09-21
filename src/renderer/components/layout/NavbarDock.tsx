import React from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  AlertTriangle,
  Server,
  Settings,
  Search,
  Sun,
  Moon,
} from 'lucide-react';
import { cn, modKey } from '../../lib/utils';
import logoOutline from '../../assets/devventory-logo-outline.png';

export type NavView =
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'notes'
  | 'issues'
  | 'services'
  | 'settings';

interface NavbarDockProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  onOpenCommandPalette: () => void;
  onOpenNewTaskModal: () => void;
  onOpenNewProjectModal: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const NavbarDock: React.FC<NavbarDockProps> = ({
  currentView,
  onNavigate,
  onOpenCommandPalette,
  onOpenNewTaskModal,
  onOpenNewProjectModal,
  theme,
  onToggleTheme,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'projects', label: 'المشاريع', icon: FolderKanban },
    { id: 'tasks', label: 'المهام', icon: CheckSquare },
    { id: 'services', label: 'التكاليف', icon: Server },
    { id: 'issues', label: 'المشاكل', icon: AlertTriangle },
    { id: 'notes', label: 'الملاحظات', icon: FileText },
    { id: 'settings', label: 'الإعدادات', icon: Settings },
  ] as const;

  return (
    <header className="sticky top-0 z-50 bg-card border-b border-border h-11 flex items-center px-4 shrink-0">
      <div className="flex items-center justify-between w-full gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0 select-none">
          <div className="h-7 w-7 rounded-lg bg-slate-900/95 dark:bg-slate-900/60 border border-border/80 p-1 flex items-center justify-center shadow-xs">
            <img src={logoOutline} alt="Devventory" className="h-full w-full object-contain" />
          </div>
          <span dir="ltr" className="font-bold text-sm text-foreground tracking-tight">Devventory</span>
        </div>

        {/* Nav Tabs */}
        <nav className="flex items-center gap-0.5 flex-1 justify-center">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id as NavView)}
                className={cn(
                  'px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 transition-colors rounded-md',
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onOpenCommandPalette}
            className="h-6 px-2 rounded-md bg-secondary hover:bg-accent text-muted-foreground text-[11px] flex items-center gap-1 transition-colors font-mono"
          >
            <Search className="h-3 w-3" />
            <span className="hidden lg:inline">{modKey}K</span>
          </button>
          <button
            onClick={onToggleTheme}
            className="h-6 w-6 rounded-md hover:bg-secondary flex items-center justify-center text-muted-foreground transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
    </header>
  );
};
