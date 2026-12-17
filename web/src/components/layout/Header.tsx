'use client';

import React, { useEffect, useState } from 'react';
import {
  Search,
  Plus,
  Moon,
  Sun,
  Settings,
  Languages,
  LogOut,
  User as UserIcon,
  Download,
} from 'lucide-react';
import { Button } from '../ui/button';
import { cn, modKey } from '@/lib/utils';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { PWA_INSTALL_EVENT } from '@/components/pwa/PwaSupport';

interface HeaderProps {
  onOpenCommandPalette: () => void;
  onOpenNewProjectModal: () => void;
  onOpenNewTaskModal: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onNavigateToSettings: () => void;
  isSettingsActive: boolean;
  userEmail?: string;
  userName?: string;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenCommandPalette,
  onOpenNewProjectModal,
  onOpenNewTaskModal,
  theme,
  onToggleTheme,
  onNavigateToSettings,
  isSettingsActive,
  userEmail,
  userName,
  onLogout,
}) => {
  const { t, isRTL, toggleLanguage } = useLanguage();
  const [canInstallPwa, setCanInstallPwa] = useState(false);

  useEffect(() => {
    const syncInstallState = () => {
      setCanInstallPwa(Boolean(window.__pwaInstallPrompt));
    };
    syncInstallState();
    window.addEventListener(PWA_INSTALL_EVENT, syncInstallState);
    return () => window.removeEventListener(PWA_INSTALL_EVENT, syncInstallState);
  }, []);

  const handleInstallPwa = async () => {
    const promptEvent = window.__pwaInstallPrompt;
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    window.__pwaInstallPrompt = null;
    setCanInstallPwa(false);
  };

  return (
    <header className="h-14 border-b border-border bg-card px-5 flex items-center justify-between gap-4 sticky top-0 z-40 shrink-0 select-none">
      {/* Brand name */}
      <div className="flex items-center shrink-0" dir="ltr">
        <span className="brand-wordmark font-bold text-base text-foreground">
          Dev<span>ventory</span>
        </span>
      </div>

      {/* Global Search Bar (⌘K) */}
      <div className="flex-1 max-w-sm mx-4">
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

      {/* End side Controls: Quick Add + Theme + Settings + User/Logout */}
      <div className="flex items-center gap-1.5 shrink-0">
        <Button
          onClick={onOpenNewTaskModal}
          variant="outline"
          size="sm"
          className="h-9 px-3 text-xs gap-1.5"
        >
          <Plus className="h-3 w-3 text-muted-foreground" />
          <span className="hidden sm:inline">{t.header.quickTask}</span>
        </Button>

        <Button onClick={onOpenNewProjectModal} size="sm" className="h-9 px-3 text-xs gap-1.5">
          <Plus className="h-3 w-3" />
          <span className="hidden sm:inline">{t.header.quickProject}</span>
        </Button>

        <div className="w-px h-4 bg-border/70 mx-1" />

        {canInstallPwa && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleInstallPwa}
            title={isRTL ? 'تثبيت التطبيق على الجهاز (PWA)' : 'Install App (PWA)'}
            className="h-9 px-2.5 text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/10"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{isRTL ? 'تثبيت' : 'Install'}</span>
          </Button>
        )}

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
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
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

        {(userEmail || onLogout) && (
          <>
            <div className="w-px h-4 bg-border/70 mx-1" />
            <div className="flex items-center gap-1.5">
              {userEmail && (
                <div
                  className="hidden md:flex items-center gap-1.5 px-2.5 h-8 rounded-lg bg-muted/60 border border-border/60 text-[11px] text-muted-foreground max-w-[160px]"
                  title={userEmail}
                >
                  <UserIcon className="h-3 w-3 shrink-0 text-primary" />
                  <span className="truncate">{userName || userEmail}</span>
                </div>
              )}
              {onLogout && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onLogout}
                  title={isRTL ? 'تسجيل الخروج' : 'Sign Out'}
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
};
