import { existsSync, realpathSync, statSync } from 'node:fs';
import { basename, isAbsolute, join, posix, resolve, win32 } from 'node:path';
import { randomUUID } from 'node:crypto';
import { isSshWindowsWorkspacePath, isSshWorkspaceHost, isSshWorkspacePath, type SshWorkspaceLocation } from '@astragit/shared';
import { localDataError, readLocalJson, writeLocalJson } from './localJsonFile.js';

interface ProjectRecord {
  id: string;
  name: string;
  createdAt: string;
  lastOpenedAt: string;
}

export type LocalGitAppProject = ProjectRecord & { localPath: string; ssh?: never };
export type SshGitAppProject = ProjectRecord & { ssh: SshWorkspaceLocation; localPath?: never };
export type GitAppProject = LocalGitAppProject | SshGitAppProject;

export interface CreateProjectInput {
  name: string;
  localPath: string;
}

/** 简化项目列表：原子写 JSON，不承担 Zeus 全量项目字段。 */
export class ProjectStore {
  private readonly filePath: string;
  private cache: GitAppProject[] | null = null;

  constructor(dataDirectory: string, sessionProject?: LocalGitAppProject) {
    this.filePath = join(dataDirectory, 'projects.json');
    if (sessionProject) this.cache = [sessionProject];
  }

  list(): GitAppProject[] {
    return this.read().map(project => ({ ...project }));
  }

  getById(id: string): GitAppProject | undefined {
    return this.read().find((project) => project.id === id);
  }

  getLocalById(id: string): LocalGitAppProject | undefined {
    const project = this.getById(id);
    return project && !project.ssh ? project : undefined;
  }

  getByPath(localPath: string): LocalGitAppProject | undefined {
    const normalized = canonicalProjectPath(localPath);
    return this.read().find((project): project is LocalGitAppProject => !project.ssh && canonicalProjectPath(project.localPath) === normalized);
  }

  create(input: CreateProjectInput): LocalGitAppProject {
    if (!input.localPath || input.localPath.includes('\0') || !isAbsolute(input.localPath)) throw projectError('ASTRAGIT_PROJECT_PATH_INVALID', '请选择有效的绝对目录路径。');
    const localPath = canonicalProjectPath(input.localPath);
    const name = input.name.trim() || basename(localPath) || '项目';
    requireProjectName(name);
    if (!existsSync(localPath)) throw projectError('ASTRAGIT_PROJECT_PATH_MISSING', '项目目录不存在。');
    if (!statSync(localPath).isDirectory()) throw projectError('ASTRAGIT_PROJECT_PATH_INVALID', '项目路径必须是目录。');
    const existing = this.getByPath(localPath);
    if (existing) {
      const refreshed = { ...existing, lastOpenedAt: new Date().toISOString() };
      this.replace(existing.id, refreshed);
      return refreshed;
    }
    const now = new Date().toISOString();
    const project = { ...createProjectRecord(name, now), localPath };
    this.write([...this.read(), project]);
    return project;
  }

  async createSsh(ssh: SshWorkspaceLocation, name: string, prepare: (project: SshGitAppProject) => Promise<void>): Promise<SshGitAppProject> {
    const pathApi = isSshWindowsWorkspacePath(ssh.path) ? win32 : posix;
    const label = name.trim() || pathApi.basename(ssh.path) || ssh.host;
    requireProjectName(label);
    const existing = this.read().find((project): project is SshGitAppProject => project.ssh?.host === ssh.host && project.ssh.path === ssh.path);
    const now = new Date().toISOString();
    const project = existing
      ? { ...existing, name: name.trim() || existing.name, lastOpenedAt: now }
      : { ...createProjectRecord(label, now), ssh };
    await prepare(project);
    if (existing) {
      if (!this.getById(existing.id)) throw projectError('ASTRAGIT_SSH_WORKSPACE_NOT_FOUND', '该 SSH 工作区已不在项目列表中。');
      this.replace(existing.id, project);
    } else {
      this.write([...this.read(), project]);
    }
    return project;
  }

  importDirectories(directories: string[]): number {
    const projects = this.read();
    const registered = new Set(projects.flatMap(project => project.ssh ? [] : [canonicalProjectPath(project.localPath)]));
    const added: GitAppProject[] = [];
    const now = new Date().toISOString();
    for (const localPath of directories) {
      if (registered.has(localPath)) continue;
      if (!existsSync(localPath) || !statSync(localPath).isDirectory() || canonicalProjectPath(localPath) !== localPath) {
        throw projectError('ASTRAGIT_PROJECT_PATH_INVALID', `项目目录已移动或不存在：${localPath}`);
      }
      registered.add(localPath);
      added.push({ ...createProjectRecord(basename(localPath), now), localPath });
    }
    if (added.length > 0) this.write([...projects, ...added]);
    return added.length;
  }

  touch(id: string): GitAppProject | undefined {
    const project = this.getById(id);
    if (!project) return undefined;
    const updated = { ...project, lastOpenedAt: new Date().toISOString() };
    this.replace(id, updated);
    return updated;
  }

  remove(id: string): boolean {
    const projects = this.read();
    const next = projects.filter((project) => project.id !== id);
    if (next.length === projects.length) return false;
    this.write(next);
    return true;
  }

  private replace(id: string, updated: GitAppProject): void {
    const projects = this.read().map((project) => (project.id === id ? updated : project));
    this.write(projects);
  }

  private read(): GitAppProject[] {
    if (this.cache) return this.cache;
    const parsed = readLocalJson(this.filePath);
    if (parsed === undefined) this.cache = [];
    else if (Array.isArray(parsed) && parsed.every(isProjectRecord)) this.cache = parsed;
    else throw localDataError(this.filePath, '校验');
    return this.cache;
  }

  private write(projects: GitAppProject[]): void {
    writeLocalJson(this.filePath, projects);
    this.cache = projects;
  }
}

function isProjectRecord(value: unknown): value is GitAppProject {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id || typeof item.name !== 'string' || typeof item.createdAt !== 'string' || typeof item.lastOpenedAt !== 'string') return false;
  if (item.ssh === undefined) return typeof item.localPath === 'string' && isAbsolute(item.localPath) && !item.localPath.includes('\0');
  if (!item.ssh || typeof item.ssh !== 'object' || item.localPath !== undefined) return false;
  const ssh = item.ssh as Partial<SshWorkspaceLocation>;
  return isSshWorkspaceHost(ssh.host) && isSshWorkspacePath(ssh.path);
}

function requireProjectName(name: string) {
  if (!name || name.length > 120) throw projectError('ASTRAGIT_PROJECT_NAME_INVALID', '项目名称无效。');
}

function createProjectRecord(name: string, now: string): ProjectRecord {
  return { id: `astragit_${randomUUID()}`, name, createdAt: now, lastOpenedAt: now };
}

export function canonicalProjectPath(value: string): string {
  const path = resolve(value);
  try { return realpathSync.native(path); } catch { return path; }
}

export function projectError(code: string, message: string): Error & { statusCode: number; code: string } {
  return Object.assign(new Error(message), { statusCode: 400, code });
}
