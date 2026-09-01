import React from 'react';
import { Search, Plus, Moon, Sun, Settings } from 'lucide-react';
import { Button } from '../ui/button';
import logoImg from '../../assets/logo.png';
import { cn } from '../../lib/utils';
import { useLanguage } from '../../lib/i18n/LanguageContext';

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
  const { t } = useLanguage();

  return (
    <header className="h-11 border-b border-border/70 bg-card/85 backdrop-blur-md px-3 flex items-center justify-between sticky top-0 z-40 shrink-0 select-none app-drag-region">
      {/* Start side: Brand Logo & Name */}
      <div className="flex items-center gap-2 app-no-drag">
        <img
          src={logoImg}
          alt={t.common.appName}
          className="w-5 h-5 rounded-md object-contain shrink-0 shadow-2xs"
          style={{ width: 20, height: 20, minWidth: 20, minHeight: 20 }}
        />
        <span className="font-bold text-xs text-foreground tracking-tight">
          {t.common.appName}
        </span>
        <span className="text-[9px] text-muted-foreground font-mono bg-secondary/80 border border-border/60 px-1.5 py-0.2 rounded font-semibold">
          {t.common.version}
        </span>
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
            <span className="truncate">{t.header.searchPlaceholder}</span>
          </div>
          <kbd className="text-[10px] bg-card border border-border/60 px-1 rounded font-mono text-muted-foreground shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* End side Controls: Quick Add + Theme + Settings */}
      <div className="flex items-center gap-1.5 shrink-0 app-no-drag">
        <Button
          onClick={onOpenNewTaskModal}
          variant="outline"
          size="sm"
          className="h-7 px-2.5 text-[11px] font-medium rounded-md bg-secondary/70 hover:bg-secondary text-foreground border-border/80 gap-1"
        >
          <Plus className="h-3 w-3 text-muted-foreground" />
          <span>{t.header.quickTask}</span>
        </Button>

        <Button
          onClick={onOpenNewProjectModal}
          size="sm"
          className="h-7 px-2.5 text-[11px] font-medium rounded-md bg-foreground text-background hover:bg-foreground/90 gap-1 shadow-2xs"
        >
          <Plus className="h-3 w-3" />
          <span>{t.header.quickProject}</span>
        </Button>

        <div className="w-px h-4 bg-border/70 mx-1" />

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          title={t.header.themeToggle}
          className="h-7 w-7 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </Button>

        {/* Settings Icon Button */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onNavigateToSettings}
          title={t.header.settings}
          className={cn(
            'h-7 w-7 rounded-md transition-colors',
            isSettingsActive
              ? 'bg-secondary text-foreground font-semibold'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>
      </div>
    </header>
  );
};
