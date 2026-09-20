import { ProjectRepository } from '@main/features/projects/project.repository';
import { TaskRepository } from '@main/features/tasks/task.repository';
import { IssueRepository } from '@main/features/issues/issue.repository';
import { NoteRepository } from '@main/features/notes/note.repository';
import { ServiceRepository } from '@main/features/services/service.repository';
import { LinkRepository } from '@main/features/projects/link.repository';
import { GlobalSearchResults, SearchResultItem } from '@shared/features/search/search.types';

export class SearchService {
  static async searchAll(query: string): Promise<GlobalSearchResults> {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        projects: [],
        tasks: [],
        issues: [],
        notes: [],
        services: [],
        links: [],
      };
    }

    const allProjects = await ProjectRepository.getAll();
    const projectMap = new Map(allProjects.map((p) => [p.id, p.name]));

    // 1. Projects
    const projects: SearchResultItem[] = allProjects
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      )
      .map((p) => ({
        id: p.id,
        category: 'project',
        title: p.name,
        subtitle: p.description || 'مشروع برمجي',
        projectId: p.id,
        projectName: p.name,
      }));

    // 2. Tasks
    const allTasks = await TaskRepository.getAll();
    const tasks: SearchResultItem[] = allTasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.description && t.description.toLowerCase().includes(q))
      )
      .map((t) => ({
        id: t.id,
        category: 'task',
        title: t.title,
        subtitle: `الحالة: ${t.status} | الأولوية: ${t.priority}`,
        projectId: t.projectId,
        projectName: t.projectId === null ? 'عام — بدون مشروع' : projectMap.get(t.projectId),
      }));

    // 3. Issues
    const allIssues = await IssueRepository.getAll();
    const issues: SearchResultItem[] = allIssues
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          (i.description && i.description.toLowerCase().includes(q))
      )
      .map((i) => ({
        id: i.id,
        category: 'issue',
        title: i.title,
        subtitle: `الحالة: ${i.status} | الخطورة: ${i.severity}`,
        projectId: i.projectId,
        projectName: i.projectId === null ? 'عام — بدون مشروع' : projectMap.get(i.projectId),
      }));

    // 4. Notes
    const allNotes = await NoteRepository.getAll();
    const notes: SearchResultItem[] = allNotes
      .filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          (n.content && n.content.toLowerCase().includes(q))
      )
      .map((n) => ({
        id: n.id,
        category: 'note',
        title: n.title,
        subtitle: `النوع: ${n.noteType}`,
        projectId: n.projectId,
        projectName: n.projectId === null ? 'عام — بدون مشروع' : projectMap.get(n.projectId),
      }));

    // 5. Services
    const allServices = await ServiceRepository.getAll();
    const services: SearchResultItem[] = allServices
      .filter(
        (s) =>
          s.serviceName.toLowerCase().includes(q) ||
          (s.provider && s.provider.toLowerCase().includes(q)) ||
          (s.notes && s.notes.toLowerCase().includes(q))
      )
      .map((s) => ({
        id: s.id,
        category: 'service',
        title: s.serviceName,
        subtitle: `المزود: ${s.provider || 'غير محدد'} - التكلفة: $${s.cost}/${s.billingCycle}`,
        projectId: s.projectId,
        projectName: s.projectId === null ? 'عام — بدون مشروع' : projectMap.get(s.projectId),
        url: s.dashboardUrl || undefined,
      }));

    // 6. Links
    const links: SearchResultItem[] = [];
    for (const p of allProjects) {
      const pLinks = await LinkRepository.getByProjectId(p.id);
      for (const l of pLinks) {
        if (l.title.toLowerCase().includes(q) || l.url.toLowerCase().includes(q)) {
          links.push({
            id: l.id,
            category: 'link',
            title: l.title,
            subtitle: l.url,
            projectId: p.id,
            projectName: p.name,
            url: l.url,
          });
        }
      }
    }

    return {
      projects,
      tasks,
      issues,
      notes,
      services,
      links,
    };
  }
}
