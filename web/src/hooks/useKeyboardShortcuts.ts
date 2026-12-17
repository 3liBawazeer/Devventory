"use client";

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
  isAnyModalOpen?: boolean;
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
  isAnyModalOpen = false,
}: UseKeyboardShortcutsProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      const key = e.key ? e.key.toLowerCase() : '';
      const rawKey = e.key || '';
      const code = e.code || '';

      // Check keys with support for Arabic keyboard layouts
      const isN = key === 'n' || code === 'KeyN' || rawKey === 'ى' || rawKey === 'آ';
      const isP = key === 'p' || code === 'KeyP' || rawKey === 'ح' || rawKey === '؛';
      const isI = key === 'i' || code === 'KeyI' || rawKey === 'ه' || rawKey === '÷';
      const isS = key === 's' || code === 'KeyS' || rawKey === 'س' || rawKey === 'ٍ';
      const isT = key === 't' || code === 'KeyT' || rawKey === 'ف' || rawKey === 'لإ';
      const isK = key === 'k' || code === 'KeyK' || rawKey === 'ن' || rawKey === '،';
      const isB = key === 'b' || code === 'KeyB' || rawKey === 'لا' || rawKey === 'ل' || rawKey === 'لآ';
      const isD = key === 'd' || code === 'KeyD' || rawKey === 'ي';
      const isComma = key === ',' || code === 'Comma' || rawKey === '،' || rawKey === 'و';

      const target = e.target as HTMLElement | null;
      const isTyping =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'textbox' ||
          target.closest('.tiptap-editor-content') !== null ||
          target.closest('input, textarea, select, [contenteditable="true"]') !== null);

      // Global Shortcuts that work even when typing in some inputs

      // ⌘ + K / Ctrl + K -> Global Search & Command Palette
      if (isCmdOrCtrl && isK) {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      // ⌘ + B / Ctrl + B -> Toggle Sidebar (only outside rich editor & inputs)
      if (isCmdOrCtrl && isB && !isTyping) {
        e.preventDefault();
        if (onToggleSidebar) {
          onToggleSidebar();
        } else {
          window.dispatchEvent(new CustomEvent('toggle-sidebar'));
        }
        return;
      }

      // ⌘ + D / Ctrl + D -> Toggle Dark / Light Theme
      if (isCmdOrCtrl && isD) {
        e.preventDefault();
        if (onToggleTheme) onToggleTheme();
        return;
      }

      // ⌘ + , -> Settings
      if (isCmdOrCtrl && isComma) {
        e.preventDefault();
        if (onNavigateToView) onNavigateToView('settings');
        return;
      }

      // ⌘ + 1 .. 6 -> Quick View Switching
      let digit: string | null = null;
      if (['1', '2', '3', '4', '5', '6'].includes(key)) {
        digit = key;
      } else if (['١', '٢', '٣', '٤', '٥', '٦'].includes(rawKey)) {
        const arabicDigits: Record<string, string> = {
          '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6',
        };
        digit = arabicDigits[rawKey] || null;
      } else if (code.startsWith('Digit') || code.startsWith('Numpad')) {
        const match = code.match(/^(?:Digit|Numpad)([1-6])$/);
        if (match) {
          digit = match[1];
        }
      }

      if (isCmdOrCtrl && digit && onNavigateToView) {
        e.preventDefault();
        const viewMap: Record<string, NavView> = {
          '1': 'dashboard',
          '2': 'projects',
          '3': 'tasks',
          '4': 'services',
          '5': 'issues',
          '6': 'notes',
        };
        const targetView = viewMap[digit];
        if (targetView) onNavigateToView(targetView);
        return;
      }

      // Escape -> Close any modal or active state
      if (e.key === 'Escape') {
        if (onCloseModal) onCloseModal();
        return;
      }

      // Shortcuts that only trigger when NOT focused on an active input/textarea and NO modal is open
      if (isTyping || isAnyModalOpen) {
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
    isAnyModalOpen,
  ]);
}
