"use client";

import { systemGateway } from '@/core/system.gateway';
import { issuesRepository } from '@/features/issues/data/issues.repository';
import { notesRepository } from '@/features/notes/data/notes.repository';
import { tasksRepository } from '@/features/tasks/data/tasks.repository';
import { projectsRepository } from '@/features/projects/data/projects.repository';
import { Issue } from '@/shared/features/issues/issue.types';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { noteTypeLabel } from '@/lib/entity-labels';
import { PageHeader } from '@/components/common/PageLayout';
import { AppScopeSelect } from '@/components/common/AppScopeSelect';
import { useLanguage } from '@/lib/i18n/LanguageContext';
import { modKey } from '@/lib/utils';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import {
  ArrowRight,
  Pin,
  Image as ImageIcon,
  Plus,
  Trash2,
  Check,
  ListTodo,
  Copy,
  PilcrowLeft,
  PilcrowRight,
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
  CornerDownLeft,
  X,
  Eraser,
  Settings2,
  Sparkles,
  AlertTriangle,
  SlidersHorizontal,
} from 'lucide-react';
import { Note, NoteType } from '@/shared/features/notes/note.types';
import { Task } from '@/shared/features/tasks/task.types';
import { Project } from '@/shared/features/projects/project.types';
import { ImageLightbox } from '@/components/common/ImageLightbox';
import { AiExtractItemsModal } from '@/features/notes/components/AiExtractItemsModal';
import { AiSettingsModal } from '@/features/settings/components/AiSettingsModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { NoteDirection } from './note-direction';
import { NoteTableToolbar } from './components/NoteTableToolbar';
import { marked } from 'marked';

// TipTap imports
import { useEditor, useEditorState, EditorContent } from '@tiptap/react';
import { BubbleMenu, type BubbleMenuProps } from '@tiptap/react/menus';
import { AllSelection, TextSelection } from '@tiptap/pm/state';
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
import { Table, TableView } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import { common, createLowlight } from 'lowlight';

const lowlight = createLowlight(common);

// The resize plugin constructs its view without passing configured HTMLAttributes.
class NoteTableView extends TableView {
  constructor(...args: ConstructorParameters<typeof TableView>) {
    super(...args);
    this.table.classList.add('tiptap-table');
    this.table.dir = 'ltr';
  }
}

// Keep plugin options stable: changing them dispatches a transaction in Tiptap v3.
const shouldShowSelectionMenu: BubbleMenuProps['shouldShow'] = ({ editor, state }) =>
  editor.isFocused && state.selection instanceof TextSelection && !state.selection.empty;

// Custom callback to trigger lightbox from within nodeview
let globalOpenLightbox: ((url: string, title?: string) => void) | null = null;

// Custom resizable image extension with interactive toolbar & smooth handles
const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: '100%',
        parseHTML: (element) => {
          const width = element.getAttribute('width') || element.style.width || '100%';
          return /^\d+(\.\d+)?$/.test(width) ? `${width}px` : width;
        },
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
          node = updatedNode;
          img.src = node.attrs.src;
          img.alt = node.attrs.alt || '';
          img.title = node.attrs.title || '';
          if (updatedNode.attrs.width) frame.style.width = updatedNode.attrs.width;
          if (updatedNode.attrs.alignment) container.setAttribute('data-align', updatedNode.attrs.alignment);
          return true;
        },
      };
    };
  },
});

