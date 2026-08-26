import React from 'react';
import { Search, Plus, Moon, Sun, Settings } from 'lucide-react';
import { Button } from '../ui/button';
import { SidebarTrigger } from '../ui/sidebar';
import logoImg from '../../assets/logo.png';
import { cn } from '../../lib/utils';

interface HeaderProps {
  onOpenCommandPalette: () => void;
  onOpenNewProjectModal: () => void;
  onOpenNewTaskModal: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateToSettings: () => void;
  isSettingsActive: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCommandPalette,
  onOpenNewProjectModal,
  onOpenNewTaskModal,
  theme,
  onToggleTheme,
  onNavigateToSettings,
  isSettingsActive,
}) => {
  return (
    <header className="h-11 border-b border-border/60 bg-card px-3 flex items-center justify-between sticky top-0 z-40 shrink-0 select-none">
      {/* Right side in RTL: Sidebar Toggle + Brand Logo & Name */}
      <div className="flex items-center gap-2">
        <SidebarTrigger />
        <div className="flex items-center gap-2">
          <img src={logoImg} alt="منجز" className="h-6 w-6 rounded-md object-cover" />
          <span className="font-black text-xs text-foreground font-mono tracking-tight">منجز</span>
          <span className="text-[10px] text-muted-foreground font-mono bg-secondary px-1.5 py-0.5 rounded">v1.0</span>
        </div>
      </div>

      {/* Global Search Bar (⌘K) */}
      <div className="flex-1 max-w-sm mx-4">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full h-7 px-2.5 rounded-md bg-secondary/80 hover:bg-secondary border border-border/40 text-muted-foreground text-[11px] flex items-center justify-between transition-colors group"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
            <span className="truncate">بحث شامل أو إجراء سريع...</span>
          </div>
          <kbd className="text-[10px] bg-card border border-border/60 px-1 rounded font-mono text-muted-foreground shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Left side in RTL Controls: Quick Add + Theme + Settings */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          onClick={onOpenNewTaskModal}
          size="sm"
          className="h-7 px-2.5 text-[11px] font-semibold rounded-md bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
        >
          <Plus className="h-3 w-3" />
          <span>مهمة</span>
        </Button>

        <Button
          onClick={onOpenNewProjectModal}
          size="sm"
          className="h-7 px-2.5 text-[11px] font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground gap-1"
        >
          <Plus className="h-3 w-3" />
          <span>مشروع</span>
        </Button>

        <div className="w-px h-4 bg-border/60 mx-0.5" />

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          title="تبديل المظهر (فاتح / داكن)"
          className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-amber-500" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </Button>

        {/* Settings Icon Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onNavigateToSettings}
          title="الإعدادات والنسخ الاحتياطي"
          className={cn(
            'h-7 w-7 rounded-md transition-colors',
            isSettingsActive
              ? 'bg-primary/10 text-primary'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>
      </div>
    </header>
  );
};
