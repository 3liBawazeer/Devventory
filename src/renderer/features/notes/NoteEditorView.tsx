import { systemGateway } from '@/core/system.gateway';
import { issuesRepository } from '@/features/issues/data/issues.repository';
import { notesRepository } from '@/features/notes/data/notes.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { Issue } from '@shared/features/issues/issue.types';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs';
import { noteTypeLabel } from '../../lib/entity-labels';
import { PageHeader } from '../../components/common/PageLayout';
import { AppScopeSelect } from '@/components/common/AppScopeSelect';
import { useLanguage } from '../../lib/i18n/LanguageContext';
import { modKey } from '../../lib/utils';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select';
import {
  ArrowRight,
  Pin,
  Image as ImageIcon,
  Plus,
  Trash2,
  Check,
  ListTodo,
  Bold,
  Italic,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Code,
  Quote,
  Minus,
  Strikethrough,
  Underline as UnderlineIcon,
  Highlighter,
  Link as LinkIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Undo2,
  Redo2,
  Save,
  Maximize2,
  Eye,
  PenLine,
  Table2,
  TableProperties,
  Rows3,
  Columns3,
  Merge,
  Split,
  CornerDownLeft,
  X,
  Eraser,
  Settings2,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { Note, NoteType } from '@shared/features/notes/note.types';
import { Task } from '@shared/features/tasks/task.types';
import { Project } from '@shared/features/projects/project.types';
import { ImageLightbox } from '../../components/common/ImageLightbox';
import { AiExtractItemsModal } from '@/features/notes/components/AiExtractItemsModal';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { marked } from 'marked';

// TipTap imports
import { useEditor, EditorContent } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Highlight from '@tiptap/extension-highlight';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { common, createLowlight } from 'lowlight';

const lowlight = createLowlight(common);

// Configure marked for RTL and code highlighting
marked.setOptions({
  breaks: true,
  gfm: true,
});

// Custom callback to trigger lightbox from within nodeview
let globalOpenLightbox: ((url: string, title?: string) => void) | null = null;

// Custom resizable image extension with interactive toolbar & smooth handles
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        parseHTML: (element) => element.getAttribute('width') || element.style.width || '100%',
        renderHTML: (attributes) => {
          if (!attributes.width) return {};
          return {
            width: attributes.width,
            style: `width: ${attributes.width}; max-width: 100%;`,
          };
        },
      },
      alignment: {
        default: 'center',
        parseHTML: (element) => element.getAttribute('data-align') || 'center',
        renderHTML: (attributes) => {
          return {
            'data-align': attributes.alignment || 'center',
          };
        },
      },
    };
  },
  addNodeView() {
    return ({ node, getPos, editor }) => {
      const container = document.createElement('div');
      container.classList.add('tiptap-resizable-image-wrapper');
      container.setAttribute('data-align', node.attrs.alignment || 'center');
      container.contentEditable = 'false';

      // Inner image frame
      const frame = document.createElement('div');
      frame.classList.add('tiptap-image-frame');
      if (node.attrs.width) {
        frame.style.width = node.attrs.width;
      }

      const img = document.createElement('img');
      img.src = node.attrs.src;
      img.alt = node.attrs.alt || '';
      img.title = node.attrs.title || '';
      img.classList.add('tiptap-resizable-image');
      img.draggable = false;

      // Click to open lightbox
      img.addEventListener('dblclick', () => {
        if (globalOpenLightbox) {
          globalOpenLightbox(node.attrs.src, node.attrs.alt || 'صورة الملاحظة');
        }
      });

      // Quick Floating Toolbar
      const toolbar = document.createElement('div');
      toolbar.classList.add('tiptap-image-floating-toolbar');

      // Helper to create toolbar button
      const createBtn = (label: string, title: string, onClick: () => void, isDanger = false) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.innerHTML = label;
        btn.title = title;
        btn.className = `tiptap-img-toolbar-btn ${isDanger ? 'danger' : ''}`;
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          onClick();
        });
        return btn;
      };

      // Size preset handlers
      const setWidthPreset = (w: string) => {
        frame.style.width = w;
        if (typeof getPos === 'function') {
          const pos = getPos();
          if (pos !== undefined) {
            editor.chain().focus().command(({ tr }) => {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, width: w });
              return true;
            }).run();
          }
        }
      };

      const setAlignPreset = (align: string) => {
        container.setAttribute('data-align', align);
        if (typeof getPos === 'function') {
          const pos = getPos();
          if (pos !== undefined) {
            editor.chain().focus().command(({ tr }) => {
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, alignment: align });
              return true;
            }).run();
          }
        }
      };

      toolbar.appendChild(createBtn('25%', 'عرض ربع الصفحة (25%)', () => setWidthPreset('25%')));
      toolbar.appendChild(createBtn('50%', 'عرض نصف الصفحة (50%)', () => setWidthPreset('50%')));
      toolbar.appendChild(createBtn('75%', 'عرض 75%', () => setWidthPreset('75%')));
      toolbar.appendChild(createBtn('100%', 'عرض كامل الصفحة (100%)', () => setWidthPreset('100%')));

      const divider = document.createElement('span');
      divider.className = 'tiptap-img-toolbar-divider';
      toolbar.appendChild(divider);

      toolbar.appendChild(createBtn('يمين', 'محاذاة لليمين', () => setAlignPreset('right')));
      toolbar.appendChild(createBtn('وسط', 'توسيط الصورة', () => setAlignPreset('center')));
      toolbar.appendChild(createBtn('يسار', 'محاذاة لليسار', () => setAlignPreset('left')));

      const divider2 = document.createElement('span');
      divider2.className = 'tiptap-img-toolbar-divider';
      toolbar.appendChild(divider2);

      toolbar.appendChild(
        createBtn('🔍', 'تكبير في شاشة كاملة', () => {
          if (globalOpenLightbox) {
            globalOpenLightbox(node.attrs.src, node.attrs.alt || 'صورة الملاحظة');
          }
        })
      );

      toolbar.appendChild(
        createBtn('🗑️', 'حذف الصورة', () => {
          if (typeof getPos === 'function') {
            const pos = getPos();
            if (pos !== undefined) {
              editor.chain().focus().deleteRange({ from: pos, to: pos + 1 }).run();
            }
          }
        }, true)
      );

      // Live Size Badge
      const sizeBadge = document.createElement('div');
      sizeBadge.classList.add('tiptap-image-size-badge');
      sizeBadge.style.display = 'none';

      // Left & Right Resize Handles
      const handleRight = document.createElement('div');
      handleRight.classList.add('tiptap-resize-handle', 'handle-right');

      const handleLeft = document.createElement('div');
      handleLeft.classList.add('tiptap-resize-handle', 'handle-left');

      const initResize = (e: MouseEvent, direction: 'left' | 'right') => {
        e.preventDefault();
        e.stopPropagation();
        const startX = e.clientX;
        const startWidth = frame.offsetWidth;
        const parentWidth = container.parentElement?.clientWidth || window.innerWidth;

        sizeBadge.style.display = 'block';
        sizeBadge.textContent = `${startWidth}px`;

        const onMouseMove = (moveEvent: MouseEvent) => {
          const deltaX = moveEvent.clientX - startX;
          // If dragging left handle, moving left increases width (deltaX is negative)
          // If dragging right handle, moving right increases width (deltaX is positive)
          const multiplier = direction === 'left' ? -1 : 1;
          const newWidthPx = Math.max(100, Math.min(parentWidth, startWidth + deltaX * multiplier));
          frame.style.width = `${newWidthPx}px`;
          sizeBadge.textContent = `${Math.round(newWidthPx)}px`;
        };

        const onMouseUp = () => {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          sizeBadge.style.display = 'none';

          if (typeof getPos === 'function') {
            const pos = getPos();
            if (pos !== undefined) {
              editor.chain().focus().command(({ tr }) => {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  width: frame.style.width,
                });
                return true;
              }).run();
            }
          }
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      };

      handleRight.addEventListener('mousedown', (e) => initResize(e, 'right'));
      handleLeft.addEventListener('mousedown', (e) => initResize(e, 'left'));

      frame.appendChild(toolbar);
      frame.appendChild(img);
      frame.appendChild(handleRight);
      frame.appendChild(handleLeft);
      frame.appendChild(sizeBadge);
      container.appendChild(frame);

      return {
        dom: container,
        update: (updatedNode) => {
          if (updatedNode.type.name !== 'image') return false;
          img.src = updatedNode.attrs.src;
          if (updatedNode.attrs.width) frame.style.width = updatedNode.attrs.width;
          if (updatedNode.attrs.alignment) container.setAttribute('data-align', updatedNode.attrs.alignment);
          return true;
        },
      };
    };
  },
});

