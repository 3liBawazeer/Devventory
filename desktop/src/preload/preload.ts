import { AiSettingsInput, ExtractionInput } from '@shared/features/ai/ai.types';
import { contextBridge, ipcRenderer } from 'electron';
import { CreateProjectInput, UpdateProjectInput } from '../shared/features/projects/project.types';
import { CreateTaskInput, MoveTaskInput, UpdateTaskInput } from '../shared/features/tasks/task.types';
import { CreateNoteInput, UpdateNoteInput } from '../shared/features/notes/note.types';
import { CreateIssueInput, UpdateIssueInput } from '../shared/features/issues/issue.types';
import { CreateServiceInput, UpdateServiceInput } from '../shared/features/services/service.types';
import { CreateAppInput, UpdateAppInput } from '../shared/features/apps/app.types';
import {
  CreateQuickNoteInput,
  ReorderQuickNotesInput,
  UpdateQuickNoteInput,
} from '../shared/features/quick-notes/quick-note.types';

const api = {
  projects: {
    getAll: () => ipcRenderer.invoke('projects:getAll'),
    getById: (id: number) => ipcRenderer.invoke('projects:getById', id),
    getActivities: (projectId: number, limit = 30) => ipcRenderer.invoke('projects:getActivities', projectId, limit),
    create: (input: CreateProjectInput) => ipcRenderer.invoke('projects:create', input),
    update: (input: UpdateProjectInput) => ipcRenderer.invoke('projects:update', input),
    delete: (id: number) => ipcRenderer.invoke('projects:delete', id),
  },
  tasks: {
    getAll: (projectId?: number, noteId?: number) => ipcRenderer.invoke('tasks:getAll', projectId, noteId),
    getByNoteId: (noteId: number) => ipcRenderer.invoke('tasks:getByNoteId', noteId),
    create: (input: CreateTaskInput) => ipcRenderer.invoke('tasks:create', input),
    update: (input: UpdateTaskInput) => ipcRenderer.invoke('tasks:update', input),
    move: (input: MoveTaskInput) => ipcRenderer.invoke('tasks:move', input),
    delete: (id: number) => ipcRenderer.invoke('tasks:delete', id),
  },
  notes: {
    getAll: (projectId?: number) => ipcRenderer.invoke('notes:getAll', projectId),
    create: (input: CreateNoteInput) => ipcRenderer.invoke('notes:create', input),
    update: (input: UpdateNoteInput) => ipcRenderer.invoke('notes:update', input),
    delete: (id: number) => ipcRenderer.invoke('notes:delete', id),
    togglePin: (id: number) => ipcRenderer.invoke('notes:togglePin', id),
  },
  quickNotes: {
    getAll: (projectId?: number) => ipcRenderer.invoke('quickNotes:getAll', projectId),
    create: (input: CreateQuickNoteInput) => ipcRenderer.invoke('quickNotes:create', input),
    update: (input: UpdateQuickNoteInput) => ipcRenderer.invoke('quickNotes:update', input),
    delete: (id: number) => ipcRenderer.invoke('quickNotes:delete', id),
    convertToTask: (id: number) => ipcRenderer.invoke('quickNotes:convertToTask', id),
    reorder: (input: ReorderQuickNotesInput) => ipcRenderer.invoke('quickNotes:reorder', input),
  },
  issues: {
    getAll: (projectId?: number) => ipcRenderer.invoke('issues:getAll', projectId),
    getByNoteId: (noteId: number) => ipcRenderer.invoke('issues:getByNoteId', noteId),
    create: (input: CreateIssueInput) => ipcRenderer.invoke('issues:create', input),
    update: (input: UpdateIssueInput) => ipcRenderer.invoke('issues:update', input),
    delete: (id: number) => ipcRenderer.invoke('issues:delete', id),
  },
  services: {
    getAll: (projectId?: number) => ipcRenderer.invoke('services:getAll', projectId),
    create: (input: CreateServiceInput) => ipcRenderer.invoke('services:create', input),
    update: (input: UpdateServiceInput) => ipcRenderer.invoke('services:update', input),
    delete: (id: number) => ipcRenderer.invoke('services:delete', id),
  },
  apps: {
    getAll: (projectId: number) => ipcRenderer.invoke('apps:getAll', projectId),
    getById: (id: number) => ipcRenderer.invoke('apps:getById', id),
    create: (input: CreateAppInput) => ipcRenderer.invoke('apps:create', input),
    update: (input: UpdateAppInput) => ipcRenderer.invoke('apps:update', input),
    delete: (id: number) => ipcRenderer.invoke('apps:delete', id),
  },
  dashboard: {
    getData: () => ipcRenderer.invoke('dashboard:getData'),
  },
  search: {
    global: (query: string) => ipcRenderer.invoke('search:global', query),
  },
  backup: {
    exportJson: () => ipcRenderer.invoke('backup:exportJson'),
    getDbPath: () => ipcRenderer.invoke('backup:getDbPath'),
  },
  system: {
    writeClipboard: (data: { text: string; html?: string }) => ipcRenderer.invoke('system:writeClipboard', data),
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url),
    selectFolder: () => ipcRenderer.invoke('system:selectFolder'),
    selectImage: () => ipcRenderer.invoke('system:selectImage'),
    openFolder: (folderPath: string) => ipcRenderer.invoke('system:openFolder', folderPath),
    openInApp: (data: { folderPath: string; appName: string }) =>
      ipcRenderer.invoke('system:openInApp', data),
    setTheme: (theme: 'dark' | 'light') => ipcRenderer.invoke('window:setTheme', theme),
  },
  windowControls: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    toggleFullScreen: () => ipcRenderer.invoke('window:toggleFullScreen'),
    close: () => ipcRenderer.invoke('window:close'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    isFullScreen: () => ipcRenderer.invoke('window:isFullScreen'),
    onWindowStateChanged: (callback: (state: { isFullScreen: boolean; isMaximized: boolean }) => void) => {
      const listener = (_event: any, state: { isFullScreen: boolean; isMaximized: boolean }) => callback(state);
      ipcRenderer.on('window:state-changed', listener);
      return () => {
        ipcRenderer.removeListener('window:state-changed', listener);
      };
    },
  },
  ai: {
    deleteProfile: (id: string) => ipcRenderer.invoke('ai:deleteProfile', id),
    getSettings: () => ipcRenderer.invoke('ai:getSettings'),
    saveSettings: (input: AiSettingsInput) =>
      ipcRenderer.invoke('ai:saveSettings', input),
    testConnection: (input: AiSettingsInput) =>
      ipcRenderer.invoke('ai:testConnection', input),
    extractTasks: (input: ExtractionInput) =>
      ipcRenderer.invoke('ai:extractTasks', input),
    extractIssues: (input: ExtractionInput) =>
      ipcRenderer.invoke('ai:extractIssues', input),
  },
};

contextBridge.exposeInMainWorld('api', api);

export type AppApi = typeof api;
