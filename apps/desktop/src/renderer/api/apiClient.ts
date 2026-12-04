/**
 * 独立应用 Renderer 公共类型入口：只暴露 Git 工作台所需契约。
 * 不引入会话、任务、数字团队等 Zeus 全站类型。
 */
export type * from '../features/git/api/gitContracts.js';

interface ProjectMetadata {
  id: string;
  name: string;
  description?: string | null;
  note?: string | null;
  createdAt?: string;
  lastOpenedAt?: string;
}

export type ProjectRecord = ProjectMetadata & ({ localPath: string; ssh?: never } | { ssh: SshWorkspaceLocation; localPath?: never });
export type GitAppProject = ProjectRecord & { createdAt: string; lastOpenedAt: string };

export function projectAddress(project: ProjectRecord): string {
  return project.ssh ? sshWorkspaceAddress(project.ssh) : project.localPath;
}

export type ModelTemplateId = 'custom' | 'deepseek' | 'bailian' | 'kimi' | 'zai';
export type ModelConnectionModel = ConfiguredModelDefinition;

export interface ModelConnection {
  id: string;
  name: string;
  templateId: ModelTemplateId;
  baseUrl: string;
  modelsPath: string;
  protocolFamily?: ModelConnectionModel['protocolFamily'];
  enabled: boolean;
  apiKeyConfigured: boolean;
  pricingUrl?: string;
  models: ModelConnectionModel[];
}

export interface SaveModelConnection {
  name: string;
  templateId: ModelTemplateId;
  baseUrl: string;
  modelsPath?: string;
  protocolFamily?: ModelConnectionModel['protocolFamily'];
  enabled?: boolean;
  apiKey?: string;
  allowInsecureHttp?: boolean;
  models?: ModelConnection['models'];
}

export interface CodexAccount {
  code?: string;
  available: boolean;
  signedIn: boolean;
  requiresOpenaiAuth?: boolean;
  message?: string;
  codexHome?: string;
  models?: GitCommitModelOption[];
}

export interface CodexLogin {
  generationId: string;
  loginId: string;
  authUrl: string;
}

import type { GitApiClient, GitCommitModelOption } from '../features/git/api/gitApiClient.js';
import type { ConfiguredModelDefinition } from '@astragit/ai-runtime';
import { sshWorkspaceAddress, type ConnectSshWorkspaceInput, type ProjectDirectoryScan, type SshWorkspaceLocation } from '@astragit/shared';
import type { GitFileIntent, GitFileLocation } from '@astragit/git-core';

/** 工作台所需 DashboardClient 能力子集；独立应用不组合全站 client。 */
export interface DashboardClient extends GitApiClient {
  startRepositorySetup(input: import('@astragit/shared').RepositorySetupInput): Promise<import('@astragit/shared').RepositorySetupJob>;
  loadRepositorySetup(id: string): Promise<import('@astragit/shared').RepositorySetupJob>;
  loadRepositorySetups(): Promise<import('@astragit/shared').RepositorySetupJob[]>;
  cancelRepositorySetup(id: string): Promise<import('@astragit/shared').RepositorySetupJob>;
  loadCommitUsage(): Promise<import('@astragit/shared').CommitUsageRow[]>;
  loadProjects(): Promise<GitAppProject[]>;
  createProject(input: { name?: string; localPath: string }): Promise<GitAppProject>;
  connectSshWorkspace(input: ConnectSshWorkspaceInput): Promise<GitAppProject>;
  loadSshWorkspaceFileLocation(projectId: string, repositoryId: string, path: string, intent: GitFileIntent | 'edit-ignore-rule'): Promise<GitFileLocation>;
  scanProjectDirectory(root: string, signal: AbortSignal): Promise<ProjectDirectoryScan>;
  importProjects(root: string, paths: string[]): Promise<{ added: number }>;
  removeProject(projectId: string): Promise<{ ok: boolean }>;
  touchProject(projectId: string): Promise<GitAppProject>;
  loadModelConnectionTemplates(): Promise<Record<Exclude<ModelTemplateId, 'custom'>, { name: string; baseUrl: string; modelsPath: string }>>;
  loadModelConnections(): Promise<ModelConnection[]>;
  createModelConnection(input: SaveModelConnection): Promise<ModelConnection>;
  updateModelConnection(id: string, input: SaveModelConnection): Promise<ModelConnection>;
  removeModelConnection(id: string): Promise<{ ok: boolean }>;
  testModelConnection(id: string): Promise<{ ok: boolean; message: string; discoveredModelCount: number | null }>;
  refreshModelConnectionModels(id: string): Promise<{ connection: ModelConnection; addedModelIds: string[] }>;
  addManualModel(id: string, model: string | { modelId: string; displayName: string; enabled: boolean }): Promise<ModelConnection>;
  loadCodexAccount(): Promise<CodexAccount>;
  refreshCodexModels(): Promise<CodexAccount>;
  startCodexLogin(): Promise<CodexLogin>;
  loadCodexLoginStatus(login: CodexLogin): Promise<{ status: 'pending' | 'succeeded' | 'failed'; error: string | null }>;
}

export { AstraGitApiError, isLikelyLocalServerConnectionError } from './localApiTransport.js';
