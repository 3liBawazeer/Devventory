import React, { useState } from 'react';
import {
  Folder,
  FolderOpen,
  Terminal,
  Code2,
  ChevronDown,
  ExternalLink,
  Laptop,
  Check,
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
  const [lastAction, setLastAction] = useState<string | null>(null);

  const handleOpenFolder = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!folderPath) {
      if (onLinkFolder) onLinkFolder();
      return;
    }
    const res = await window.api.system.openFolder(folderPath);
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
    const res = await window.api.system.openInApp({ folderPath, appName });
    if (res && !res.success && res.error) {
      alert(res.error);
    }
  };

  if (!folderPath) {
    if (!onLinkFolder) return null;
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={onLinkFolder}
        className="h-7 gap-1.5 text-[11px] border-dashed border-border hover:border-primary text-muted-foreground hover:text-primary"
      >
        <Folder className="h-3 w-3" />
        <span>ربط مجلد محلي</span>
      </Button>
    );
  }

  if (variant === 'compact') {
    return (
      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleOpenFolder}
          className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground gap-1"
          title={`فتح المجلد: ${folderPath}`}
        >
          <FolderOpen className="h-3 w-3 text-primary" />
          <span className="hidden sm:inline">فتح المجلد</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-foreground"
              title="فتح في تطبيقات أخرى"
            >
              <ChevronDown className="h-3 w-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 text-right">
            <DropdownMenuLabel>فتح المجلد في...</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={(e) => handleOpenFolder(e)}>
              <FolderOpen className="h-3.5 w-3.5 text-primary" />
              <span>مدير الملفات (Finder)</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('vscode', e)}>
              <Code2 className="h-3.5 w-3.5 text-sky-500" />
              <span>VS Code</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('cursor', e)}>
              <Laptop className="h-3.5 w-3.5 text-indigo-500" />
              <span>Cursor IDE</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('terminal', e)}>
              <Terminal className="h-3.5 w-3.5 text-emerald-500" />
              <span>الطرفية (Terminal)</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('zed', e)}>
              <Code2 className="h-3.5 w-3.5 text-amber-500" />
              <span>Zed Editor</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={(e) => handleOpenApp('webstorm', e)}>
              <Code2 className="h-3.5 w-3.5 text-rose-500" />
              <span>WebStorm</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-1.5 ${className || ''}`} onClick={(e) => e.stopPropagation()}>
      {/* Primary Action: Open in File Manager */}
      <Button
        variant="outline"
        size="sm"
        onClick={handleOpenFolder}
        className="h-7 gap-1.5 text-[11px] border-border/60 hover:bg-secondary"
        title={`المسار: ${folderPath}`}
      >
        <FolderOpen className="h-3.5 w-3.5 text-primary" />
        <span>مدير الملفات</span>
      </Button>

      {/* Secondary Dropdown: Open in Editors / Terminal */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 px-2 text-[11px] gap-1 border-border/60 hover:bg-secondary text-muted-foreground hover:text-foreground"
          >
            <span>فتح في التطبيقات</span>
            <ChevronDown className="h-3 w-3 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 text-right">
          <DropdownMenuLabel>محررات الأكواد والتطبيقات</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={(e) => handleOpenApp('vscode', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-sky-500" />
              <span>Visual Studio Code</span>
            </div>
            {lastAction === 'vscode' && <Check className="h-3 w-3 text-emerald-500" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('cursor', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Laptop className="h-3.5 w-3.5 text-indigo-500" />
              <span>Cursor IDE</span>
            </div>
            {lastAction === 'cursor' && <Check className="h-3 w-3 text-emerald-500" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('terminal', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-emerald-500" />
              <span>موجّه الأوامر (Terminal)</span>
            </div>
            {lastAction === 'terminal' && <Check className="h-3 w-3 text-emerald-500" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('zed', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-amber-500" />
              <span>Zed Editor</span>
            </div>
            {lastAction === 'zed' && <Check className="h-3 w-3 text-emerald-500" />}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={(e) => handleOpenApp('webstorm', e)} className="justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="h-3.5 w-3.5 text-rose-500" />
              <span>WebStorm IDE</span>
            </div>
            {lastAction === 'webstorm' && <Check className="h-3 w-3 text-emerald-500" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleOpenFolder}>
            <FolderOpen className="h-3.5 w-3.5 text-primary" />
            <span>مدير الملفات (Finder)</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};
