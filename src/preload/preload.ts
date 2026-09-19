import { contextBridge, ipcRenderer } from 'electron';
import { CreateProjectInput, UpdateProjectInput } from '../shared/types/project.types';
import { CreateTaskInput, UpdateTaskInput } from '../shared/types/task.types';
import { CreateNoteInput, UpdateNoteInput } from '../shared/types/note.types';
import { CreateIssueInput, UpdateIssueInput } from '../shared/types/issue.types';
import { CreateServiceInput, UpdateServiceInput } from '../shared/types/service.types';
import { CreateAppInput, UpdateAppInput } from '../shared/types/app.types';

const api = {
  projects: {
    getAll: () => ipcRenderer.invoke('projects:getAll'),
    getById: (id: number) => ipcRenderer.invoke('projects:getById', id),
    create: (input: CreateProjectInput) => ipcRenderer.invoke('projects:create', input),
    update: (input: UpdateProjectInput) => ipcRenderer.invoke('projects:update', input),
    delete: (id: number) => ipcRenderer.invoke('projects:delete', id),
  },
  tasks: {
    getAll: (projectId?: number, noteId?: number) => ipcRenderer.invoke('tasks:getAll', projectId, noteId),
    getByNoteId: (noteId: number) => ipcRenderer.invoke('tasks:getByNoteId', noteId),
    create: (input: CreateTaskInput) => ipcRenderer.invoke('tasks:create', input),
    update: (input: UpdateTaskInput) => ipcRenderer.invoke('tasks:update', input),
    delete: (id: number) => ipcRenderer.invoke('tasks:delete', id),
  },
  notes: {
    getAll: (projectId?: number) => ipcRenderer.invoke('notes:getAll', projectId),
    create: (input: CreateNoteInput) => ipcRenderer.invoke('notes:create', input),
    update: (input: UpdateNoteInput) => ipcRenderer.invoke('notes:update', input),
    delete: (id: number) => ipcRenderer.invoke('notes:delete', id),
    togglePin: (id: number) => ipcRenderer.invoke('notes:togglePin', id),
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
    openExternal: (url: string) => ipcRenderer.invoke('system:openExternal', url),
    selectFolder: () => ipcRenderer.invoke('system:selectFolder'),
    selectImage: () => ipcRenderer.invoke('system:selectImage'),
    openFolder: (folderPath: string) => ipcRenderer.invoke('system:openFolder', folderPath),
    openInApp: (data: { folderPath: string; appName: string }) =>
      ipcRenderer.invoke('system:openInApp', data),
  },
  ai: {
    getSettings: () => ipcRenderer.invoke('ai:getSettings'),
    saveSettings: (input: { provider: string; apiKey: string; model: string }) =>
      ipcRenderer.invoke('ai:saveSettings', input),
    testConnection: (input: { provider: string; apiKey: string; model: string }) =>
      ipcRenderer.invoke('ai:testConnection', input),
    extractTasks: (input: { noteContent: string; customPrompt?: string; provider?: string; model?: string }) =>
      ipcRenderer.invoke('ai:extractTasks', input),
    extractIssues: (input: { noteContent: string; customPrompt?: string; provider?: string; model?: string }) =>
      ipcRenderer.invoke('ai:extractIssues', input),
  },
};

contextBridge.exposeInMainWorld('api', api);

export type AppApi = typeof api;
