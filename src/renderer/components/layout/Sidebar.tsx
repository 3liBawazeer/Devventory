import React from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  FileText,
  AlertTriangle,
  Server,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useSidebar } from '../ui/sidebar';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

export type NavView =
  | 'dashboard'
  | 'projects'
  | 'tasks'
  | 'notes'
  | 'issues'
  | 'services'
  | 'settings';

interface SidebarProps {
  currentView: NavView;
  onNavigate: (view: NavView) => void;
  onOpenNewTaskModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onNavigate,
}) => {
  const { open, toggleSidebar } = useSidebar();

  const navItems = [
    { id: 'dashboard', label: 'نظرة عامة', icon: LayoutDashboard },
    { id: 'projects', label: 'المشاريع', icon: FolderKanban },
    { id: 'tasks', label: 'المهام', icon: CheckSquare },
    { id: 'notes', label: 'الملاحظات', icon: FileText },
    { id: 'issues', label: 'المشاكل', icon: AlertTriangle },
    { id: 'services', label: 'التكاليف والخدمات', icon: Server },
  ] as const;

  return (
    <aside
      className={cn(
        'border-l border-border/60 bg-card flex flex-col justify-between h-full select-none shrink-0 transition-all duration-200 ease-in-out',
        open ? 'w-56' : 'w-12'
      )}
    >
      <div className="p-2 space-y-1 overflow-hidden">
        {/* Sidebar Header / Toggle Header */}
        <div className="flex items-center justify-between px-1 py-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider font-mono">
          {open && <span className="truncate">القائمة الرئيسية</span>}
          <button
            type="button"
            onClick={toggleSidebar}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors mr-auto"
            title={open ? 'طي القائمة (⌘B)' : 'توسيع القائمة (⌘B)'}
          >
            {open ? <PanelRightClose className="h-3.5 w-3.5" /> : <PanelRightOpen className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentView === item.id;

            const buttonContent = (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id as NavView)}
                className={cn(
                  'w-full h-8 rounded-md text-xs font-semibold flex items-center transition-colors text-right',
                  open ? 'px-2.5 gap-2.5' : 'justify-center px-0',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-primary' : 'text-muted-foreground')} />
                {open && <span className="truncate">{item.label}</span>}
              </button>
            );

            if (!open) {
              return (
                <Tooltip key={item.id}>
                  <TooltipTrigger asChild>{buttonContent}</TooltipTrigger>
                  <TooltipContent side="left" className="font-semibold text-xs">
                    {item.label}
                  </TooltipContent>
                </Tooltip>
              );
            }

            return buttonContent;
          })}
        </nav>
      </div>

      {/* Sidebar Footer Indicator */}
      {open ? (
        <div className="p-2.5 border-t border-border/40 bg-secondary/30 text-[10px] text-muted-foreground flex items-center justify-between font-mono">
          <div className="flex items-center gap-1.5 truncate">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="truncate">SQLite Local</span>
          </div>
          <span className="text-[10px] opacity-75 shrink-0">Offline</span>
        </div>
      ) : (
        <div className="p-2 border-t border-border/40 flex justify-center" title="متصل محلياً">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
        </div>
      )}
    </aside>
  );
};
