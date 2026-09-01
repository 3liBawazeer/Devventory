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
} from 'lucide-react';
import { Note, NoteType } from '@shared/types/note.types';
import { Task } from '@shared/types/task.types';
import { Project } from '@shared/types/project.types';
import { ImageLightbox } from '../../components/common/ImageLightbox';
import { AiExtractTasksModal } from '../../components/modals/AiExtractTasksModal';
import { AiSettingsModal } from '../../components/modals/AiSettingsModal';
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
  defaultProjectId?: number;
  onBack: () => void;
  onSuccess: () => void;
  backLabel?: string;
}

export const NoteEditorView: React.FC<NoteEditorViewProps> = ({
  noteToEdit,
  defaultProjectId,
  onBack,
  onSuccess,
  backLabel = 'العودة للملاحظات',
}) => {
  const [currentNote, setCurrentNote] = useState<Note | null>(noteToEdit || null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectId, setProjectId] = useState<number>(defaultProjectId || (noteToEdit ? noteToEdit.projectId : 1));
  const [title, setTitle] = useState(noteToEdit?.title || '');
  const [noteType, setNoteType] = useState<NoteType>(noteToEdit?.noteType || 'general');
  const [isPinned, setIsPinned] = useState(noteToEdit?.isPinned || false);
  const [images, setImages] = useState<string[]>(noteToEdit?.images || []);
  const [isSaving, setIsSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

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
        placeholder: 'اكتب تفاصيل الملاحظة هنا... يدعم التنسيق الكامل والصور والقوائم والجداول والأكواد.',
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
        dir: 'rtl',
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
    window.api.projects.getAll().then((res: any) => {
      if (res.success && res.data && res.data.length > 0) {
        setProjects(res.data);
        if (!noteToEdit && !defaultProjectId) {
          setProjectId(res.data[0].id);
        }
      }
    });
  }, [defaultProjectId, noteToEdit]);

  // Load existing note data or reset
  useEffect(() => {
    if (editor) {
      isInitialLoadRef.current = true;
      if (noteToEdit) {
        setProjectId(noteToEdit.projectId);
        setTitle(noteToEdit.title || '');
        setNoteType(noteToEdit.noteType || 'general');
        setIsPinned(noteToEdit.isPinned || false);
        setImages(noteToEdit.images || []);
        loadNoteTasks(noteToEdit.id);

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
        editor.commands.setContent('');
        if (defaultProjectId) setProjectId(defaultProjectId);
        setHasUnsavedChanges(false);
      }
      setNewTaskTitle('');
      setTimeout(() => {
        isInitialLoadRef.current = false;
      }, 100);
    }
  }, [noteToEdit, defaultProjectId, editor]);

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
      const res = await window.api.tasks.getByNoteId(noteId);
      if (res.success && res.data) {
        setTasks(res.data);
      }
    } catch (err) {
      console.error('Failed to load note tasks:', err);
    }
  };

  // Attach Image from file dialog
  const handleSelectImage = async () => {
    try {
      const res = await window.api.system.selectImage();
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
  const handleCreateTaskFromSelection = () => {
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
    const activeQuotes = tasks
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
      const otherTasksWithQuote = tasks.some((t) => t.description?.includes(linkedAnchor));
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
    if (!newTaskTitle.trim()) return;

    setIsAddingTask(true);
    try {
      const description = linkedAnchor ? `quote:${linkedAnchor}` : undefined;
      const res = await window.api.tasks.create({
        projectId: projectId,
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
      await window.api.tasks.update({ id: task.id, status: nextStatus });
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
      );
      if (!otherTasksWithQuote) {
        removeHighlightForText(cleanQuote);
      }
    }

    try {
      await window.api.tasks.delete(taskId);
    } catch (err) {
      console.error(err);
    }
  };

  // Save Note (Create or Update)
  const handleSaveNote = useCallback(async () => {
    if (!title.trim()) {
      alert('يرجى كتابة عنوان للملاحظة');
      return;
    }
    if (!editor) return;

    setIsSaving(true);
    try {
      const contentHtml = editor.getHTML();
      const contentPlain = editor.getText();

      if (currentNote) {
        const res = await window.api.notes.update({
          id: currentNote.id,
          title: title.trim(),
          content: contentPlain,
          contentHtml,
          noteType,
          isPinned,
          images,
        });
        if (res.success) {
          setHasUnsavedChanges(false);
          setSaveFeedback('تم حفظ التعديلات بنجاح (⌘S)');
          setTimeout(() => setSaveFeedback(null), 2500);
          onSuccess();
        } else {
          alert(res.error || 'تعذر حفظ الملاحظة');
        }
      } else {
        const res = await window.api.notes.create({
          projectId,
          title: title.trim(),
          content: contentPlain,
          contentHtml,
          noteType,
          isPinned,
          images,
        });
        if (res.success && res.data) {
          const createdNote = res.data;
          setCurrentNote(createdNote);
          for (const task of tasks) {
            if (!task.noteId) {
              await window.api.tasks.update({ id: task.id, noteId: createdNote.id });
            }
          }
          setHasUnsavedChanges(false);
          setSaveFeedback('تم إنشاء الملاحظة بنجاح (⌘S)');
          setTimeout(() => setSaveFeedback(null), 2500);
          onSuccess();
          // Stay inside the editor so the user can continue typing!
        } else {
          alert(res.error || 'تعذر إنشاء الملاحظة');
        }
      }
    } catch (err) {
      console.error(err);
      alert('حدث خطأ أثناء حفظ الملاحظة');
    } finally {
      setIsSaving(false);
    }
  }, [title, editor, currentNote, projectId, noteType, isPinned, images, tasks, onSuccess]);

  // Keyboard shortcut: Cmd+S / Ctrl+S to save note
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isS = (e.key && e.key.toLowerCase() === 's') || e.code === 'KeyS';
      if ((e.metaKey || e.ctrlKey) && isS) {
        e.preventDefault();
        e.stopPropagation();
        if (isSaving) return;

        if (title.trim()) {
          if (hasUnsavedChanges || !currentNote) {
            handleSaveNote();
          } else {
            setSaveFeedback('جميع التعديلات محفوظة بالفعل (⌘S)');
            setTimeout(() => setSaveFeedback(null), 2000);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleSaveNote, isSaving, hasUnsavedChanges, currentNote, title]);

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
      className={`h-7 w-7 flex items-center justify-center rounded transition-colors ${
        isActive
          ? 'bg-primary/20 text-primary font-bold shadow-xs'
          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
      } ${className || ''}`}
      title={btnTitle}
    >
      {children}
    </button>
  );

  const ToolbarSep = () => <div className="w-px h-4 bg-border/60 mx-1" />;

  if (!editor) return null;

  const isSaveDisabled = isSaving || (!hasUnsavedChanges && !!currentNote) || !title.trim();

  return (
    <div className="h-full flex flex-col bg-background text-foreground animate-in fade-in-0 duration-200 select-none overflow-hidden">
      {/* Top Header Bar */}
      <div className="h-12 px-4 border-b border-border/60 flex items-center justify-between gap-3 shrink-0 bg-card/60 backdrop-blur-sm sticky top-0 z-20">
        {/* Right side in RTL: Back button + Selectors */}
        <div className="flex items-center gap-2.5 flex-1 min-w-0">
          {/* Back Button */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onBack}
            className="h-8 px-2.5 text-xs font-semibold gap-1.5 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors shrink-0"
          >
            <ArrowRight className="h-4 w-4" />
            <span>{backLabel}</span>
          </Button>

          <div className="w-px h-4 bg-border/60 mx-1" />

          {/* Project Picker */}
          <div className="w-48 shrink-0">
            <Select
              value={String(projectId)}
              onValueChange={(val) => {
                setProjectId(Number(val));
                setHasUnsavedChanges(true);
              }}
            >
              <SelectTrigger className="h-7 text-xs font-semibold bg-background border-border/60">
                <SelectValue placeholder="اختر المشروع" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)} className="text-xs">
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Note Type Picker */}
          <div className="w-40 shrink-0">
            <Select
              value={noteType}
              onValueChange={(val: any) => {
                setNoteType(val);
                setHasUnsavedChanges(true);
              }}
            >
              <SelectTrigger className="h-7 text-xs bg-background border-border/60 font-mono">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">عام (General)</SelectItem>
                <SelectItem value="idea">فكرة (Idea)</SelectItem>
                <SelectItem value="documentation">توثيق (Docs)</SelectItem>
                <SelectItem value="decision">قرار معماري (Decision)</SelectItem>
                <SelectItem value="debug">تصحيح (Debug)</SelectItem>
                <SelectItem value="meeting">اجتماع (Meeting)</SelectItem>
                <SelectItem value="deployment">نشر (Deployment)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Pin Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setIsPinned(!isPinned);
              setHasUnsavedChanges(true);
            }}
            className={`h-7 px-2.5 text-xs gap-1.5 rounded-md ${
              isPinned
                ? 'text-amber-500 bg-amber-500/10 font-bold border border-amber-500/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
            }`}
            title="تثبيت الملاحظة"
          >
            <Pin className={`h-3.5 w-3.5 ${isPinned ? 'fill-amber-500' : ''}`} />
            <span>{isPinned ? 'مثبتة' : 'تثبيت'}</span>
          </Button>
        </div>

        {/* Left side in RTL: View Toggle + Image Insert + Save + Feedback */}
        <div className="flex items-center gap-2 shrink-0">
          {saveFeedback && (
            <span className="text-xs text-emerald-500 font-semibold flex items-center gap-1 animate-in fade-in-0">
              <Check className="h-3.5 w-3.5" />
              {saveFeedback}
            </span>
          )}

          {/* View Mode Toggle */}
          <div className="flex items-center bg-secondary/60 rounded-lg p-0.5 border border-border/40">
            <button
              type="button"
              onClick={() => setViewMode('edit')}
              disabled={!hasUnsavedChanges && !!currentNote && viewMode === 'preview'  ? false : viewMode === 'edit'}
              className={`h-7 px-3 text-[11px] font-semibold rounded-md flex items-center gap-1.5 transition-all duration-200 ${
                viewMode === 'edit'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : !hasUnsavedChanges && !!currentNote
                    ? 'text-muted-foreground hover:text-foreground hover:bg-secondary/80 cursor-pointer'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
              }`}
              title="وضع التعديل"
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>تعديل</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              disabled={viewMode === 'preview'}
              className={`h-7 px-3 text-[11px] font-semibold rounded-md flex items-center gap-1.5 transition-all duration-200 ${
                viewMode === 'preview'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'
              }`}
              title="وضع العرض الاحترافي"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>عرض</span>
            </button>
          </div>

          <div className="w-px h-5 bg-border/60" />

          {/* AI Extract Tasks Button */}
          {currentNote && (
            <>
              <button
                type="button"
                onClick={() => setIsAiExtractOpen(true)}
                className="h-8 px-3 text-[11px] font-semibold rounded-md flex items-center gap-1.5 bg-purple-600/90 hover:bg-purple-600 text-white transition-all shadow-sm border border-purple-500/30"
                title="استخراج مهام من الملاحظة بالذكاء الاصطناعي"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>مهام ذكية</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAiSettingsOpen(true)}
                className="h-7 w-7 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/80 transition-colors"
                title="إعدادات الذكاء الاصطناعي"
              >
                <Settings2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <div className="w-px h-5 bg-border/60" />

          {/* Insert Image Button */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSelectImage}
            disabled={viewMode === 'preview'}
            className={`h-8 px-3 text-xs gap-1.5 border-border/60 hover:bg-secondary rounded-md ${
              viewMode === 'preview' ? 'opacity-40 cursor-not-allowed' : ''
            }`}
            title="إدراج صورة من الجهاز"
          >
            <ImageIcon className="h-3.5 w-3.5 text-primary" />
            <span>إدراج صورة</span>
          </Button>

          {/* Save Button */}
          <Button
            type="button"
            size="sm"
            disabled={isSaveDisabled}
            onClick={handleSaveNote}
            className={`h-8 px-4 text-xs font-semibold rounded-md gap-1.5 transition-all shadow-sm ${
              !hasUnsavedChanges && !!currentNote
                ? 'bg-secondary text-muted-foreground opacity-70 cursor-default border border-border/60'
                : 'bg-primary hover:bg-primary/90 text-primary-foreground'
            }`}
            title={
              !hasUnsavedChanges && !!currentNote
                ? 'جميع التعديلات محفوظة (⌘S)'
                : 'حفظ التعديلات (⌘S)'
            }
          >
            {!hasUnsavedChanges && !!currentNote ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                <span>تم الحفظ</span>
              </>
            ) : isSaving ? (
              <>
                <span className="h-3.5 w-3.5 rounded-full border-2 border-primary-foreground/30 border-t-primary-foreground animate-spin" />
                <span>جاري الحفظ...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5" />
                <span>{currentNote ? 'حفظ التعديلات (⌘S)' : 'حفظ الملاحظة (⌘S)'}</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Workspace Body */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left/Main Column: Title + Toolbar + TipTap Canvas */}
        <div className="flex-1 flex flex-col overflow-hidden bg-background">
          {/* Note Title */}
          <div className="px-8 pt-4 pb-2 shrink-0 bg-background/50">
            {viewMode === 'edit' ? (
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الملاحظة..."
                className="w-full text-2xl font-black bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground/40 text-right dir-rtl tracking-tight"
                autoFocus
              />
            ) : (
              <h1 className="w-full text-2xl font-black text-foreground text-right dir-rtl tracking-tight">
                {title || 'بدون عنوان'}
              </h1>
            )}
          </div>

          {viewMode === 'edit' ? (
            <>
              {/* Rich Text Formatting Toolbar */}
              <div className="h-9 px-6 border-y border-border/40 bg-card/40 flex items-center justify-between shrink-0 select-none overflow-x-auto gap-0.5">
                <div className="flex items-center gap-0.5">
                  {/* Undo / Redo */}
                  <ToolbarBtn onClick={() => editor.chain().focus().undo().run()} title="تراجع (Undo)">
                    <Undo2 className="h-3.5 w-3.5" />
                  </ToolbarBtn>
                  <ToolbarBtn onClick={() => editor.chain().focus().redo().run()} title="إعادة (Redo)">
                    <Redo2 className="h-3.5 w-3.5" />
                  </ToolbarBtn>

                  <ToolbarSep />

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

                  <ToolbarSep />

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

                  <ToolbarSep />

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

                  <ToolbarSep />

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

                  <ToolbarSep />

                  {/* Link */}
                  <ToolbarBtn
                    onClick={handleAddLink}
                    isActive={editor.isActive('link')}
                    title="إدراج أو تعديل رابط"
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                  </ToolbarBtn>

                  <ToolbarSep />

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

                  <ToolbarSep />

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

                <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono mr-2">
                  <span className="bg-secondary/60 px-1.5 py-0.5 rounded">WYSIWYG Markdown</span>
                </div>
              </div>

              {/* TipTap Editor Scrollable Canvas */}
              <div className="flex-1 overflow-y-auto px-8 py-4 relative">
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
                        onClick={handleCreateTaskFromSelection}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer active:scale-95 text-[11px]"
                        title="إضافة مهمة مرتبطة بهذا النص المحدد"
                      >
                        <ListTodo className="h-3.5 w-3.5" />
                        <span>+ مهمة لهذا السطر / الكلمة</span>
                      </button>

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
                <EditorContent editor={editor} className="w-full min-h-[500px]" />
              </div>
            </>
          ) : (
            /* Preview Mode — Beautiful Rendered Content */
            <div className="flex-1 overflow-y-auto">
              {/* Preview Banner */}
              <div className="px-8 py-2 bg-gradient-to-l from-primary/5 via-primary/10 to-transparent border-b border-primary/10 flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-primary" />
                <span className="text-[11px] font-semibold text-primary">وضع العرض الاحترافي</span>
                <span className="text-[10px] text-muted-foreground">— اضغط "تعديل" للعودة للتحرير</span>
              </div>
              <div className="px-8 py-6">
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

          {/* Bottom Status Bar */}
          <div className="h-8 px-6 border-t border-border/40 bg-card/60 flex items-center justify-between text-[11px] text-muted-foreground font-mono shrink-0">
            <div className="flex items-center gap-4">
              <span>{wordCount} كلمة</span>
              <span>{charCount} حرف</span>
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                viewMode === 'preview'
                  ? 'bg-primary/10 text-primary'
                  : 'bg-secondary/60 text-muted-foreground'
              }`}>
                {viewMode === 'preview' ? '👁 عرض' : '✏️ تعديل'}
              </span>
              {images.length > 0 && (
                <div className="flex items-center gap-1.5 mr-2">
                  <span className="text-primary font-bold">{images.length} صورة:</span>
                  {images.map((imgUrl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveLightboxImg({ url: imgUrl, title: `صورة #${i + 1}` })}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-secondary hover:bg-primary/10 hover:text-primary text-[10px] border border-border/40 transition-colors"
                      title="معاينة الصورة بالحجم الكامل"
                    >
                      <ImageIcon className="h-2.5 w-2.5" />
                      <span>#{i + 1}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="text-[10px] opacity-75 hidden sm:block">
              {viewMode === 'preview'
                ? 'وضع القراءة — المحتوى معروض بشكل احترافي'
                : 'نقر مزدوج على أي صورة لتكبيرها | أزرار التحكم بالحجم تظهر فوق الصورة'
              }
            </div>
          </div>
        </div>

        {/* Right Sidebar: Linked Tasks & Notes Metadata */}
        <aside className="w-80 border-r border-border/60 bg-card flex flex-col justify-between shrink-0 select-none">
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Tasks Header */}
            <div className="p-3 border-b border-border/40 flex items-center justify-between bg-secondary/30">
              <div className="flex items-center gap-2">
                <ListTodo className="h-4 w-4 text-primary" />
                <span className="text-xs font-bold text-foreground">مهام الملاحظة</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCleanOrphanedHighlights}
                  className="p-1 rounded text-muted-foreground hover:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
                  title="مسح التظليلات الصفراء للنصوص التي حُذفت مهامها"
                >
                  <Eraser className="h-3.5 w-3.5" />
                </button>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {completedTasksCount}/{tasks.length}
                </Badge>
              </div>
            </div>

            {/* Add Task Input */}
            <form onSubmit={handleAddTask} className="p-3 border-b border-border/40 space-y-2 bg-secondary/10">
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
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={linkedAnchor ? 'اكتب عنوان المهمة لهذا السطر...' : 'اكتب مهمة جديدة مرتبطة...'}
                  className="h-7 text-xs bg-background"
                />
              </div>
              <div className="flex items-center justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={!newTaskTitle.trim() || isAddingTask}
                  className="h-6 px-2.5 text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded gap-1"
                >
                  <Plus className="h-3 w-3" />
                  <span>إضافة مهمة</span>
                </Button>
              </div>
            </form>

            {/* Tasks List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-border/30">
              {tasks.length === 0 ? (
                <div className="py-12 text-center text-muted-foreground text-[11px] space-y-1.5">
                  <CheckSquare className="h-8 w-8 mx-auto opacity-25 text-primary" />
                  <p className="font-semibold">لا توجد مهام لهذه الملاحظة</p>
                  <p className="text-[10px] text-muted-foreground/70">
                    أضف مهاماً أو ظلل أي سطر في الملاحظة لربطه بمهمة.
                  </p>
                </div>
              ) : (
                tasks.map((task) => {
                  const isDone = task.status === 'done';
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
                          onClick={() => handleToggleTaskStatus(task)}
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
                        onClick={() => handleDeleteTask(task.id)}
                        className="h-5 w-5 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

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
                      className="absolute -top-1 -right-1 h-4 w-4 bg-rose-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-xs"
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
        <AiExtractTasksModal
          isOpen={isAiExtractOpen}
          onClose={() => setIsAiExtractOpen(false)}
          noteContent={editor ? editor.getHTML() : ''}
          noteId={currentNote.id}
          projectId={currentNote.projectId}
          onTasksSaved={() => {
            loadNoteTasks(currentNote.id);
          }}
          onOpenSettings={() => setIsAiSettingsOpen(true)}
        />
      )}

      {/* AI: Settings Modal */}
      <AiSettingsModal
        isOpen={isAiSettingsOpen}
        onClose={() => setIsAiSettingsOpen(false)}
      />
    </div>
  );
};
