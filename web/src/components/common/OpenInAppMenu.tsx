"use client";

import { systemGateway } from '@/core/system.gateway';
import { cn } from '@/lib/utils';
import React, { useState } from 'react';
import {
  Folder,
  FolderOpen,
  Terminal,
  Code2,
  ChevronDown,
  Laptop,
  Check,
  Copy,
  Sparkles,
  MoreHorizontal,
} from 'lucide-react';
import { Button } from '../ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '../ui/dropdown-menu';
import { useLanguage } from '../../lib/i18n/LanguageContext';

interface OpenInAppMenuProps {
  folderPath?: string | null;
  onLinkFolder?: () => void;
  className?: string;
  variant?: 'full' | 'compact';
}

export const OpenInAppMenu: React.FC<OpenInAppMenuProps> = ({
  folderPath,
  onLinkFolder,
  className,
  variant = 'full',
}) => {
  const { isRTL, t } = useLanguage();
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);
  const canOpenNative = systemGateway.canSelectFolder();

  const handleCopyPath = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!folderPath) return;
    await systemGateway.writeClipboard({ text: folderPath });
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1800);
  };

  const handleOpenFolder = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!folderPath) {
      if (onLinkFolder) onLinkFolder();
      return;
    }
    const res = await systemGateway.openFolder(folderPath);
    if (res && !res.success && res.error) {
      alert(res.error);
    }
  };

  const handleOpenApp = async (appName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!folderPath) {
      if (onLinkFolder) onLinkFolder();
      return;
    }
    setLastAction(appName);
    setTimeout(() => setLastAction(null), 2000);
    const res = await systemGateway.openInApp({ folderPath, appName });
    if (res && !res.success && res.error && !res.canceled) {
      alert(res.error);
    }
  };

  if (!folderPath) {
    if (!onLinkFolder || !canOpenNative) return null;
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={onLinkFolder}
        className="h-7 gap-1.5 text-[11px] border-dashed border-border hover:border-primary text-muted-foreground hover:text-primary"
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <Folder className="h-3 w-3" />
        <span>{t.openIn.linkFolder}</span>
      </Button>
    );
  }

  // On Web/PWA, native OS folder/IDE launching is unavailable; show a clean Copy Path badge/button instead.
  if (!canOpenNative) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={handleCopyPath}
        title={`${t.common.copyPath}: ${folderPath}`}
        className={cn(
          'h-7 gap-1.5 text-[11px] border-border/60 hover:bg-secondary text-muted-foreground hover:text-foreground max-w-[220px]',
          className
        )}
        dir={isRTL ? 'rtl' : 'ltr'}
      >
        <Folder className="h-3 w-3 text-primary shrink-0" />
        <span className="truncate font-mono text-[10px]" dir="ltr">
          {folderPath}
        </span>
        {copiedPath ? (
          <Check className="h-3 w-3 text-emerald-500 shrink-0" />
        ) : (
          <Copy className="h-3 w-3 opacity-60 shrink-0" />
        )}
      </Button>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()} dir={isRTL ? 'rtl' : 'ltr'}>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleOpenFolder}
          className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground gap-1"
          title={`${isRTL ? 'فتح المجلد' : 'Open folder'}: ${folderPath}`}
        >
          <FolderOpen className="h-3 w-3 text-primary" />
          <span className="hidden sm:inline">{t.openIn.openFolder}</span>
        </Button>

        <DropdownMenu dir={isRTL ? 'rtl' : 'ltr'}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-foreground"
              title={isRTL ? 'فتح في تطبيقات أخرى' : 'Open in other apps'}
            >
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={isRTL ? 'start' : 'end'} className={`w-56 text-start ${isRTL ? '[direction:rtl]' : '[direction:ltr]'}`}>
            <DropdownMenuLabel>{t.openIn.editorsAndApps}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={(e) => handleOpenApp('antigravity', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-purple-400 shrink-0" />
                <span>Antigravity IDE</span>
              </div>
              {lastAction === 'antigravity' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('vscode', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-sky-500 shrink-0" />
                <span>VS Code</span>
              </div>
              {lastAction === 'vscode' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('cursor', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Laptop className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
                <span>Cursor IDE</span>
              </div>
              {lastAction === 'cursor' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('terminal', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>موجّه الأوامر (Terminal)</span>
              </div>
              {lastAction === 'terminal' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('zed', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Zed Editor</span>
              </div>
              {lastAction === 'zed' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('webstorm', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <Code2 className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span>WebStorm</span>
              </div>
              {lastAction === 'webstorm' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={(e) => handleOpenFolder(e)} className="justify-between">
              <div className="flex items-center gap-2">
                <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>{t.openIn.finder}</span>
              </div>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('other', e)} className="justify-between">
              <div className="flex items-center gap-2">
                <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>{t.openIn.other}</span>
              </div>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center gap-1.5 ${className || ''}`}
      onClick={(e) => e.stopPropagation()}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Primary Action: Open in File Manager */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleOpenFolder}
        className="h-7 gap-1.5 text-[11px] border-border/60 hover:bg-secondary"
        title={`${isRTL ? 'المسار' : 'Path'}: ${folderPath}`}
      >
        <FolderOpen className="h-3.5 w-3.5 text-primary" />
        <span>{t.openIn.fileManager}</span>
      </Button>

      {/* Secondary Dropdown: Open in Editors / Terminal */}
      <DropdownMenu dir={isRTL ? 'rtl' : 'ltr'}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-[11px] gap-1.5 border-border/60 hover:bg-secondary text-muted-foreground hover:text-foreground"
          >
            <span>{t.openIn.openInApps}</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align={isRTL ? 'start' : 'end'} className={`w-56 text-start ${isRTL ? '[direction:rtl]' : '[direction:ltr]'}`}>
          <DropdownMenuLabel>{t.openIn.editorsAndApps}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={(e) => handleOpenApp('antigravity', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-purple-400 shrink-0" />
              <span>Antigravity IDE</span>
            </div>
            {lastAction === 'antigravity' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('vscode', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-sky-500 shrink-0" />
              <span>Visual Studio Code</span>
            </div>
            {lastAction === 'vscode' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('cursor', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Laptop className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
              <span>Cursor IDE</span>
            </div>
            {lastAction === 'cursor' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('terminal', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>موجّه الأوامر (Terminal)</span>
            </div>
            {lastAction === 'terminal' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('zed', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span>Zed Editor</span>
            </div>
            {lastAction === 'zed' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('webstorm', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-rose-500 shrink-0" />
              <span>WebStorm IDE</span>
            </div>
            {lastAction === 'webstorm' && <Check className="h-3 w-3 text-emerald-500 shrink-0" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleOpenFolder} className="justify-between">
            <div className="flex items-center gap-2">
              <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>{t.openIn.finder}</span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('other', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <MoreHorizontal className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span>{t.openIn.other}</span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
