"use client";

import React from 'react';
import type { Editor } from '@tiptap/react';
import { TableCellsMerge, TableCellsSplit, Trash2 } from 'lucide-react';

type TableAction = 'rowAbove' | 'rowBelow' | 'columnLeft' | 'columnRight' | 'deleteRow' | 'deleteColumn' | 'headerRow';

// Physical SVG coordinates keep row/column actions unambiguous in both UI directions.
function TableActionIcon({ action }: { action: TableAction }) {
  const column = action === 'columnLeft' || action === 'columnRight' || action === 'deleteColumn';
  const deleting = action === 'deleteRow' || action === 'deleteColumn';
  const header = action === 'headerRow';
  const before = action === 'rowAbove' || action === 'columnLeft';
  const x = column ? (before ? 10 : 2) : 3;
  const y = column ? 3 : (before ? 10 : 2);
  const width = column ? 12 : 18;
  const height = column ? 18 : 12;
  const markX = column ? (before ? 4 : 20) : 12;
  const markY = column ? 12 : (before ? 4 : 20);
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      {header ? <>
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M3 15h18M9 9v12M15 9v12" />
        <path d="M4 4h16v5H4z" fill="currentColor" fillOpacity="0.3" stroke="none" />
      </> : <>
        <rect x={x} y={y} width={width} height={height} rx="1.5" />
        {column
          ? <path d={`M${x + 6} ${y}v${height}M${x} 9h${width}M${x} 15h${width}`} />
          : <path d={`M${x} ${y + 6}h${width}M9 ${y}v${height}M15 ${y}v${height}`} />}
        {deleting ? <path d={`m${markX - 2.5} ${markY - 2.5} 5 5m0 -5-5 5`} />
          : <path d={`M${markX - 3} ${markY}h6M${markX} ${markY - 3}v6`} />}
      </>}
    </svg>
  );
}

export function NoteTableToolbar({ editor, isRTL }: { editor: Editor; isRTL: boolean }) {
  const { $from } = editor.state.selection;
  let hasHeader = false;
  for (let depth = $from.depth; depth > 0; depth--) {
    if ($from.node(depth).type.name !== 'table') continue;
    const row = $from.node(depth).firstChild;
    hasHeader = !!row?.childCount;
    row?.forEach(cell => { if (cell.type.name !== 'tableHeader') hasHeader = false; });
    break;
  }
  // The table grid uses LTR coordinates (independent of the writing direction in cells).
  // Before/after therefore mean physical left/right, even when the toolbar is Arabic.
  const actions = [
    { id: 'rowAbove', label: isRTL ? 'إضافة صف أعلى' : 'Add row above', icon: <TableActionIcon action="rowAbove" />, run: () => editor.chain().focus().addRowBefore().run() },
    { id: 'rowBelow', label: isRTL ? 'إضافة صف أسفل' : 'Add row below', icon: <TableActionIcon action="rowBelow" />, run: () => editor.chain().focus().addRowAfter().run() },
    { id: 'columnLeft', label: isRTL ? 'إضافة عمود يسار' : 'Add column left', icon: <TableActionIcon action="columnLeft" />, run: () => editor.chain().focus().addColumnBefore().run() },
    { id: 'columnRight', label: isRTL ? 'إضافة عمود يمين' : 'Add column right', icon: <TableActionIcon action="columnRight" />, run: () => editor.chain().focus().addColumnAfter().run() },
    { id: 'deleteRow', label: isRTL ? 'حذف الصف' : 'Delete row', icon: <TableActionIcon action="deleteRow" />, run: () => editor.chain().focus().deleteRow().run(), danger: true },
    { id: 'deleteColumn', label: isRTL ? 'حذف العمود' : 'Delete column', icon: <TableActionIcon action="deleteColumn" />, run: () => editor.chain().focus().deleteColumn().run(), danger: true },
    { id: 'headerRow', label: isRTL ? 'تبديل صف العناوين' : 'Toggle header row', icon: <TableActionIcon action="headerRow" />, run: () => editor.chain().focus().toggleHeaderRow().run(), active: hasHeader },
    { id: 'merge', label: isRTL ? 'دمج الخلايا' : 'Merge cells', icon: <TableCellsMerge className="h-4 w-4 shrink-0" />, run: () => editor.chain().focus().mergeCells().run(), disabled: !editor.can().mergeCells() },
    { id: 'split', label: isRTL ? 'تقسيم الخلية' : 'Split cell', icon: <TableCellsSplit className="h-4 w-4 shrink-0" />, run: () => editor.chain().focus().splitCell().run(), disabled: !editor.can().splitCell() },
    { id: 'deleteTable', label: isRTL ? 'حذف الجدول' : 'Delete table', icon: <Trash2 className="h-4 w-4 shrink-0" />, run: () => editor.chain().focus().deleteTable().run(), danger: true },
  ];
  const groups = [
    { id: 'rows', actions: actions.slice(0, 2), dir: undefined },
    // Keep the left action physically left of the right action in Arabic too.
    { id: 'columns', actions: actions.slice(2, 4), dir: 'ltr' as const },
    { id: 'delete', actions: actions.slice(4, 6), dir: undefined },
    { id: 'cells', actions: actions.slice(6), dir: undefined },
  ];
  return (
    <div role="group" aria-label={isRTL ? 'خيارات الجدول' : 'Table options'} className="flex flex-wrap items-center gap-1 mt-1.5 pt-1.5 border-t border-border">
      {groups.map(group => (
        <div key={group.id} dir={group.dir} className="flex items-center gap-1">
          {group.actions.map(action => (
            <button key={action.id} type="button" dir={isRTL ? 'rtl' : 'ltr'} title={action.label} aria-label={action.label} aria-pressed={action.active} disabled={action.disabled}
              onMouseDown={event => event.preventDefault()} onClick={action.run}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] transition-colors disabled:opacity-35 disabled:cursor-not-allowed ${action.active ? 'bg-primary/20 text-primary' : action.danger ? 'text-destructive hover:bg-destructive/10' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/80'}`}>
              {action.icon}<span>{action.label}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}
