import React from 'react';
import { createRoot } from 'react-dom/client';
import { NoteEditorView } from '../../src/renderer/features/notes/NoteEditorView';
import { LanguageProvider } from '../../src/renderer/lib/i18n/LanguageContext';

const bridge = (window as any).testBridge;
const empty = async () => ({ success: true, data: [] });
let saved: any;
let finishSave: (() => void) | undefined;
let delaySave = false;
const image = 'data:image/svg+xml;base64,' + btoa('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"><rect width="200" height="100" fill="steelblue"/></svg>');
(window as any).api = {
  projects: { getAll: empty },
  tasks: { getByNoteId: empty },
  issues: { getByNoteId: empty },
  notes: {
    create: async (input: any) => {
      saved = { ...input, id: 1, createdAt: '', updatedAt: '' };
      if (delaySave) await new Promise<void>(resolve => { finishSave = resolve; });
      return { success: true, data: saved };
    },
    update: async (input: any) => {
      saved = { ...saved, ...input };
      if (delaySave) await new Promise<void>(resolve => { finishSave = resolve; });
      return { success: true, data: saved };
    },
  },
  system: { writeClipboard: (data: any) => bridge.writeClipboard(data), selectImage: async () => ({ success: true, dataUrl: image, fileName: 'test image' }), openExternal: async () => ({ success: true }) },
};
const pause = () => new Promise(resolve => setTimeout(resolve, 60));
const assert = (condition: any, message: string) => { if (!condition) throw new Error(message); };
const waitFor = async (condition: () => any, message: string) => {
  for (let i = 0; i < 100; i++) { if (condition()) return; await pause(); }
  throw new Error(message);
};
const button = (name: string, scope: ParentNode = document) => {
  const result = [...scope.querySelectorAll('button')].find(element => element.getAttribute('title') === name || element.getAttribute('aria-label') === name || element.textContent === name);
  assert(result, `Missing button: ${name}`);
  return result!;
};
const click = async (name: string, scope: ParentNode = document) => {
  const element = button(name, scope);
  assert(!element.disabled, `Button disabled: ${name}`);
  element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
  element.click();
  await pause();
};
const input = async (element: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
  await pause();
};
const host = document.getElementById('root')!;
let root = createRoot(host);
async function mount(language: 'ar' | 'en', note?: any) {
  root.unmount();
  root = createRoot(host);
  localStorage.setItem('devventory_language', language);
  root.render(<LanguageProvider><NoteEditorView noteToEdit={note} onBack={() => {}} onSuccess={() => {}} /></LanguageProvider>);
  await waitFor(() => document.querySelector('.note-editor'), 'Editor did not mount');
  if (note) await click(language === 'ar' ? 'كتابة' : 'Write');
  await waitFor(() => (document.querySelector('.tiptap-editor-content') as any)?.editor, 'No editor instance');
  return (document.querySelector('.tiptap-editor-content') as any).editor;
}

