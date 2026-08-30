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
      const key = e.key ? e.key.toLowerCase() : '';
      const code = e.code || '';

      const isN = key === 'n' || code === 'KeyN';
      const isP = key === 'p' || code === 'KeyP';
      const isI = key === 'i' || code === 'KeyI';
      const isS = key === 's' || code === 'KeyS';
      const isT = key === 't' || code === 'KeyT';
      const isK = key === 'k' || code === 'KeyK';
      const isB = key === 'b' || code === 'KeyB';
      const isD = key === 'd' || code === 'KeyD';

      const target = e.target as HTMLElement;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.closest('.tiptap-editor-content') !== null);

      // Global Shortcuts that work even when typing in some inputs

      // ⌘ + K / Ctrl + K -> Global Search & Command Palette
      if (isCmdOrCtrl && isK) {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      // ⌘ + B / Ctrl + B -> Toggle Sidebar (only outside rich editor)
      if (isCmdOrCtrl && isB && !target.closest('.tiptap-editor-content')) {
        e.preventDefault();
        if (onToggleSidebar) onToggleSidebar();
        return;
      }

      // ⌘ + D / Ctrl + D -> Toggle Dark / Light Theme
      if (isCmdOrCtrl && isD) {
        e.preventDefault();
        if (onToggleTheme) onToggleTheme();
        return;
      }

      // ⌘ + , -> Settings
      if (isCmdOrCtrl && (key === ',' || code === 'Comma')) {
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
        return;
      }

      // Shortcuts that only trigger when NOT focused on an active input/textarea
      if (isTyping) {
        return;
      }

      // Shift + N -> New Note
      if (e.shiftKey && !isCmdOrCtrl && isN) {
        e.preventDefault();
        onOpenNewNoteModal();
        return;
      }

      // N (without Shift) -> New Task
      if (!e.shiftKey && !isCmdOrCtrl && isN) {
        e.preventDefault();
        onOpenNewTaskModal();
        return;
      }

      // Shift + P OR P (without Cmd/Ctrl) -> New Project
      if (!isCmdOrCtrl && isP && onOpenNewProjectModal) {
        e.preventDefault();
        onOpenNewProjectModal();
        return;
      }

      // Shift + I OR I (without Cmd/Ctrl) -> New Issue
      if (!isCmdOrCtrl && isI) {
        e.preventDefault();
        onOpenNewIssueModal();
        return;
      }

      // Shift + S OR S (without Cmd/Ctrl) -> New Service
      if (!isCmdOrCtrl && isS && onOpenNewServiceModal) {
        e.preventDefault();
        onOpenNewServiceModal();
        return;
      }

      // T (without Cmd/Ctrl) -> Toggle Theme
      if (!e.shiftKey && !isCmdOrCtrl && isT && onToggleTheme) {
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
