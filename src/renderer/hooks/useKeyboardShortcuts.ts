import { useEffect } from 'react';
import { NavView } from '../components/layout/Sidebar';

interface UseKeyboardShortcutsProps {
  onOpenCommandPalette: () => void;
  onOpenNewTaskModal: () => void;
  onOpenNewNoteModal: () => void;
  onOpenNewProjectModal?: () => void;
  onOpenNewIssueModal: () => void;
  onOpenNewServiceModal?: () => void;
  onNavigateToView?: (view: NavView) => void;
  onToggleSidebar?: () => void;
  onToggleTheme?: () => void;
  onCloseModal?: () => void;
}

export function useKeyboardShortcuts({
  onOpenCommandPalette,
  onOpenNewTaskModal,
  onOpenNewNoteModal,
  onOpenNewProjectModal,
  onOpenNewIssueModal,
  onOpenNewServiceModal,
  onNavigateToView,
  onToggleSidebar,
  onToggleTheme,
  onCloseModal,
}: UseKeyboardShortcutsProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.closest('.tiptap-editor-content'));

      // Global Shortcuts that work even when typing in some inputs

      // ⌘ + K / Ctrl + K -> Global Search & Command Palette
      if (isCmdOrCtrl && key === 'k') {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      // ⌘ + B / Ctrl + B -> Toggle Sidebar (only when not in rich editor where ⌘B is bold)
      if (isCmdOrCtrl && key === 'b' && !target.closest('.tiptap-editor-content')) {
        e.preventDefault();
        if (onToggleSidebar) onToggleSidebar();
        return;
      }

      // ⌘ + D / Ctrl + D -> Toggle Dark / Light Theme
      if (isCmdOrCtrl && key === 'd') {
        e.preventDefault();
        if (onToggleTheme) onToggleTheme();
        return;
      }

      // ⌘ + , -> Settings
      if (isCmdOrCtrl && (key === ',' || e.code === 'Comma')) {
        e.preventDefault();
        if (onNavigateToView) onNavigateToView('settings');
        return;
      }

      // ⌘ + 1 .. 6 -> Quick View Switching
      if (isCmdOrCtrl && ['1', '2', '3', '4', '5', '6'].includes(key) && onNavigateToView) {
        e.preventDefault();
        const viewMap: Record<string, NavView> = {
          '1': 'dashboard',
          '2': 'projects',
          '3': 'tasks',
          '4': 'notes',
          '5': 'issues',
          '6': 'services',
        };
        const targetView = viewMap[key];
        if (targetView) onNavigateToView(targetView);
        return;
      }

      // Escape -> Close any modal or active state
      if (e.key === 'Escape') {
        if (onCloseModal) onCloseModal();
      }

      // Shortcuts that only trigger when NOT focused on an active input/textarea
      if (isTyping) {
        return;
      }

      // N -> New Task
      if (!e.shiftKey && !isCmdOrCtrl && key === 'n') {
        e.preventDefault();
        onOpenNewTaskModal();
        return;
      }

      // Shift + N -> New Note
      if (e.shiftKey && !isCmdOrCtrl && key === 'n') {
        e.preventDefault();
        onOpenNewNoteModal();
        return;
      }

      // Shift + P or P -> New Project
      if ((e.shiftKey || key === 'p') && !isCmdOrCtrl && onOpenNewProjectModal) {
        e.preventDefault();
        onOpenNewProjectModal();
        return;
      }

      // Shift + I or I -> New Issue
      if ((e.shiftKey || key === 'i') && !isCmdOrCtrl) {
        e.preventDefault();
        onOpenNewIssueModal();
        return;
      }

      // Shift + S or S -> New Service
      if ((e.shiftKey || key === 's') && !isCmdOrCtrl && onOpenNewServiceModal) {
        e.preventDefault();
        onOpenNewServiceModal();
        return;
      }

      // T -> Toggle Theme
      if (!e.shiftKey && !isCmdOrCtrl && key === 't' && onToggleTheme) {
        e.preventDefault();
        onToggleTheme();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    onOpenCommandPalette,
    onOpenNewTaskModal,
    onOpenNewNoteModal,
    onOpenNewProjectModal,
    onOpenNewIssueModal,
    onOpenNewServiceModal,
    onNavigateToView,
    onToggleSidebar,
    onToggleTheme,
    onCloseModal,
  ]);
}