async function run() {
  const reports: string[] = [];
  let editor = await mount('ar');
  const setContent = async (html: string) => { editor.commands.setContent(html); await pause(); };
  await setContent('<p>مرحبا Hello world</p>');
  editor.commands.setTextSelection({ from: 7, to: 12 });
  await pause();
  for (const [name, mark] of [['خط عريض (Bold) - **نص**', 'bold'], ['خط مائل (Italic) - *نص*', 'italic'], ['خط تحتي (Underline)', 'underline']]) {
    await click(name);
    assert(editor.isActive(mark), `${mark} was not applied`);
    assert(button(name).getAttribute('aria-pressed') === 'true', `${mark} toolbar state stale`);
  }
  const beforeTitleShortcut = editor.getHTML();
  const title = document.querySelector('input[aria-label="عنوان الملاحظة"]') as HTMLInputElement;
  await input(title, 'اختبار المحرر');
  title.focus();
  const shortcut = new KeyboardEvent('keydown', { key: 'b', code: 'KeyB', metaKey: true, bubbles: true, cancelable: true });
  title.dispatchEvent(shortcut);
  assert(!shortcut.defaultPrevented && editor.getHTML() === beforeTitleShortcut, 'Formatting hijacked title input');
  editor.commands.setTextSelection({ from: 7, to: 12 });
  editor.commands.focus();
  await click('الكتابة من اليسار إلى اليمين');
  assert(editor.getHTML().includes('dir="ltr"'), 'LTR not serialized');
  assert(getComputedStyle(editor.view.dom.querySelector('p')).direction === 'ltr', 'LTR caret direction incorrect');
  await click('الكتابة من اليمين إلى اليسار');
  assert(getComputedStyle(editor.view.dom.querySelector('p')).direction === 'rtl', 'RTL direction incorrect');
  await click('الكتابة من اليسار إلى اليمين');
  await setContent('<p># Heading</p><p>**Markdown text**</p>');
  editor.commands.selectAll();
  await pause();
  await click('تنسيق النص المحدد كـ Markdown');
  assert(editor.getHTML().includes('<h1') && editor.getHTML().includes('<strong>'), 'Explicit Markdown conversion failed');
  await setContent('<p>مرحبا Hello world</p>');
  editor.commands.setTextSelection({ from: 7, to: 12 });
  await pause();
  reports.push('Markdown conversion; formatting, live toolbar state, input shortcut isolation, RTL/LTR direction');

  await click('إدراج أو تعديل رابط');
  await input(document.querySelector('[role="dialog"] input')!, 'https://example.com/docs');
  await click('تطبيق الرابط');
  assert(editor.getHTML().includes('href="https://example.com/docs"'), 'Link lost selection');
  await click('إدراج أو تعديل رابط');
  await input(document.querySelector('[role="dialog"] input')!, 'javascript:alert(1)');
  await click('تطبيق الرابط');
  assert(document.querySelector('[role="alert"]') && !editor.getHTML().includes('javascript:'), 'Invalid URL accepted');
  await input(document.querySelector('[role="dialog"] input')!, '');
  await click('تطبيق الرابط');
  assert(!editor.getHTML().includes('<a '), 'Link removal failed');
  reports.push('Link dialog create/edit/remove and URL validation');

  await setContent('<p></p>');
  await click('إدراج جدول');
  await click('إضافة الجدول');
  assert(editor.view.dom.querySelectorAll('tr').length === 3, 'Table insertion failed');
  assert(button('إدراج جدول').disabled, 'Nested table insertion not disabled');
  assert(!button('حذف الصف').disabled, 'Table toolbar not reactive');
  await click('إضافة صف أسفل');
  await click('إضافة صف أعلى');
  assert(editor.view.dom.querySelectorAll('tr').length === 5, 'Row insertion failed');
  await click('حذف الصف');
  await click('إضافة عمود يمين');
  await click('إضافة عمود يسار');
  assert(editor.view.dom.querySelector('tr').children.length === 5, 'Column insertion failed');
  await click('حذف العمود');
  assert(editor.view.dom.querySelector('tr').children.length === 4, 'Column deletion failed');
  const cells: number[] = [];
  editor.state.doc.descendants((node: any, pos: number) => { if (node.type.name === 'tableCell' || node.type.name === 'tableHeader') cells.push(pos); });
  editor.commands.setCellSelection({ anchorCell: cells[0], headCell: cells[1] });
  await pause();
  await click('دمج الخلايا');
  assert(editor.view.dom.querySelector('[colspan="2"]'), 'Cell merge failed');
  await click('تقسيم الخلية');
  assert(!editor.view.dom.querySelector('[colspan="2"]'), 'Cell split failed');
  // Exercise actual pointer-based resizing in the Arabic UI.
  const cell = editor.view.dom.querySelector('th,td') as HTMLElement;
  const rect = cell.getBoundingClientRect();
  const x = rect.right - 1, y = rect.top + 10;
  cell.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientX: x, clientY: y }));
  cell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, clientX: x, clientY: y, buttons: 1 }));
  window.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: x + 60, clientY: y }));
  await pause();
  assert(editor.getHTML().includes('colwidth='), 'Table drag resize failed');
  assert(getComputedStyle(editor.view.dom.querySelector('table')).direction === 'ltr', 'Resize grid direction incorrect');
  assert(getComputedStyle(editor.view.dom.querySelector('th,td')).direction === 'rtl', 'Arabic cell writing direction incorrect');
  const rowsBeforeTab = editor.view.dom.querySelectorAll('tr').length;
  let lastCell = 0;
  editor.state.doc.descendants((node: any, pos: number) => { if (['tableCell', 'tableHeader'].includes(node.type.name)) lastCell = pos; });
  editor.commands.setTextSelection(lastCell + 2);
  editor.view.dom.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', code: 'Tab', keyCode: 9, bubbles: true, cancelable: true }));
  await pause();
  assert(editor.view.dom.querySelectorAll('tr').length === rowsBeforeTab + 1, 'Tab at final cell did not append a row');
  const resized = editor.getHTML();
  await click('حذف الجدول');
  assert(!editor.view.dom.querySelector('table'), 'Table deletion failed');
  await click('تراجع (Undo)');
  assert(editor.view.dom.querySelector('table'), 'Table undo failed');
  await click('إعادة (Redo)');
  assert(!editor.view.dom.querySelector('table'), 'Table redo failed');
  reports.push('Tables: insert, rows/columns, merge/split, native drag resizing, undo/redo');

  for (const [name, type] of [['قائمة نقطية', 'bulletList'], ['قائمة رقمية', 'orderedList'], ['قائمة مهام تفاعلية', 'taskList'], ['اقتباس (Quote)', 'blockquote'], ['عنوان فرعي (H2)', 'heading'], ['كتلة كود برمجية (Code Block)', 'codeBlock']]) {
    await setContent('<p>Example نص تجريبي</p>');
    editor.commands.setTextSelection(2);
    await click(name);
    assert(editor.isActive(type), `${type} failed`);
    if (type === 'taskList') {
      editor.view.dom.querySelector('input[type=checkbox]').click();
      await pause();
      assert(editor.getHTML().includes('data-checked="true"'), 'Task checkbox did not update document');
    }
  }
  assert(getComputedStyle(editor.view.dom.querySelector('pre')).direction === 'ltr', 'Code must stay LTR');
  await setContent('<p>**literal** text</p>');
  await click('إدراج صورة');
  // Native pointer movement is required: synthetic DOM events do not exercise :hover.
  editor.commands.blur();
  const frame = document.querySelector('.tiptap-image-frame') as HTMLElement;
  frame.scrollIntoView({ block: 'center' });
  await pause();
  const imageBounds = frame.getBoundingClientRect();
  const pointerX = imageBounds.left + imageBounds.width / 2;
  await bridge.movePointer({ x: pointerX, y: imageBounds.top + 4 });
  await new Promise(resolve => setTimeout(resolve, 200));
  const imageToolbar = document.querySelector('.tiptap-image-floating-toolbar') as HTMLElement;
  assert(Number(getComputedStyle(imageToolbar).opacity) > 0.95, 'Image toolbar did not appear on hover');
  const toolbarBounds = imageToolbar.getBoundingClientRect();
  for (let y = imageBounds.top + 2; y >= toolbarBounds.top + toolbarBounds.height / 2; y -= 2) {
    await bridge.movePointer({ x: pointerX, y });
    assert(Number(getComputedStyle(imageToolbar).opacity) > 0.95, 'Image toolbar disappeared while crossing from image to controls');
    assert(frame.contains(document.elementFromPoint(pointerX, y)), 'Gap between image and toolbar breaks the hover path');
    assert(getComputedStyle(imageToolbar).pointerEvents === 'auto', 'Image toolbar stopped accepting pointer input');
  }
  for (const name of ['محاذاة لليمين', 'توسيط الصورة', 'محاذاة لليسار']) {
    const bounds = button(name, imageToolbar).getBoundingClientRect();
    await bridge.movePointer({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
    assert(Number(getComputedStyle(imageToolbar).opacity) > 0.95, `Image toolbar disappeared over ${name}`);
  }
  await bridge.screenshot('image-toolbar-hover');
  await bridge.movePointer({ x: 5, y: 5 });
  await new Promise(resolve => setTimeout(resolve, 200));
  assert(Number(getComputedStyle(imageToolbar).opacity) < 0.05, 'Image toolbar remained visible after leaving');
  reports.push('Native hover: image-to-toolbar crossing and right/center/left controls stay reachable');
  await click('عرض نصف الصفحة (50%)');
  await click('محاذاة لليسار', document.querySelector('.tiptap-image-floating-toolbar')!);
  assert(editor.getHTML().includes('width="50%"') && editor.getHTML().includes('data-align="left"'), 'Image alignment reverted width');
  await click('عرض ربع الصفحة (25%)');
  assert(editor.getHTML().includes('data-align="left"'), 'Image sizing reverted alignment');
  reports.push('Headings, lists, task lists, quote, code block, consecutive image resize/alignment');

  await setContent('<p dir="ltr" style="text-align: left"><strong>**literal**</strong> hello</p>' + resized);
  await click('حفظ الملاحظة');
  await waitFor(() => saved && !button('حفظ الملاحظة').textContent?.includes('جاري'), 'Save failed');
  assert(saved.contentHtml.includes('dir="ltr"') && saved.contentHtml.includes('colwidth='), 'Saved HTML lost direction/table sizing');
  const savedHtml = editor.getHTML();
  await click('معاينة');
  const preview = document.querySelector('.note-preview-content')!;
  assert(preview.innerHTML === savedHtml, 'Preview reinterpreted rich text as Markdown');
  assert(getComputedStyle(preview).userSelect === 'text', 'Preview is not selectable');
  assert(getComputedStyle(preview.querySelector('p')!).direction === 'ltr', 'Preview lost paragraph direction');
  await bridge.copySelection('.note-preview-content strong');
  assert(await bridge.clipboardText() === '**literal**', 'Native preview copy failed');
  const invalidClipboard = await bridge.writeClipboard({ text: 42 });
  assert(!invalidClipboard.success, 'Invalid clipboard input accepted');
  await click('نسخ الملاحظة');
  await waitFor(() => document.body.textContent?.includes('تم النسخ'), 'Copy note failed');
  assert((await bridge.clipboardText()).includes('hello'), 'Copy entire note missing text');
  assert((await bridge.clipboardHtml()).includes('<table'), 'Copy note lost rich table');
  await bridge.screenshot('arabic-preview');
  reports.push('Save/preview fidelity and native selected-text/full-note rich clipboard');

  editor = await mount('en', saved);
  assert(editor.getHTML() === savedHtml, 'Reload lost content');
  assert(getComputedStyle(editor.view.dom).direction === 'ltr', 'English root direction incorrect');
  assert(editor.view.dom.querySelector('table'), 'Reload lost table');
  await bridge.copySelection('.tiptap-editor-content strong');
  assert(await bridge.clipboardText() === '**literal**', 'Native editor copy failed');
  editor.commands.focus('end');
  await bridge.pasteHtml('<table><tr><td>Paste A</td><td>Paste B</td></tr></table>');
  await waitFor(() => editor.getText().includes('Paste A'), 'Rich table paste failed');
  await click('Write left to right');
  await bridge.screenshot('english-editor');
  delaySave = true;
  await click('Save note');
  await waitFor(() => finishSave, 'Save did not start');
  editor.commands.insertContent(' changed while saving');
  finishSave!();
  await waitFor(() => !button('Save (⌘S / Ctrl+S)').disabled, 'Concurrent edits incorrectly marked saved');
  reports.push('English UI, reload, native editor copy/paste, edits during in-flight save');

  editor = await mount('en', { ...saved, contentHtml: null, content: '<tag> & literal' });
  assert(editor.getText() === '<tag> & literal', 'Legacy literal text was parsed as HTML');
  reports.push('Legacy plain-text preservation');

  // Check physical positions, not just row/column counts, in both toolbar languages.
  for (const language of ['ar', 'en'] as const) {
    editor = await mount(language);
    const label = (ar: string, en: string) => language === 'ar' ? ar : en;
    const resetTable = async () => {
      await setContent('<table><tr><td>A</td><td>B</td><td>C</td></tr><tr><td>D</td><td>E</td><td>F</td></tr><tr><td>G</td><td>H</td><td>I</td></tr></table>');
      editor.state.doc.descendants((node: any, pos: number) => {
        if (node.isText && node.text === 'E') editor.commands.setTextSelection(pos);
      });
      await pause();
    };
    const target = () => [...editor.view.dom.querySelectorAll('td,th')].find((cell: any) => cell.textContent === 'E') as HTMLTableCellElement;
    await resetTable();
    const leftControl = button(label('إضافة عمود يسار', 'Add column left')).getBoundingClientRect();
    const rightControl = button(label('إضافة عمود يمين', 'Add column right')).getBoundingClientRect();
    assert(leftControl.right <= rightControl.left && Math.abs(leftControl.top - rightControl.top) < 1, `${language}: left/right table controls are visually reversed`);

    for (const [ar, en, axis, before] of [
      ['إضافة صف أعلى', 'Add row above', 'row', true],
      ['إضافة صف أسفل', 'Add row below', 'row', false],
      ['إضافة عمود يسار', 'Add column left', 'column', true],
      ['إضافة عمود يمين', 'Add column right', 'column', false],
    ] as const) {
      await resetTable();
      await click(label(ar, en));
      const anchor = target();
      const row = anchor.parentElement as HTMLTableRowElement;
      const inserted = axis === 'row'
        ? (before ? row.previousElementSibling : row.nextElementSibling)
        : (before ? anchor.previousElementSibling : anchor.nextElementSibling);
      assert(inserted && !inserted.textContent, `${language}: ${en} did not insert next to selected cell`);
      const insertedRect = inserted!.getBoundingClientRect();
      const anchorRect = (axis === 'row' ? row : anchor).getBoundingClientRect();
      assert(axis === 'row'
        ? (before ? insertedRect.bottom <= anchorRect.top + 1 : insertedRect.top >= anchorRect.bottom - 1)
        : (before ? insertedRect.right <= anchorRect.left + 1 : insertedRect.left >= anchorRect.right - 1), `${language}: ${en} inserted on the opposite physical side`);
    }
    await resetTable();
    await click(label('حذف الصف', 'Delete row'));
    assert(!editor.getText().includes('E') && !editor.getText().includes('D') && editor.getText().includes('B') && editor.getText().includes('H'), `${language}: delete row removed wrong axis`);
    await resetTable();
    await click(label('حذف العمود', 'Delete column'));
    assert(!editor.getText().includes('E') && !editor.getText().includes('B') && editor.getText().includes('D') && editor.getText().includes('F'), `${language}: delete column removed wrong axis`);
    await resetTable();
    assert(button(label('دمج الخلايا', 'Merge cells')).disabled, `${language}: merge enabled without a cell selection`);
    assert(button(label('تقسيم الخلية', 'Split cell')).disabled, `${language}: split enabled for an unmerged cell`);
    const tableCells: number[] = [];
    editor.state.doc.descendants((node: any, pos: number) => { if (node.type.name === 'tableCell') tableCells.push(pos); });
    editor.commands.setCellSelection({ anchorCell: tableCells[3], headCell: tableCells[4] });
    await pause();
    await click(label('دمج الخلايا', 'Merge cells'));
    assert(editor.view.dom.querySelector('[colspan="2"]'), `${language}: merge failed`);
    await click(label('تقسيم الخلية', 'Split cell'));
    assert(!editor.view.dom.querySelector('[colspan="2"]'), `${language}: split failed`);
    await resetTable();
    const headerLabel = label('تبديل صف العناوين', 'Toggle header row');
    assert(button(headerLabel).getAttribute('aria-pressed') === 'false', `${language}: header state incorrect`);
    await click(headerLabel);
    assert(editor.view.dom.querySelectorAll('tr:first-child th').length === 3 && button(headerLabel).getAttribute('aria-pressed') === 'true', `${language}: header state should follow first row while body cell selected`);
    await bridge.screenshot(`table-options-${language}`);
    await click(headerLabel);
    assert(!editor.view.dom.querySelector('th') && button(headerLabel).getAttribute('aria-pressed') === 'false', `${language}: header toggle did not reset`);
    await click(label('حذف الجدول', 'Delete table'));
    assert(!editor.view.dom.querySelector('table'), `${language}: delete table failed`);
    reports.push(`${language}: table icon actions match physical above/below/left/right; correct deletion axis, merge/split and header toggle state`);
  }
  return reports;
}
run().then(reports => bridge.finish({ reports })).catch(error => bridge.finish({ error: error.stack || String(error) }));
