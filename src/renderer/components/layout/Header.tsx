import React, { useState, useEffect } from 'react';
import { Search, Plus, Moon, Sun, Settings, Languages, Minus, Square, Copy, X } from 'lucide-react';
import { Button } from '../ui/button';
import { cn, modKey } from '../../lib/utils';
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
  const { t, isRTL, toggleLanguage } = useLanguage();
  const [isMaximized, setIsMaximized] = useState(false);

  useEffect(() => {
    (window.api as any)?.windowControls?.isMaximized?.().then((max: boolean) => {
      if (typeof max === 'boolean') setIsMaximized(max);
    });
  }, []);

  const handleMinimize = () => {
    (window.api as any)?.windowControls?.minimize?.();
  };

  const handleMaximize = async () => {
    const res = await (window.api as any)?.windowControls?.maximize?.();
    if (res && typeof res.isMaximized === 'boolean') {
      setIsMaximized(res.isMaximized);
    } else {
      const max = await (window.api as any)?.windowControls?.isMaximized?.();
      setIsMaximized(!!max);
    }
  };

  const handleClose = () => {
    (window.api as any)?.windowControls?.close?.();
  };

  return (
    <header
      className="h-14 border-b border-border bg-card px-5 flex items-center justify-between gap-4 sticky top-0 z-40 shrink-0 select-none app-drag"
      onDoubleClick={handleMaximize}
    >
      {/* Brand name */}
      <div className="flex items-center shrink-0 app-no-drag" dir="ltr">
        <span className="brand-wordmark font-bold text-base text-foreground">
          Dev<span>ventory</span>
        </span>
      </div>

      {/* Global Search Bar (⌘K) */}
      <div className="flex-1 max-w-sm mx-4 app-no-drag">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full h-9 px-3 rounded-lg bg-muted hover:bg-accent border border-input text-muted-foreground text-xs flex items-center justify-between transition-colors group"
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="h-3 w-3 text-muted-foreground group-hover:text-foreground transition-colors shrink-0" />
            <span className="truncate">{t.header.searchPlaceholder}</span>
          </div>
          <kbd className="text-[10px] bg-card border border-border/60 px-1 rounded font-mono text-muted-foreground shrink-0">
            {modKey}K
          </kbd>
        </button>
      </div>

      {/* End side Controls: Quick Add + Theme + Settings + Window Controls */}
      <div className="flex items-center gap-1.5 shrink-0 app-no-drag">
        <Button
          onClick={onOpenNewTaskModal}
          variant="outline"
          size="sm"
          className="h-9 px-3 text-xs gap-1.5"
        >
          <Plus className="h-3 w-3 text-muted-foreground" />
          <span>{t.header.quickTask}</span>
        </Button>

        <Button
          onClick={onOpenNewProjectModal}
          size="sm"
          className="h-9 px-3 text-xs gap-1.5"
        >
          <Plus className="h-3 w-3" />
          <span>{t.header.quickProject}</span>
        </Button>

        <div className="w-px h-4 bg-border/70 mx-1" />

        {/* Language Toggle */}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleLanguage}
          title={isRTL ? 'تغيير اللغة إلى English' : 'Switch language to العربية'}
          className="h-9 px-2 text-xs font-semibold rounded-lg text-muted-foreground hover:text-foreground gap-1.5"
        >
          <Languages className="h-3.5 w-3.5" />
          <span className="font-mono text-[11px]">{isRTL ? 'EN' : 'عربي'}</span>
        </Button>

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleTheme}
          title={t.header.themeToggle}
          className="h-9 w-9 rounded-lg text-muted-foreground hover:text-foreground"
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
            'h-9 w-9 rounded-lg transition-colors',
            isSettingsActive
              ? 'bg-secondary text-foreground font-semibold'
              : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
          )}
        >
          <Settings className="h-3.5 w-3.5" />
        </Button>

        <div className="w-px h-4 bg-border/70 mx-1" />

        {/* Custom Window Controls (Minimize, Maximize, Close) */}
        <div className="flex items-center gap-0.5 app-no-drag">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleMinimize}
            title={isRTL ? 'تصغير' : 'Minimize'}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleMaximize}
            title={isMaximized ? (isRTL ? 'استعادة' : 'Restore') : (isRTL ? 'تكبير' : 'Maximize')}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            {isMaximized ? <Copy className="h-3 w-3" /> : <Square className="h-3 w-3" />}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            title={isRTL ? 'إغلاق' : 'Close'}
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-white hover:bg-red-600 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </header>
  );
};