// Toolbar button helper
const ToolbarBtn: React.FC<{
  onClick: () => void;
  isActive?: boolean;
  title: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}> = ({ onClick, isActive, title: btnTitle, children, className, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseDown={(event) => event.preventDefault()}
    disabled={disabled}
    className={`disabled:opacity-35 disabled:cursor-not-allowed h-8 w-8 shrink-0 flex items-center justify-center rounded-md transition-colors ${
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
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [tableOpen, setTableOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHeader, setTableHeader] = useState(true);
  const [copyFeedback, setCopyFeedback] = useState('');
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
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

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
        link: false,
        underline: false,
        heading: { levels: [1, 2, 3] },
      }),
      NoteDirection,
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
        View: NoteTableView,
        renderWrapper: true,
        cellMinWidth: 80,
        HTMLAttributes: { class: 'tiptap-table', dir: 'ltr' },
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
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': isRTL ? 'محتوى الملاحظة' : 'Note content',
      },
      handlePaste: (view, event) => {
        // Rich HTML (including copied tables/images) belongs to the normal paste parser.
        if (event.clipboardData?.getData('text/html')) return false;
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

  // Tiptap v3 does not re-render React on selection/transactions by default.
  useEditorState({ editor, selector: ({ transactionNumber }) => transactionNumber });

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
      isInitialLoadRef.current = false;
    }
  }, [noteToEdit, defaultProjectId, defaultAppId, editor]);

  // Convert legacy plain text + image tags to HTML for TipTap
  const convertPlainTextToHtml = (text: string, imgs: string[]): string => {
    const escapeHtml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    let html = escapeHtml(text);
    html = html.replace(/\[image:(\d+)(?::([^\]]+))?\]/g, (_match, indexStr) => {
      const idx = parseInt(indexStr, 10) - 1;
      const imgUrl = imgs[idx] || '';
      if (imgUrl) {
        return `<img src="${escapeHtml(imgUrl)}" alt="صورة مرفقة" />`;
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
        const dataUrl = res.dataUrl;
        setImages((prev) => [...prev, dataUrl]);
        editor?.chain().focus().setImage({ src: dataUrl, alt: res.fileName || 'صورة مرفقة' }).run();
      }
    } catch (err) {
      console.error('Failed to select image:', err);
    }
  };

  // Electron does not support window.prompt; retain the selection while editing links.
  const handleAddLink = () => {
    if (!editor) return;
    setLinkUrl(editor.getAttributes('link').href || '');
    setLinkError('');
    setLinkOpen(true);
  };

  const handleApplyLink = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editor) return;
    const value = linkUrl.trim();
    if (!value) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setLinkOpen(false);
      return;
    }
    const href = /^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`;
    try {
      const parsed = new URL(href);
      if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) throw new Error();
      const chain = editor.chain().focus().extendMarkRange('link');
      if (editor.state.selection.empty && !editor.isActive('link')) {
        chain.insertContent({ type: 'text', text: value, marks: [{ type: 'link', attrs: { href } }] }).run();
      } else {
        chain.setLink({ href }).run();
      }
      setLinkOpen(false);
    } catch {
      setLinkError(isRTL ? 'أدخل رابط موقع أو بريد صالحًا.' : 'Enter a valid web or email link.');
    }
  };

  const handleCopyNote = async () => {
    if (!editor) return;
    try {
      const html = editor.getHTML();
      const text = editor.getText({ blockSeparator: '\n' });
      const result = await systemGateway.writeClipboard({ text, html });
      if (!result.success) throw new Error(result.error);
      setCopyFeedback(isRTL ? 'تم النسخ' : 'Copied');
    } catch {
      setCopyFeedback(isRTL ? 'تعذر النسخ؛ حدّد النص واستخدم قائمة النسخ.' : 'Copy failed; select text and use the copy menu.');
    }
    setTimeout(() => setCopyFeedback(''), 2500);
  };

  const setWritingDirection = (direction: 'rtl' | 'ltr') => {
    editor?.chain().focus()
      .updateAttributes('paragraph', { dir: direction })
      .updateAttributes('heading', { dir: direction })
      .setTextAlign(direction === 'rtl' ? 'right' : 'left').run();
  };

  const formatSelectedMarkdown = () => {
    if (!editor || editor.state.selection.empty) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, '\n');
    const html = marked.parse(text, { async: false, breaks: true, gfm: true });
    // Parse through the editor schema and keep this explicit conversion undoable.
    editor.chain().focus().insertContentAt({ from, to }, html).run();
  };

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
    setMobileSheetOpen(true);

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
        const createdTask = res.data;
        setTasks((prev) => [...prev, createdTask]);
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
      if (!response.success || !response.data) throw new Error(response.error || 'تعذر إضافة المشكلة');
      const createdIssue = response.data;
      setNoteIssues((items) => [createdIssue, ...items]);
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
      if (!response.success || !response.data) throw new Error(response.error || 'تعذر تحديث المشكلة');
      const updatedIssue = response.data;
      setNoteIssues((items) => items.map((item) => item.id === issue.id ? updatedIssue : item));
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

  const latestDraftRef = useRef({ appId, title, noteType, isPinned, images });
  latestDraftRef.current = { appId, title, noteType, isPinned, images };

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
      const savedDraft = JSON.stringify(latestDraftRef.current);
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
      const changedDuringSave = editor.getHTML() !== common.contentHtml || JSON.stringify(latestDraftRef.current) !== savedDraft;
      setHasUnsavedChanges(changedDuringSave);
      setSaveFeedback(changedDuringSave
        ? (isRTL ? 'تم الحفظ؛ توجد تعديلات أحدث غير محفوظة' : 'Saved; newer changes are not saved yet')
        : (isRTL ? `تم حفظ الملاحظة بنجاح (${modKey}S)` : `Note saved (${modKey}S)`));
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
  }, [title, editor, currentNote, projectId, appId, noteType, isPinned, images, tasks, noteIssues, onSuccess, isSaving, isAddingTask, isAddingIssue, isRTL]);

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
      if (!editor || viewMode !== 'edit' || !editor.view.dom.contains(e.target as Node)) return;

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
  }, [handleSaveNote, isSaving, hasUnsavedChanges, currentNote, title, editor, viewMode]);

  const completedTasksCount = tasks.filter((t) => t.status === 'done').length;
  const wordCount = editor?.getText().split(/\s+/).filter(Boolean).length || 0;
  const charCount = editor?.getText().length || 0;

  if (!editor) return null;

  const sidebarItems: (Task | Issue)[] = sidebarTab === 'tasks' ? tasks : noteIssues;
  const sidebarCompleted = sidebarTab === 'tasks' ? completedTasksCount : noteIssues.filter((issue) => issue.status === 'resolved' || issue.status === 'closed').length;
  const draftTitle = sidebarTab === 'tasks' ? newTaskTitle : newIssueTitle;
  const addingItem = sidebarTab === 'tasks' ? isAddingTask : isAddingIssue;
  const isSaveDisabled = isSaving || isAddingTask || isAddingIssue || (!hasUnsavedChanges && !!currentNote) || !title.trim();

  const sidebarPanelContent = (
    <>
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
              <div className="py-10 text-center text-muted-foreground text-[11px] space-y-1.5">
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
                            onClick={() => {
                              setMobileSheetOpen(false);
                              handleJumpToAnchor(quoteMatch);
                            }}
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
                      className="h-6 w-6 text-muted-foreground hover:text-destructive opacity-100 lg:opacity-70 lg:group-hover:opacity-100 transition-opacity shrink-0"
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
                  onClick={() => { setImages(images.filter((_, i) => i !== index)); setHasUnsavedChanges(true); }}
                  className="absolute -top-1 -right-1 h-4 w-4 bg-rose-600 text-white rounded-full flex items-center justify-center opacity-100 lg:opacity-70 lg:group-hover:opacity-100 transition-opacity shadow-xs"
                  title="حذف من المعرض"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <div dir={dir} className="note-editor h-full min-h-0 min-w-0 flex flex-col bg-background text-foreground animate-in fade-in-0 duration-200 select-none overflow-hidden relative">
      {/* Mobile Ultra-Compact Top Bar */}
      <div className="lg:hidden shrink-0 border-b border-border bg-card px-2.5 py-2 flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onBack}
          title={backLabel}
          className="h-8 w-8 shrink-0 rounded-lg"
        >
          <ArrowRight className={`h-4 w-4 ${isRTL ? '' : 'rotate-180'}`} />
        </Button>

        {viewMode === 'edit' ? (
          <input
            type="text"
            aria-label={isRTL ? 'عنوان الملاحظة' : 'Note title'}
            value={title}
            onChange={(event) => { setTitle(event.target.value); setHasUnsavedChanges(true); }}
            placeholder={isRTL ? 'عنوان الملاحظة...' : 'Note title...'}
            className="flex-1 min-w-0 text-sm font-bold bg-transparent px-1.5 py-1 text-start placeholder:text-muted-foreground/50 focus:outline-none truncate"
          />
        ) : (
          <span className="flex-1 min-w-0 text-sm font-bold truncate px-1">
            {title || (isRTL ? 'ملاحظة جديدة' : 'New note')}
          </span>
        )}

        <div className="flex items-center rounded-lg bg-muted p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode('edit')}
            title={isRTL ? 'كتابة' : 'Write'}
            className={`h-7 px-2 rounded-md text-[11px] font-semibold flex items-center gap-1 ${viewMode === 'edit' ? 'bg-background text-primary shadow-2xs' : 'text-muted-foreground'}`}
          >
            <PenLine className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('preview')}
            title={isRTL ? 'معاينة' : 'Preview'}
            className={`h-7 px-2 rounded-md text-[11px] font-semibold flex items-center gap-1 ${viewMode === 'preview' ? 'bg-background text-primary shadow-2xs' : 'text-muted-foreground'}`}
          >
            <Eye className="h-3 w-3" />
          </button>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileDetailsOpen(true)}
          title={isRTL ? 'تفاصيل وأدوات الملاحظة' : 'Note details & tools'}
          className="h-8 w-8 shrink-0 rounded-lg text-muted-foreground"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          size="sm"
          disabled={isSaveDisabled}
          onClick={handleSaveNote}
          className="h-8 px-2.5 text-xs gap-1 shrink-0"
        >
          {isSaving ? <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          <span>{isRTL ? 'حفظ' : 'Save'}</span>
        </Button>
      </div>

      {/* Desktop Header */}
      <div className="hidden lg:block shrink-0 border-b border-border bg-card px-6 py-3">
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

      {/* Desktop Details Strip */}
      <section className={`note-editor-details hidden lg:grid grid-cols-1 sm:grid-cols-2 ${projectId !== null ? 'lg:grid-cols-[minmax(0,12rem)_minmax(0,12rem)_minmax(0,10rem)_auto]' : 'lg:grid-cols-[minmax(0,12rem)_minmax(0,10rem)_auto]'} gap-2.5 px-6 py-2 border-b border-border bg-muted/10 shrink-0`} aria-label={isRTL ? 'بيانات الملاحظة' : 'Note details'}>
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
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Note content and formatting */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-card">
          <div className="hidden lg:flex flex-wrap items-center justify-between gap-2 px-6 py-2 shrink-0">
            <span className="text-xs font-semibold text-muted-foreground">{isRTL ? 'المحتوى' : 'Content'}</span>
            <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" size="sm" className="h-8 text-[11px]" onClick={handleCopyNote}><Copy className="h-3.5 w-3.5" />{isRTL ? 'نسخ الملاحظة' : 'Copy note'}</Button>
            <span role="status" className="text-xs text-muted-foreground">{copyFeedback}</span>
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
              {/* Rich Text Formatting Toolbar: single horizontal scroll row on mobile, wrapping on desktop */}
              <div className="px-2 lg:px-5 py-1.5 border-y border-border bg-muted/20 shrink-0 select-none overflow-x-auto">
                <div className="flex w-max lg:w-full flex-nowrap lg:flex-wrap items-center gap-1">
                  <div role="group" aria-label={isRTL ? 'التراجع والإعادة' : 'Undo and redo'} className="flex items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Undo / Redo */}
                    <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="تراجع (Undo)">
                      <Undo2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                    <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="إعادة (Redo)">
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
                    <ToolbarBtn onClick={formatSelectedMarkdown} disabled={editor.state.selection.empty || !(editor.state.selection instanceof TextSelection || editor.state.selection instanceof AllSelection)} title={isRTL ? 'تنسيق النص المحدد كـ Markdown' : 'Format selection as Markdown'}><span className="font-mono text-[10px] font-bold">MD</span></ToolbarBtn>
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
                  <div role="group" aria-label={isRTL ? 'الجداول' : 'Tables'} className="flex flex-wrap items-center gap-0.5 border-e border-border pe-1.5 last:border-e-0 last:pe-0">
                    {/* Table */}
                    <ToolbarBtn
                      onClick={() => setTableOpen(true)}
                      disabled={editor.isActive('table')}
                      title={isRTL ? 'إدراج جدول' : 'Insert table'}
                    >
                      <Table2 className="h-3.5 w-3.5" />
                    </ToolbarBtn>
                  </div>
                  <div role="group" aria-label={isRTL ? 'اتجاه الكتابة' : 'Writing direction'} className="flex items-center gap-0.5 border-e border-border pe-1.5">
                    <ToolbarBtn className="!w-auto px-2 gap-1" onClick={() => setWritingDirection('rtl')} isActive={editor.isActive({ dir: 'rtl' })} title={isRTL ? 'الكتابة من اليمين إلى اليسار' : 'Write right to left'}><PilcrowRight className="h-3.5 w-3.5" /><span className="text-[10px]">RTL</span></ToolbarBtn>
                    <ToolbarBtn className="!w-auto px-2 gap-1" onClick={() => setWritingDirection('ltr')} isActive={editor.isActive({ dir: 'ltr' })} title={isRTL ? 'الكتابة من اليسار إلى اليمين' : 'Write left to right'}><PilcrowLeft className="h-3.5 w-3.5" /><span className="text-[10px]">LTR</span></ToolbarBtn>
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

                {editor.isActive('table') && <NoteTableToolbar editor={editor} isRTL={isRTL} />}

              </div>

              {/* TipTap Editor Scrollable Canvas */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 sm:px-6 py-4 relative select-text">
                {editor && (
                  <BubbleMenu
                    editor={editor}
                    updateDelay={100}
                    shouldShow={shouldShowSelectionMenu}
                  >
                    <div onMouseDown={(event) => event.preventDefault()} className="flex items-center gap-1.5 bg-card/95 backdrop-blur-md border border-border/80 shadow-xl rounded-lg p-1.5 text-xs animate-in fade-in-0 zoom-in-95 duration-150">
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
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {/* Note content preview */}
              <div className="px-3.5 sm:px-6 py-4 max-w-4xl mx-auto select-text">
                <div
                  className="note-preview-content"
                  dir={dir}
                  onClick={(event) => {
                    const target = event.target as HTMLElement;
                    const link = target.closest('a');
                    if (link) {
                      event.preventDefault();
                      const href = link.getAttribute('href') || '';
                      if (/^(https?:\/\/|mailto:)/i.test(href)) void systemGateway.openExternal(href);
                    }
                    if (target instanceof HTMLInputElement) event.preventDefault();
                    if (target instanceof HTMLImageElement) setActiveLightboxImg({ url: target.src, title: target.alt });
                  }}
                  dangerouslySetInnerHTML={{ __html: editor.getHTML() }}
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

        {/* Desktop Linked Tasks & Issues Sidebar */}
        <aside className="hidden lg:flex w-72 border-s border-border bg-muted/20 flex-col shrink-0 select-none overflow-y-auto">
          {sidebarPanelContent}
        </aside>
      </div>

      {/* Mobile Floating Action Button (Left Side) for Tasks & Issues Sheet */}
      <button
        type="button"
        onClick={() => setMobileSheetOpen(true)}
        className="lg:hidden fixed bottom-20 left-3.5 z-40 h-10 px-3.5 rounded-full bg-primary text-primary-foreground shadow-xl border border-primary/40 flex items-center gap-2 text-xs font-bold active:scale-95 transition-transform"
        aria-label={isRTL ? 'فتح المهام والمشاكل المرتبطة' : 'Open linked tasks & issues'}
      >
        <ListTodo className="h-4 w-4" />
        <span>{isRTL ? 'المهام' : 'Tasks'}</span>
        {(tasks.length + noteIssues.length) > 0 && (
          <span className="rounded-full bg-background/20 px-1.5 py-0.5 text-[10px] font-mono tabular-nums">
            {tasks.length + noteIssues.length}
          </span>
        )}
      </button>

      {/* Mobile Slide-Over Curtain Sheet (from Left) for Tasks & Issues */}
      {mobileSheetOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] animate-in fade-in-0 duration-150"
          onClick={() => setMobileSheetOpen(false)}
        >
          <aside
            dir={dir}
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-y-0 left-0 w-[86vw] max-w-sm bg-card border-r border-border shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-left duration-200 pb-[env(safe-area-inset-bottom)]"
          >
            <div className="px-3.5 py-3 border-b border-border flex items-center justify-between bg-muted/30 shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold">
                <ListTodo className="h-4 w-4 text-primary" />
                <span>{isRTL ? 'المهام والمشاكل والمرفقات' : 'Tasks, Issues & Images'}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="h-7 w-7 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground"
                aria-label={isRTL ? 'إغلاق' : 'Close'}
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">
              {sidebarPanelContent}
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Note Details & Tools Bottom Sheet */}
      {mobileDetailsOpen && (
        <div
          dir={dir}
          className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={() => setMobileDetailsOpen(false)}
        >
          <div
            className="bg-card border-t border-border rounded-t-2xl p-4 space-y-4 shadow-2xl pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
              <span className="text-sm font-bold flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-primary" />
                <span>{isRTL ? 'بيانات وأدوات الملاحظة' : 'Note Details & Tools'}</span>
              </span>
              <button
                type="button"
                onClick={() => setMobileDetailsOpen(false)}
                className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-muted-foreground">{isRTL ? 'المشروع' : 'Project'}</label>
                <Select disabled={!!currentNote || tasks.length > 0 || noteIssues.length > 0} value={projectId === null ? 'general' : String(projectId)} onValueChange={(value) => { setProjectId(value === 'general' ? null : Number(value)); setAppId(null); setHasUnsavedChanges(true); }}>
                  <SelectTrigger><SelectValue placeholder={isRTL ? 'اختر المشروع' : 'Choose project'} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">{isRTL ? 'عام' : 'General'}</SelectItem>
                    {projects.map((project) => <SelectItem key={project.id} value={String(project.id)}>{project.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {projectId !== null && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-muted-foreground">{isRTL ? 'التطبيق' : 'Application'}</p>
                  <AppScopeSelect projectId={projectId} value={appId} onChange={(value) => { setAppId(value); setHasUnsavedChanges(true); }} />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-muted-foreground">{isRTL ? 'نوع الملاحظة' : 'Note type'}</label>
                <Select value={noteType} onValueChange={(value) => { setNoteType(value as NoteType); setHasUnsavedChanges(true); }}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{(['general', 'idea', 'documentation', 'decision', 'debug', 'meeting', 'deployment'] as NoteType[]).map((type) => <SelectItem key={type} value={type}>{noteTypeLabel(type, isRTL)}</SelectItem>)}</SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-pressed={isPinned}
                  onClick={() => { setIsPinned(!isPinned); setHasUnsavedChanges(true); }}
                  className={`h-9 text-xs ${isPinned ? 'border-amber-500/30 bg-amber-500/10 text-amber-500' : ''}`}
                >
                  <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`} />
                  {isRTL ? (isPinned ? 'مثبتة' : 'تثبيت') : (isPinned ? 'Pinned' : 'Pin')}
                </Button>

                <Button type="button" variant="outline" size="sm" className="h-9 text-xs" onClick={handleCopyNote}>
                  <Copy className="h-3.5 w-3.5" />
                  {copyFeedback || (isRTL ? 'نسخ النص' : 'Copy note')}
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="flex-1 h-9 text-xs"
                  disabled={isSaving || isAddingTask || isAddingIssue}
                  onClick={() => {
                    setMobileDetailsOpen(false);
                    handleOpenAiTasks();
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                  {isRTL ? (sidebarTab === 'tasks' ? 'استخلاص المهام بالـ AI' : 'استخلاص المشاكل بالـ AI') : 'AI Extract'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-9 w-9 shrink-0"
                  onClick={() => {
                    setMobileDetailsOpen(false);
                    setIsAiSettingsOpen(true);
                  }}
                  title={isRTL ? 'إعدادات الذكاء الاصطناعي' : 'AI settings'}
                >
                  <Settings2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
        <DialogContent dir={dir} onCloseAutoFocus={(event) => { event.preventDefault(); editor.commands.focus(); }}>
          <DialogHeader>
            <DialogTitle>{isRTL ? 'إدراج أو تعديل رابط' : 'Insert or edit link'}</DialogTitle>
            <DialogDescription>{isRTL ? 'اترك الحقل فارغًا لإزالة الرابط من النص المحدد.' : 'Leave the field empty to remove the selected link.'}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleApplyLink} className="space-y-4">
            <label className="block space-y-2 text-sm">
              <span>{isRTL ? 'الرابط' : 'Link URL'}</span>
              <Input dir="ltr" value={linkUrl} onChange={(event) => { setLinkUrl(event.target.value); setLinkError(''); }} placeholder="https://example.com" />
            </label>
            {linkError && <p role="alert" className="text-sm text-destructive">{linkError}</p>}
            <DialogFooter><Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>{isRTL ? 'إلغاء' : 'Cancel'}</Button><Button type="submit">{isRTL ? 'تطبيق الرابط' : 'Apply link'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={tableOpen} onOpenChange={setTableOpen}>
        <DialogContent dir={dir} onCloseAutoFocus={(event) => { event.preventDefault(); editor.commands.focus(); }}>
          <DialogHeader>
            <DialogTitle>{isRTL ? 'إدراج جدول' : 'Insert table'}</DialogTitle>
            <DialogDescription>{isRTL ? 'اختر الحجم. استخدم Tab للتنقل بين الخلايا، واسحب لتحديد خلايا ودمجها.' : 'Choose a size. Use Tab to move between cells and drag to select cells to merge.'}</DialogDescription>
          </DialogHeader>
          <form className="space-y-4" onSubmit={(event) => {
            event.preventDefault();
            if (!Number.isInteger(tableRows) || !Number.isInteger(tableCols) || tableRows < 1 || tableRows > 20 || tableCols < 1 || tableCols > 10) return;
            editor.chain().focus().insertTable({ rows: tableRows, cols: tableCols, withHeaderRow: tableHeader }).run();
            setTableOpen(false);
          }}>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-2 text-sm"><span>{isRTL ? 'الصفوف' : 'Rows'}</span><Input type="number" min={1} max={20} required value={tableRows || ''} onChange={(event) => setTableRows(Number(event.target.value))} /></label>
              <label className="space-y-2 text-sm"><span>{isRTL ? 'الأعمدة' : 'Columns'}</span><Input type="number" min={1} max={10} required value={tableCols || ''} onChange={(event) => setTableCols(Number(event.target.value))} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={tableHeader} onChange={(event) => setTableHeader(event.target.checked)} />{isRTL ? 'صف للعناوين' : 'Header row'}</label>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setTableOpen(false)}>{isRTL ? 'إلغاء' : 'Cancel'}</Button><Button type="submit">{isRTL ? 'إضافة الجدول' : 'Add table'}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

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