interface NoteEditorViewProps {
  noteToEdit?: Note | null;
  defaultProjectId?: number | null;
  defaultAppId?: number | null;
  onScopeChange?: (scope: { projectId: number | null; appId: number | null; noteId?: number }) => void;
  onBack: () => void;
  onSuccess: () => void;
  backLabel?: string;
  breadcrumbParentLabel?: string;
}

export const NoteEditorView: React.FC<NoteEditorViewProps> = ({
  noteToEdit,
  defaultProjectId,
  defaultAppId,
  onScopeChange,
  onBack,
  onSuccess,
  backLabel = 'العودة للملاحظات',
  breadcrumbParentLabel,
}) => {
  const { isRTL, dir, t } = useLanguage();
  const fieldId = React.useId();
  const [appId, setAppId] = useState<number | null>(noteToEdit ? noteToEdit.appId ?? null : defaultAppId ?? null);
  const [currentNote, setCurrentNote] = useState<Note | null>(noteToEdit || null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number | null>(noteToEdit ? noteToEdit.projectId : defaultProjectId ?? null);
  const [title, setTitle] = useState(noteToEdit?.title || '');
  const [noteType, setNoteType] = useState<NoteType>(noteToEdit?.noteType || 'general');
  const [isPinned, setIsPinned] = useState(noteToEdit?.isPinned || false);
  const [images, setImages] = useState<string[]>(noteToEdit?.images || []);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  useEffect(() => { onScopeChange?.({ projectId, appId, noteId: currentNote?.id }); }, [projectId, appId, currentNote?.id, onScopeChange]);

  useEffect(() => {
    setCurrentNote(noteToEdit || null);
  }, [noteToEdit]);

  // View mode: 'edit' or 'preview'
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>(noteToEdit ? 'preview' : 'edit');

  // AI modal state
  const [isAiExtractOpen, setIsAiExtractOpen] = useState(false);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [aiHasKey, setAiHasKey] = useState(false);

  // Lightbox modal state
  const [activeLightboxImg, setActiveLightboxImg] = useState<{ url: string; title: string } | null>(null);

  // Linked tasks inside this note
  const [tasks, setTasks] = useState<Task[]>([]);
  const [noteIssues, setNoteIssues] = useState<Issue[]>([]);
  const [sidebarTab, setSidebarTab] = useState<'tasks' | 'issues'>('tasks');
  const [newIssueTitle, setNewIssueTitle] = useState('');
  const [isAddingIssue, setIsAddingIssue] = useState(false);
  const [sidebarError, setSidebarError] = useState<string | null>(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [linkedAnchor, setLinkedAnchor] = useState<string | null>(null);
  const newTaskInputRef = useRef<HTMLInputElement>(null);

  // Register lightbox trigger
  useEffect(() => {
    globalOpenLightbox = (url: string, title?: string) => {
      setActiveLightboxImg({ url, title: title || 'معاينة الصورة' });
    };
    return () => {
      globalOpenLightbox = null;
    };
  }, []);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(!noteToEdit);
  const isInitialLoadRef = useRef(true);

  // TipTap Editor
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
        heading: { levels: [1, 2, 3] },
      }),
      ResizableImage.configure({
        inline: false,
        allowBase64: true,
      }),
      Placeholder.configure({
        placeholder: isRTL ? 'اكتب تفاصيل الملاحظة هنا...' : 'Write your note here...',
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'tiptap-link' },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Underline,
      Highlight.configure({ multicolor: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Table.configure({
        resizable: true,
        HTMLAttributes: { class: 'tiptap-table' },
      }),
      TableRow,
      TableCell,
      TableHeader,
    ],
    onUpdate: () => {
      if (!isInitialLoadRef.current) {
        setHasUnsavedChanges(true);
      }
    },
    editorProps: {
      attributes: {
        class: 'tiptap-editor-content',
        dir,
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;

        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf('image') !== -1) {
            event.preventDefault();
            const blob = items[i].getAsFile();
            if (blob) {
              const reader = new FileReader();
              reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                if (dataUrl) {
                  setImages((prev) => [...prev, dataUrl]);
                  setHasUnsavedChanges(true);
                  editor?.chain().focus().setImage({ src: dataUrl, alt: 'صورة ملصقة' }).run();
                }
              };
              reader.readAsDataURL(blob);
            }
            return true;
          }
        }
        return false;
      },
    },
    content: '',
  });

  // Fetch projects list
  useEffect(() => {
    projectsRepository.getAll().then((res: any) => {
      if (res.success && res.data && res.data.length > 0) {
        setProjects(res.data);

      }
    });
  }, [defaultProjectId, noteToEdit]);

  // Load existing note data or reset
  useEffect(() => {
    if (editor) {
      isInitialLoadRef.current = true;
      if (noteToEdit) {
        setProjectId(noteToEdit.projectId);
        setAppId(noteToEdit.appId ?? null);
        setTitle(noteToEdit.title || '');
        setNoteType(noteToEdit.noteType || 'general');
        setIsPinned(noteToEdit.isPinned || false);
        setImages(noteToEdit.images || []);
        loadNoteTasks(noteToEdit.id);
        loadNoteIssues(noteToEdit.id);

        if (noteToEdit.contentHtml) {
          editor.commands.setContent(noteToEdit.contentHtml);
        } else if (noteToEdit.content) {
          const htmlContent = convertPlainTextToHtml(noteToEdit.content, noteToEdit.images || []);
          editor.commands.setContent(htmlContent);
        } else {
          editor.commands.setContent('');
        }
        setHasUnsavedChanges(false);
      } else {
        setTitle('');
        setNoteType('general');
        setIsPinned(false);
        setImages([]);
        setTasks([]);
        setNoteIssues([]);
        editor.commands.setContent('');
        setProjectId(defaultProjectId ?? null);
        setAppId(defaultAppId ?? null);
        setHasUnsavedChanges(false);
      }
      setNewTaskTitle('');
      setNewIssueTitle('');
      setSidebarError(null);
      setTimeout(() => {
        isInitialLoadRef.current = false;
      }, 100);
    }
  }, [noteToEdit, defaultProjectId, defaultAppId, editor]);

  // Convert legacy plain text + image tags to HTML for TipTap
  const convertPlainTextToHtml = (text: string, imgs: string[]): string => {
    let html = text;
    html = html.replace(/\[image:(\d+)(?::([^\]]+))?\]/g, (_match, indexStr) => {
      const idx = parseInt(indexStr, 10) - 1;
      const imgUrl = imgs[idx] || '';
      if (imgUrl) {
        return `<img src="${imgUrl}" alt="صورة مرفقة" />`;
      }
      return '';
    });
    const lines = html.split('\n');
    return lines
      .map((line) => {
        if (line.trim() === '') return '<p></p>';
        return `<p>${line}</p>`;
      })
      .join('');
  };

  const loadNoteTasks = async (noteId: number) => {
    try {
      const res = await tasksRepository.getByNoteId(noteId);
      if (res.success && res.data) {
        setTasks(res.data);
      }
    } catch (err) {
      console.error('Failed to load note tasks:', err);
    }
  };

  const loadNoteIssues = async (noteId: number) => {
    try {
      const response = await issuesRepository.getByNoteId(noteId);
      if (!response.success) throw new Error(response.error || 'تعذر جلب المشاكل');
      setNoteIssues(response.data || []);
    } catch (error: any) { setSidebarError(error.message); }
  };

  // Attach Image from file dialog
  const handleSelectImage = async () => {
    try {
      const res = await systemGateway.selectImage();
      if (res && res.success && res.dataUrl) {
        setImages((prev) => [...prev, res.dataUrl]);
        editor?.chain().focus().setImage({ src: res.dataUrl, alt: res.fileName || 'صورة مرفقة' }).run();
      }
    } catch (err) {
      console.error('Failed to select image:', err);
    }
  };

  // Add link
  const handleAddLink = useCallback(() => {
    if (!editor) return;
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('أدخل الرابط:', previousUrl || 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }, [editor]);

  // Action from BubbleMenu: link selected text to a task
  const handleCreateTaskFromSelection = (kind: 'tasks' | 'issues' = 'tasks') => {
    setSidebarTab(kind);
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to, ' ').trim();
    if (!selectedText) return;

    const snippet = selectedText.length > 100 ? selectedText.slice(0, 97) + '...' : selectedText;
    setLinkedAnchor(snippet);

    // Apply gentle highlight to the selected text so it stands out
    editor.chain().focus().setHighlight().run();

    // Focus the task title input in the sidebar
    setTimeout(() => {
      newTaskInputRef.current?.focus();
    }, 80);
  };

  // Remove highlight formatting from specific text snippet
  const removeHighlightForText = (rawText: string) => {
    if (!editor || !rawText) return;
    let clean = rawText.replace(/^quote:\s*/, '').trim();
    if (clean.endsWith('...')) {
      clean = clean.slice(0, -3).trim();
    }
    if (!clean) return;

    const doc = editor.state.doc;
    const rangesToRemove: { from: number; to: number }[] = [];

    doc.descendants((node, pos) => {
      if (node.isText && node.text && node.text.includes(clean)) {
        let index = node.text.indexOf(clean);
        while (index !== -1) {
          rangesToRemove.push({
            from: pos + index,
            to: pos + index + clean.length,
          });
          index = node.text.indexOf(clean, index + clean.length);
        }
      }
      return true;
    });

    if (rangesToRemove.length > 0) {
      const originalSelection = editor.state.selection;
      let chain = editor.chain();
      for (const range of rangesToRemove) {
        chain = chain.setTextSelection(range).unsetHighlight();
      }
      try {
        chain = chain.setTextSelection(originalSelection);
      } catch {
        // ignore out of bounds
      }
      chain.run();
      setHasUnsavedChanges(true);
    }
  };

  // Clean all orphaned highlights in document that don't belong to any active task
  const handleCleanOrphanedHighlights = () => {
    if (!editor) return;
    const activeQuotes = [...tasks, ...noteIssues]
      .filter((t) => t.description?.startsWith('quote:'))
      .map((t) => {
        let q = t.description!.replace(/^quote:\s*/, '').trim();
        if (q.endsWith('...')) q = q.slice(0, -3).trim();
        return q;
      })
      .filter(Boolean);

    const doc = editor.state.doc;
    const rangesToUnset: { from: number; to: number }[] = [];

    doc.descendants((node, pos) => {
      if (node.isText && node.marks && node.marks.some((m) => m.type.name === 'highlight')) {
        const text = node.text || '';
        const isLinkedToActiveTask = activeQuotes.some(
          (q) => text.includes(q) || q.includes(text)
        );
        if (!isLinkedToActiveTask) {
          rangesToUnset.push({ from: pos, to: pos + node.nodeSize });
        }
      }
      return true;
    });

    if (rangesToUnset.length > 0) {
      let chain = editor.chain();
      for (const r of rangesToUnset) {
        chain = chain.setTextSelection(r).unsetHighlight();
      }
      chain.run();
      setHasUnsavedChanges(true);
    }
  };

  const handleClearLinkedAnchor = () => {
    if (linkedAnchor) {
      const otherTasksWithQuote = [...tasks, ...noteIssues].some((t) => t.description?.includes(linkedAnchor));
      if (!otherTasksWithQuote) {
        removeHighlightForText(linkedAnchor);
      }
    }
    setLinkedAnchor(null);
  };

  // Jump smoothly to the quoted text in the note and highlight it
  const handleJumpToAnchor = (quoteWithPrefix: string) => {
    if (!quoteWithPrefix) return;
    const cleanQuote = quoteWithPrefix.replace(/^quote:\s*/, '').trim();
    if (!cleanQuote) return;

    // 1. In TipTap Editor state: find text position and set selection
    if (editor) {
      const doc = editor.state.doc;
      let foundPos = -1;
      doc.descendants((node, pos) => {
        if (foundPos !== -1) return false;
        if (node.isText && node.text && node.text.includes(cleanQuote)) {
          foundPos = pos + node.text.indexOf(cleanQuote);
          return false;
        }
        return true;
      });

      if (foundPos !== -1) {
        editor.commands.setTextSelection({
          from: foundPos,
          to: foundPos + cleanQuote.length,
        });
        editor.commands.focus();
      }
    }

    // 2. Locate DOM element in editor canvas and scroll + flash highlight
    const editorCanvas = document.querySelector('.tiptap-editor-content') || document.querySelector('.ProseMirror') || document.querySelector('.note-preview-content');
    if (editorCanvas) {
      const candidateElements = editorCanvas.querySelectorAll('p, h1, h2, h3, li, blockquote, mark, span');
      let targetEl: HTMLElement | null = null;

      for (let i = 0; i < candidateElements.length; i++) {
        const el = candidateElements[i] as HTMLElement;
        if (el.textContent && el.textContent.includes(cleanQuote)) {
          targetEl = el;
          break;
        }
      }

      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.add('transition-all', 'duration-500', 'bg-amber-500/30', 'ring-2', 'ring-amber-500/70', 'rounded', 'px-1');
        setTimeout(() => {
          targetEl?.classList.remove('bg-amber-500/30', 'ring-2', 'ring-amber-500/70', 'rounded', 'px-1');
        }, 2200);
      }
    }
  };

  // Add a task linked to this note
  const handleAddTask = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newTaskTitle.trim() || isSaving || isAddingTask) return;

    setIsAddingTask(true);
    try {
      const description = linkedAnchor ? `quote:${linkedAnchor}` : undefined;
      const res = await tasksRepository.create({
        projectId: projectId,
        appId,
        noteId: currentNote ? currentNote.id : undefined,
        title: newTaskTitle.trim(),
        description,
        status: 'todo',
        priority: 'medium',
      });

      if (res.success && res.data) {
        setTasks((prev) => [...prev, res.data]);
        setNewTaskTitle('');
        setLinkedAnchor(null);
      }
    } catch (err) {
      console.error('Failed to add task:', err);
    } finally {
      setIsAddingTask(false);
    }
  };

  const handleToggleTaskStatus = async (task: Task) => {
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)));
    try {
      await tasksRepository.update({ id: task.id, status: nextStatus });
    } catch (err) {
      console.error(err);
      if (currentNote) loadNoteTasks(currentNote.id);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    const taskToDelete = tasks.find((t) => t.id === taskId);
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    if (taskToDelete?.description?.startsWith('quote:') && editor) {
      const cleanQuote = taskToDelete.description.replace(/^quote:\s*/, '').trim();
      const otherTasksWithQuote = tasks.some(
        (t) => t.id !== taskId && t.description?.includes(cleanQuote)
      ) || noteIssues.some((issue) => issue.description?.includes(cleanQuote));
      if (!otherTasksWithQuote) {
        removeHighlightForText(cleanQuote);
      }
    }

    try {
      await tasksRepository.delete(taskId);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddIssue = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!newIssueTitle.trim() || isAddingIssue || isSaving) return;
    setIsAddingIssue(true);
    setSidebarError(null);
    try {
      const response = await issuesRepository.create({ projectId, appId, noteId: currentNote?.id, title: newIssueTitle.trim(), description: linkedAnchor ? `quote:${linkedAnchor}` : undefined, priority: 'high', severity: 'medium', status: 'open' });
      if (!response.success) throw new Error(response.error || 'تعذر إضافة المشكلة');
      setNoteIssues((items) => [response.data, ...items]);
      setNewIssueTitle('');
      setLinkedAnchor(null);
      onSuccess();
    } catch (error: any) { setSidebarError(error.message); }
    finally { setIsAddingIssue(false); }
  };

  const handleToggleIssueStatus = async (issue: Issue) => {
    setSidebarError(null);
    try {
      const response = await issuesRepository.update({ id: issue.id, status: issue.status === 'resolved' || issue.status === 'closed' ? 'open' : 'resolved' });
      if (!response.success) throw new Error(response.error || 'تعذر تحديث المشكلة');
      setNoteIssues((items) => items.map((item) => item.id === issue.id ? response.data : item));
      onSuccess();
    } catch (error: any) { setSidebarError(error.message); }
  };

  const handleDeleteIssue = async (issue: Issue) => {
    setSidebarError(null);
    try {
      const response = await issuesRepository.delete(issue.id);
      if (!response.success) throw new Error(response.error || 'تعذر حذف المشكلة');
      if (issue.description?.startsWith('quote:')) {
        const quote = issue.description.replace(/^quote:\s*/, '');
        if (![...tasks, ...noteIssues.filter((item) => item.id !== issue.id)].some((item) => item.description?.includes(quote))) removeHighlightForText(quote);
      }
      setNoteIssues((items) => items.filter((item) => item.id !== issue.id));
      onSuccess();
    } catch (error: any) { setSidebarError(error.message); }
  };

  // Save Note (Create or Update)
  const handleSaveNote = useCallback(async () => {
    if (!title.trim()) {
      alert('يرجى كتابة عنوان للملاحظة');
      return;
    }
    if (!editor) return;

    if (isSaving || isAddingTask || isAddingIssue) return;
    setIsSaving(true);
    try {
      const common = { appId, title: title.trim(), content: editor.getText(), contentHtml: editor.getHTML(), noteType, isPinned, images };
      const response = currentNote
        ? await notesRepository.update({ id: currentNote.id, ...common })
        : await notesRepository.create({ projectId, ...common });
      if (!response.success || !response.data) throw new Error(response.error || 'تعذر حفظ الملاحظة');
      const savedNote = response.data as Note;
      setCurrentNote(savedNote);
      // Retry any unfinished links on later saves without creating another note.
      for (const task of tasks) {
        if (!task.noteId) {
          const linked = await tasksRepository.update({ id: task.id, noteId: savedNote.id });
          if (!linked.success) throw new Error(linked.error || 'تعذر ربط المهمة بالملاحظة');
        }
      }
      for (const issue of noteIssues) {
        if (!issue.noteId) {
          const linked = await issuesRepository.update({ id: issue.id, noteId: savedNote.id, appId: issue.appId });
          if (!linked.success) throw new Error(linked.error || 'تعذر ربط المشكلة بالملاحظة');
        }
      }
      await Promise.all([loadNoteTasks(savedNote.id), loadNoteIssues(savedNote.id)]);
      setHasUnsavedChanges(false);
      setSaveFeedback(`تم حفظ الملاحظة بنجاح (${modKey}S)`);
      setTimeout(() => setSaveFeedback(null), 2500);
      onSuccess();
      return true;
    } catch (err: any) {
      console.error(err);
      setHasUnsavedChanges(true);
      alert(err.message || 'حدث خطأ أثناء حفظ الملاحظة');
    } finally {
      setIsSaving(false);
    }
  }, [title, editor, currentNote, projectId, appId, noteType, isPinned, images, tasks, noteIssues, onSuccess, isSaving, isAddingTask, isAddingIssue]);

  const handleOpenAiTasks = async () => {
    if (isSaving || isAddingTask || isAddingIssue) return;
    if (!currentNote || hasUnsavedChanges) {
      const saved = await handleSaveNote();
      if (!saved) return;
    }
    setIsAiExtractOpen(true);
  };

  // Keyboard shortcuts in Note Editor: Cmd/Ctrl + S, B, I, U, Z, Shift+Z, Y with full Arabic keyboard layout support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.metaKey || e.ctrlKey;
      if (!isCmdOrCtrl) return;

      const key = e.key ? e.key.toLowerCase() : '';
      const rawKey = e.key || '';
      const code = e.code || '';

      const isS = key === 's' || code === 'KeyS' || rawKey === 'س';
      const isB = key === 'b' || code === 'KeyB' || rawKey === 'لا' || rawKey === 'ل' || rawKey === 'لآ';
      const isI = key === 'i' || code === 'KeyI' || rawKey === 'ه';
      const isU = key === 'u' || code === 'KeyU' || rawKey === 'ع';
      const isZ = key === 'z' || code === 'KeyZ' || rawKey === 'ئ';
      const isY = key === 'y' || code === 'KeyY' || rawKey === 'غ';

      // Save Note: Cmd/Ctrl + S
      if (isS) {
        e.preventDefault();
        e.stopPropagation();
        if (isSaving) return;

        if (title.trim()) {
          if (hasUnsavedChanges || !currentNote) {
            handleSaveNote();
          } else {
            setSaveFeedback(`جميع التعديلات محفوظة بالفعل (${modKey}S)`);
            setTimeout(() => setSaveFeedback(null), 2000);
          }
        }
        return;
      }

      // Formatting shortcuts for Editor
      if (!editor) return;

      // Bold: Cmd/Ctrl + B
      if (isB) {
        e.preventDefault();
        e.stopPropagation();
        editor.chain().focus().toggleBold().run();
        return;
      }

      // Italic: Cmd/Ctrl + I
      if (isI) {
        e.preventDefault();
        e.stopPropagation();
        editor.chain().focus().toggleItalic().run();
        return;
      }

      // Underline: Cmd/Ctrl + U
      if (isU) {
        e.preventDefault();
        e.stopPropagation();
        editor.chain().focus().toggleUnderline().run();
        return;
      }

      // Redo: Cmd/Ctrl + Shift + Z or Cmd/Ctrl + Y
      if ((isZ && e.shiftKey) || isY) {
        e.preventDefault();
        e.stopPropagation();
        editor.chain().focus().redo().run();
        return;
      }

      // Undo: Cmd/Ctrl + Z (without shift)
      if (isZ && !e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        editor.chain().focus().undo().run();
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleSaveNote, isSaving, hasUnsavedChanges, currentNote, title, editor]);

  const completedTasksCount = tasks.filter((t) => t.status === 'done').length;
  const wordCount = editor?.getText().split(/\s+/).filter(Boolean).length || 0;
  const charCount = editor?.getText().length || 0;

  // Toolbar button helper
  const ToolbarBtn: React.FC<{
    onClick: () => void;
    isActive?: boolean;
    title: string;
    children: React.ReactNode;
    className?: string;
  }> = ({ onClick, isActive, title: btnTitle, children, className }) => (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 w-8 shrink-0 flex items-center justify-center rounded-md transition-colors ${
        isActive
          ? 'bg-primary/20 text-primary font-bold shadow-xs'
          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
      } ${className || ''}`}
      title={btnTitle}
      aria-label={btnTitle}
      aria-pressed={isActive}
    >
      {children}
    </button>
  );

  if (!editor) return null;

  const sidebarItems: (Task | Issue)[] = sidebarTab === 'tasks' ? tasks : noteIssues;
  const sidebarCompleted = sidebarTab === 'tasks' ? completedTasksCount : noteIssues.filter((issue) => issue.status === 'resolved' || issue.status === 'closed').length;
  const draftTitle = sidebarTab === 'tasks' ? newTaskTitle : newIssueTitle;
  const addingItem = sidebarTab === 'tasks' ? isAddingTask : isAddingIssue;
  const isSaveDisabled = isSaving || isAddingTask || isAddingIssue || (!hasUnsavedChanges && !!currentNote) || !title.trim();

  return (
    <div dir={dir} className="note-editor h-full min-h-0 min-w-0 flex flex-col bg-background text-foreground animate-in fade-in-0 duration-200 select-none overflow-hidden">
      <div className="shrink-0 border-b border-border bg-card px-4 py-3 md:px-6">
        <PageHeader title={title || (isRTL ? 'ملاحظة جديدة' : 'New note')}
          titleContent={viewMode === 'edit' ? <input id={`${fieldId}-title`} type="text" aria-label={isRTL ? 'عنوان الملاحظة' : 'Note title'} value={title}
            onChange={(event) => { setTitle(event.target.value); setHasUnsavedChanges(true); }}
            placeholder={isRTL ? 'عنوان الملاحظة...' : 'Note title...'}
            className="block w-full min-w-0 rounded-md border border-transparent bg-transparent px-1 py-1 page-title text-start placeholder:text-muted-foreground/50 focus:border-input focus:outline-none focus:ring-2 focus:ring-ring/20" autoFocus /> : undefined}
          breadcrumbs={[
            { label: t.common.appName },
            { label: breadcrumbParentLabel || projects.find((project) => project.id === projectId)?.name || t.sidebar.notes, onClick: onBack },
            { label: title || (isRTL ? 'ملاحظة جديدة' : 'New note') },
          ]}>
          <Button type="button" variant="outline" size="sm" onClick={onBack}>
            <ArrowRight className={`h-4 w-4 ${isRTL ? '' : 'rotate-180'}`} />
            {backLabel}
          </Button>
          <Button type="button" size="sm" disabled={isSaveDisabled} onClick={handleSaveNote} title={isRTL ? 'حفظ (⌘S / Ctrl+S)' : 'Save (⌘S / Ctrl+S)'}>
            {isSaving ? <span className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin" /> : <Save className="h-4 w-4" />}
            {isSaving ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : (isRTL ? 'حفظ الملاحظة' : 'Save note')}
          </Button>
        </PageHeader>
      </div>

      <section className={`note-editor-details grid grid-cols-1 sm:grid-cols-2 ${projectId !== null ? 'lg:grid-cols-[minmax(0,12rem)_minmax(0,12rem)_minmax(0,10rem)_auto]' : 'lg:grid-cols-[minmax(0,12rem)_minmax(0,10rem)_auto]'} gap-2.5 px-4 py-2 md:px-6 border-b border-border bg-muted/10 shrink-0`} aria-label={isRTL ? 'بيانات الملاحظة' : 'Note details'}>
        <div className="min-w-0 space-y-1">
          <label htmlFor={`${fieldId}-project`} className="block text-[11px] font-semibold text-muted-foreground">{isRTL ? 'المشروع' : 'Project'}</label>
          <Select disabled={!!currentNote || tasks.length > 0 || noteIssues.length > 0} value={projectId === null ? 'general' : String(projectId)} onValueChange={(value) => { setProjectId(value === 'general' ? null : Number(value)); setAppId(null); setHasUnsavedChanges(true); }}>
            <SelectTrigger id={`${fieldId}-project`}><SelectValue placeholder={isRTL ? 'اختر المشروع' : 'Choose project'} /></SelectTrigger>
            <SelectContent>
              <SelectItem value="general">{isRTL ? 'عام' : 'General'}</SelectItem>
              {projects.map((project) => <SelectItem key={project.id} value={String(project.id)}>{project.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {projectId !== null && <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold text-muted-foreground">{isRTL ? 'التطبيق' : 'Application'}</p>
          <AppScopeSelect projectId={projectId} value={appId} onChange={(value) => { setAppId(value); setHasUnsavedChanges(true); }} />
        </div>}
        <div className="min-w-0 space-y-1">
          <label htmlFor={`${fieldId}-type`} className="block text-[11px] font-semibold text-muted-foreground">{isRTL ? 'نوع الملاحظة' : 'Note type'}</label>
          <Select value={noteType} onValueChange={(value) => { setNoteType(value as NoteType); setHasUnsavedChanges(true); }}>
            <SelectTrigger id={`${fieldId}-type`}><SelectValue /></SelectTrigger>
            <SelectContent>{(['general', 'idea', 'documentation', 'decision', 'debug', 'meeting', 'deployment'] as NoteType[]).map((type) => <SelectItem key={type} value={type}>{noteTypeLabel(type, isRTL)}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <Button type="button" variant="outline" size="sm" aria-pressed={isPinned} onClick={() => { setIsPinned(!isPinned); setHasUnsavedChanges(true); }} className={`w-fit h-[30px] self-end text-[11px] ${isPinned ? 'border-amber-500/30 bg-amber-500/10 text-amber-500' : ''}`}>
          <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />{isRTL ? (isPinned ? 'الملاحظة مثبتة' : 'تثبيت الملاحظة') : (isPinned ? 'Note pinned' : 'Pin note')}
        </Button>
      </section>

      {/* Main Workspace Body */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* Note content and formatting */}
        <div className="flex-1 min-w-0 min-h-[65vh] lg:min-h-0 flex flex-col overflow-hidden bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 md:px-6 py-2 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground">{isRTL ? 'المحتوى' : 'Content'}</span>
            <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label={isRTL ? 'طريقة عرض الملاحظة' : 'Note view'} className="filter-tabs">
              <button type="button" onClick={() => setViewMode('edit')} aria-pressed={viewMode === 'edit'} className={`filter-tab flex items-center gap-1.5 ${viewMode === 'edit' ? 'filter-tab-active' : ''}`}><PenLine className="h-3.5 w-3.5" />{isRTL ? 'كتابة' : 'Write'}</button>
              <button type="button" onClick={() => setViewMode('preview')} aria-pressed={viewMode === 'preview'} className={`filter-tab flex items-center gap-1.5 ${viewMode === 'preview' ? 'filter-tab-active' : ''}`}><Eye className="h-3.5 w-3.5" />{isRTL ? 'معاينة' : 'Preview'}</button>
            </div>
              <Button type="button" variant="outline" size="sm" className="h-8 text-[11px]" disabled={isSaving || isAddingTask || isAddingIssue} onClick={handleOpenAiTasks}>
                <Sparkles className="h-3.5 w-3.5 text-primary" />{isRTL ? (sidebarTab === 'tasks' ? 'استخلاص المهام' : 'استخلاص المشاكل') : (sidebarTab === 'tasks' ? 'Extract tasks' : 'Extract issues')}
              </Button>
              <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => setIsAiSettingsOpen(true)} title={isRTL ? 'إعدادات الذكاء الاصطناعي' : 'AI settings'} aria-label={isRTL ? 'إعدادات الذكاء الاصطناعي' : 'AI settings'}><Settings2 className="h-3.5 w-3.5" /></Button>
            </div>
          </div>

          {viewMode === 'edit' ? (
            <>
              {/* Rich Text Formatting Toolbar */}
              <div className="px-3 md:px-5 py-1.5 border-y border-border bg-muted/20 shrink-0 select-none overflow-x-auto">
                <div className="flex w-max min-w-full items-center gap-1">
                  <div role="group" aria-label={isRTL ? 'التراجع والإعادة' : 'Undo and redo'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Undo / Redo */}
                    <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} title="تراجع (Undo)">
                      <Undo2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} title="إعادة (Redo)">
                      <Redo2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'تنسيق النص' : 'Text formatting'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Text formatting */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleBold().run()}
                      isActive={editor.isActive('bold')}
                      title="خط عريض (Bold) - **نص**"
                    >
                      <Bold className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleItalic().run()}
                      isActive={editor.isActive('italic')}
                      title="خط مائل (Italic) - *نص*"
                    >
                      <Italic className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleUnderline().run()}
                      isActive={editor.isActive('underline')}
                      title="خط تحتي (Underline)"
                    >
                      <UnderlineIcon className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleStrike().run()}
                      isActive={editor.isActive('strike')}
                      title="خط يتوسطه خط (Strikethrough)"
                    >
                      <Strikethrough className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleHighlight().run()}
                      isActive={editor.isActive('highlight')}
                      title="تظليل مميز (Highlight)"
                    >
                      <Highlighter className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'العناوين' : 'Headings'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Headings */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                      isActive={editor.isActive('heading', { level: 1 })}
                      title="عنوان رئيسي (H1)"
                    >
                      <Heading1 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                      isActive={editor.isActive('heading', { level: 2 })}
                      title="عنوان فرعي (H2)"
                    >
                      <Heading2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                      isActive={editor.isActive('heading', { level: 3 })}
                      title="عنوان فرعي أصغر (H3)"
                    >
                      <Heading3 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'القوائم' : 'Lists'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Lists */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleBulletList().run()}
                      isActive={editor.isActive('bulletList')}
                      title="قائمة نقطية"
                    >
                      <List className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleOrderedList().run()}
                      isActive={editor.isActive('orderedList')}
                      title="قائمة رقمية"
                    >
                      <ListOrdered className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleTaskList().run()}
                      isActive={editor.isActive('taskList')}
                      title="قائمة مهام تفاعلية"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'الكود والاقتباس' : 'Code and quote'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Code & Quote */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleCode().run()}
                      isActive={editor.isActive('code')}
                      title="كود مضمن (`inline`)"
                    >
                      <Code className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                      isActive={editor.isActive('codeBlock')}
                      title="كتلة كود برمجية (Code Block)"
                    >
                      <span className="font-mono text-[11px] font-bold">&lt;/&gt;</span>
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().toggleBlockquote().run()}
                      isActive={editor.isActive('blockquote')}
                      title="اقتباس (Quote)"
                    >
                      <Quote className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().setHorizontalRule().run()}
                      title="فاصل أفقي (Divider)"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'الصور والروابط' : 'Images and links'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Attachments and links */}
                    <ToolbarBtn onClick={handleSelectImage} title={isRTL ? 'إدراج صورة' : 'Insert image'}><ImageIcon className="h-3.5 w-3.5" /></ToolbarBtn>
                    <ToolbarBtn
                      onClick={handleAddLink}
                      isActive={editor.isActive('link')}
                      title="إدراج أو تعديل رابط"
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'الجداول' : 'Tables'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Table */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
                      title="إدراج جدول (3×3)"
                    >
                      <Table2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    {editor.isActive('table') && (
                      <>
                        <ToolbarBtn
                          onClick={() => editor.chain().focus().addRowAfter().run()}
                          title="إضافة صف"
                        >
                          <Rows3 className="h-3.5 w-3.5" />
                        </ToolbarBtn>
                        <ToolbarBtn
                          onClick={() => editor.chain().focus().addColumnAfter().run()}
                          title="إضافة عمود"
                        >
                          <Columns3 className="h-3.5 w-3.5" />
                        </ToolbarBtn>
                        <ToolbarBtn
                          onClick={() => editor.chain().focus().mergeCells().run()}
                          title="دمج الخلايا"
                        >
                          <Merge className="h-3.5 w-3.5" />
                        </ToolbarBtn>
                        <ToolbarBtn
                          onClick={() => editor.chain().focus().splitCell().run()}
                          title="تقسيم الخلية"
                        >
                          <Split className="h-3.5 w-3.5" />
                        </ToolbarBtn>
                        <ToolbarBtn
                          onClick={() => editor.chain().focus().deleteTable().run()}
                          title="حذف الجدول"
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </ToolbarBtn>
                      </>
                    )}
                  </div>
                  <div role="group" aria-label={isRTL ? 'المحاذاة' : 'Alignment'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Text Alignment */}
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().setTextAlign('right').run()}
                      isActive={editor.isActive({ textAlign: 'right' })}
                      title="محاذاة لليمين"
                    >
                      <AlignRight className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().setTextAlign('center').run()}
                      isActive={editor.isActive({ textAlign: 'center' })}
                      title="محاذاة للوسط"
                    >
                      <AlignCenter className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn
                      onClick={() => editor.chain().focus().setTextAlign('left').run()}
                      isActive={editor.isActive({ textAlign: 'left' })}
                      title="محاذاة لليسار"
                    >
                      <AlignLeft className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                </div>

              </div>

              {/* TipTap Editor Scrollable Canvas */}
              <div className="flex-1 min-h-0 overflow-y-auto px-4 md:px-6 py-5 relative select-text">
                {editor && (
                  <BubbleMenu
                    editor={editor}
                    updateDelay={100}
                    shouldShow={(props: any) => {
                      return props.from !== props.to && !props.editor?.state?.selection?.empty && viewMode === 'edit';
                    }}
                  >
                    <div className="flex items-center gap-1.5 bg-card/95 backdrop-blur-md border border-border/80 shadow-xl rounded-lg p-1.5 text-xs animate-in fade-in-0 zoom-in-95 duration-150">
                      <button
                        type="button"
                        onClick={() => handleCreateTaskFromSelection('tasks')}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer active:scale-95 text-[11px]"
                        title="إضافة مهمة مرتبطة بهذا النص المحدد"
                      >
                        <ListTodo className="h-3.5 w-3.5" />
                        <span>+ مهمة لهذا السطر / الكلمة</span>
                      </button>

                      <button type="button" onClick={() => handleCreateTaskFromSelection('issues')} className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-secondary hover:bg-secondary/80 text-foreground text-[11px]" title={isRTL ? 'إضافة مشكلة مرتبطة بالنص المحدد' : 'Add issue linked to selected text'}><AlertTriangle className="h-3.5 w-3.5" />{isRTL ? 'مشكلة لهذا النص' : 'Issue for this text'}</button>

                      {editor.isActive('highlight') && (
                        <button
                          type="button"
                          onClick={() => {
                            editor.chain().focus().unsetHighlight().run();
                            setHasUnsavedChanges(true);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-secondary hover:bg-secondary/80 text-foreground transition-all cursor-pointer text-[11px] border border-border/60"
                          title="إزالة التظليل الأصفر من النص المحدد"
                        >
                          <Highlighter className="h-3 w-3 text-amber-500" />
                          <span>إزالة التظليل الأصفر</span>
                        </button>
                      )}
                    </div>
                  </BubbleMenu>
                )}
                <EditorContent editor={editor} className="w-full min-h-[320px] max-w-4xl mx-auto" />
              </div>
            </>
          ) : (
            /* Preview Mode — Beautiful Rendered Content */
            <div className="flex-1 overflow-y-auto">
              {/* Note content preview */}
              <div className="px-4 md:px-6 py-5 max-w-4xl mx-auto select-text">
                <div
                  className="note-preview-content"
                  dangerouslySetInnerHTML={{
                    __html: (() => {
                      const plainText = editor.getText();
                      // Check if content has Markdown syntax (tables, code blocks, headings, etc.)
                      const hasMarkdownSyntax = /^#{1,6}\s|^```|^\|.*\|.*\||^>\s|^- |^\d+\. |\*\*.*\*\*/m.test(plainText);
                      if (hasMarkdownSyntax) {
                        // Use marked to render Markdown from plain text
                        return marked.parse(plainText) as string;
                      }
                      // Otherwise use TipTap's HTML output
                      return editor.getHTML();
                    })()
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 md:px-6 py-2 border-t border-border bg-muted/20 text-[11px] text-muted-foreground shrink-0">
            <span>{wordCount} {isRTL ? 'كلمة' : 'words'}</span>
            <span>{charCount} {isRTL ? 'حرف' : 'characters'}</span>
            {images.length > 0 && <span>{images.length} {isRTL ? 'صورة' : 'images'}</span>}
            <span role="status" aria-live="polite" className="ms-auto">
              {saveFeedback || (isSaving ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : hasUnsavedChanges || !currentNote ? (isRTL ? 'تغييرات غير محفوظة' : 'Unsaved changes') : (isRTL ? 'محفوظة' : 'Saved'))}
            </span>
          </div>
        </div>

        {/* Linked tasks and note actions */}
        <aside className="w-full lg:w-72 border-t lg:border-t-0 lg:border-s border-border bg-muted/20 flex flex-col shrink-0 select-none lg:overflow-y-auto">
          <Tabs value={sidebarTab} onValueChange={(value) => setSidebarTab(value as 'tasks' | 'issues')} dir={dir} className="flex flex-col">
            <TabsList className="mx-3 mt-3 grid grid-cols-2" aria-label={isRTL ? 'عناصر الملاحظة' : 'Note items'}>
              <TabsTrigger value="tasks" className="gap-1.5"><ListTodo className="h-3.5 w-3.5" />{isRTL ? 'المهام' : 'Tasks'}<span className="text-[10px]">{tasks.length}</span></TabsTrigger>
              <TabsTrigger value="issues" className="gap-1.5"><AlertTriangle className="h-3.5 w-3.5" />{isRTL ? 'المشاكل' : 'Issues'}<span className="text-[10px]">{noteIssues.length}</span></TabsTrigger>
            </TabsList>
            <TabsContent value={sidebarTab} className="mt-0">
              {sidebarError && <p role="alert" className="px-3 pt-3 text-xs text-destructive">{sidebarError}</p>}
              {/* Tasks Header */}
              <div className="p-3 border-b border-border/40 flex items-center justify-between bg-secondary/30">
                <div className="flex items-center gap-2">
                  {sidebarTab === 'tasks' ? <ListTodo className="h-4 w-4 text-primary" /> : <AlertTriangle className="h-4 w-4 text-primary" />}
                  <span className="text-xs font-bold text-foreground">{sidebarTab === 'tasks' ? (isRTL ? 'مهام الملاحظة' : 'Note tasks') : (isRTL ? 'مشاكل الملاحظة' : 'Note issues')}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCleanOrphanedHighlights}
                    className="p-1 rounded text-muted-foreground hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                    title={isRTL ? 'مسح تظليلات العناصر المحذوفة' : 'Clear highlights for deleted items'}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                  </button>
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    {sidebarCompleted}/{sidebarItems.length}
                  </Badge>
                </div>
              </div>

              {/* Add Task Input */}
              <form onSubmit={sidebarTab === 'tasks' ? handleAddTask : handleAddIssue} className="p-3 border-b border-border/40 space-y-2 bg-secondary/10">
                {linkedAnchor && (
                  <div className="flex items-center justify-between gap-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-500 px-2 py-1 rounded text-[11px] font-mono animate-in fade-in-0 duration-150">
                    <div className="flex items-center gap-1.5 truncate">
                      <Pin className="h-3 w-3 shrink-0" />
                      <span className="truncate">مرتبط: "{linkedAnchor}"</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleClearLinkedAnchor}
                      className="hover:text-amber-400 p-0.5 rounded transition-colors cursor-pointer"
                      title="إلغاء الربط بالنص"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}
                <div>
                  <Input
                    ref={newTaskInputRef}
                    value={draftTitle}
                    onChange={(e) => sidebarTab === 'tasks' ? setNewTaskTitle(e.target.value) : setNewIssueTitle(e.target.value)}
                    aria-label={sidebarTab === 'tasks' ? (isRTL ? 'عنوان المهمة' : 'Task title') : (isRTL ? 'عنوان المشكلة' : 'Issue title')}
                    placeholder={sidebarTab === 'tasks' ? (isRTL ? 'مهمة جديدة...' : 'New task...') : (isRTL ? 'مشكلة جديدة...' : 'New issue...')}
                    className="h-9 text-xs bg-card"
                  />
                </div>
                <div className="flex items-center justify-end">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!draftTitle.trim() || addingItem || isSaving}
                    className="h-8 px-2.5 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded gap-1"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{sidebarTab === 'tasks' ? (isRTL ? 'إضافة مهمة' : 'Add task') : (isRTL ? 'إضافة مشكلة' : 'Add issue')}</span>
                  </Button>
                </div>
              </form>

              {/* Tasks List */}
              <div className="p-2 space-y-1 divide-y divide-border/30">
                {sidebarItems.length === 0 ? (
                  <div className="py-12 text-center text-muted-foreground text-[11px] space-y-1.5">
                    {sidebarTab === 'tasks' ? <CheckSquare className="h-8 w-8 mx-auto opacity-25 text-primary" /> : <AlertTriangle className="h-8 w-8 mx-auto opacity-25 text-primary" />}
                    <p className="font-semibold">{sidebarTab === 'tasks' ? (isRTL ? 'لا توجد مهام لهذه الملاحظة' : 'No tasks for this note') : (isRTL ? 'لا توجد مشاكل لهذه الملاحظة' : 'No issues for this note')}</p>
                    <p className="text-[10px] text-muted-foreground/70">
                      {isRTL ? 'أضف عنصرًا، أو حدّد نصًا، أو استخدم الاستخلاص.' : 'Add an item, select text, or use extraction.'}
                    </p>
                  </div>
                ) : (
                  sidebarItems.map((task) => {
                    const isDone = task.status === 'done' || task.status === 'resolved' || task.status === 'closed';
                    const quoteMatch =
                      task.description && task.description.startsWith('quote:')
                        ? task.description.replace(/^quote:\s*/, '')
                        : null;
                    return (
                      <div
                        key={task.id}
                        className={`pt-1.5 first:pt-0 flex items-start justify-between gap-2 text-xs group transition-colors p-2 rounded-md ${
                          isDone ? 'opacity-50' : 'hover:bg-secondary/60'
                        }`}
                      >
                        <div className="flex items-start gap-2 min-w-0 flex-1">
                          <button
                            type="button"
                            aria-label={isRTL ? (isDone ? 'إعادة فتح العنصر' : 'إكمال العنصر') : (isDone ? 'Reopen item' : 'Complete item')}
                            aria-pressed={isDone}
                            onClick={() => sidebarTab === 'tasks' ? handleToggleTaskStatus(task as Task) : handleToggleIssueStatus(task as Issue)}
                            className={`h-4 w-4 mt-0.5 shrink-0 rounded border flex items-center justify-center transition-colors ${
                              isDone ? 'bg-primary border-primary text-white' : 'border-border hover:border-primary'
                            }`}
                          >
                            {isDone && <Check className="h-3 w-3" />}
                          </button>
                          <div className="min-w-0 flex-1">
                            <p
                              className={`font-semibold text-[11px] leading-tight break-words ${
                                isDone ? 'line-through text-muted-foreground' : 'text-foreground'
                              }`}
                            >
                              {task.title}
                            </p>
                            {quoteMatch && (
                              <button
                                type="button"
                                onClick={() => handleJumpToAnchor(quoteMatch)}
                                className="mt-1 flex items-center gap-1 text-[10px] text-amber-500 hover:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/20 transition-all font-mono max-w-full truncate text-right cursor-pointer group-hover:border-amber-500/40"
                                title="انقر للقفز إلى موضع هذا النص في الملاحظة"
                              >
                                <CornerDownLeft className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">"{quoteMatch}"</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={isRTL ? 'حذف العنصر' : 'Delete item'}
                          onClick={() => sidebarTab === 'tasks' ? handleDeleteTask(task.id) : handleDeleteIssue(task as Issue)}
                          className="h-5 w-5 text-muted-foreground hover:text-destructive opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    );
                  })
                )}
              </div>
            </TabsContent>
          </Tabs>

          {/* Attached Images Gallery Bar */}
          {images.length > 0 && (
            <div className="p-3 border-t border-border/40 bg-secondary/20 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground">
                <span>الصور في هذه الملاحظة ({images.length})</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {images.map((imgUrl, index) => (
                  <div key={index} className="relative group shrink-0">
                    <img
                      src={imgUrl}
                      alt="مرفق"
                      onClick={() => setActiveLightboxImg({ url: imgUrl, title: `صورة #${index + 1}` })}
                      className="h-12 w-12 object-cover rounded-lg border border-border/60 shadow-2xs cursor-pointer hover:opacity-80 transition-opacity"
                      title="انقر للتكبير شاشة كاملة"
                    />
                    <button
                      type="button"
                      onClick={() => setImages(images.filter((_, i) => i !== index))}
                      className="absolute -top-1 -right-1 h-4 w-4 bg-rose-600 text-white rounded-full flex items-center justify-center opacity-70 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shadow-xs"
                      title="حذف من المعرض"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Full-Screen Lightbox for Images */}
      <ImageLightbox
        isOpen={!!activeLightboxImg}
        onClose={() => setActiveLightboxImg(null)}
        imageUrl={activeLightboxImg?.url || null}
        imageTitle={activeLightboxImg?.title}
      />

      {/* AI: Extract Tasks Modal */}
      {currentNote && (
        <AiExtractItemsModal
          isOpen={isAiExtractOpen}
          onClose={() => setIsAiExtractOpen(false)}
          noteContent={editor ? editor.getHTML() : ''}
          noteId={currentNote.id}
          projectId={currentNote.projectId}
          appId={appId}
          kind={sidebarTab}
          noteTitle={currentNote.title}
          onItemsSaved={() => {
            if (sidebarTab === 'tasks') loadNoteTasks(currentNote.id); else loadNoteIssues(currentNote.id);
            onSuccess();
          }}
          onOpenSettings={() => setIsAiSettingsOpen(true)}
        />
      )}

      {/* AI: Settings Modal */}
      <AiSettingsModal
        isOpen={isAiSettingsOpen}
        onSaved={() => setIsAiExtractOpen(true)}
        onClose={() => setIsAiSettingsOpen(false)}
      />
    </div>
  );
};
