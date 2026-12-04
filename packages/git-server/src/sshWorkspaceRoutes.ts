import { resolveSshWorkspaceLocation, type GitFileLocation } from '@astragit/git-core';
import { isSshWorkspaceHost, isSshWorkspacePassword, isSshWorkspacePath, sshWorkspaceAddress } from '@astragit/shared';
import type { FastifyInstance, FastifyReply } from 'fastify';
import { parseGitRemoteSignInTarget } from './gitHttpCredentials.js';
import { readLocalGitCredential } from './localGitCredentials.js';
import { projectError, type ProjectStore } from './projectStore.js';
import { SshPasswordSessions } from './sshPasswordSessions.js';
import { SshWorkbenchConnections } from './sshWorkbenchConnection.js';
import { sshProjectGitRequest, type SshWorkbenchResponse } from './sshWorkbenchProtocol.js';

export function registerSshWorkspaceRoutes(server: FastifyInstance, projects: ProjectStore, sendError: (reply: FastifyReply, error: unknown) => unknown) {
  const sessions = new SshPasswordSessions();
  const workbenches = new SshWorkbenchConnections(host => sessions.socketFor(host));
  const opening = new Set<string>();
  const closing = new AbortController();
  server.addHook('preClose', async () => { closing.abort(); });
  server.addHook('onClose', async () => {
    await workbenches.close();
    await sessions.close();
  });

  server.addHook('preHandler', async (request, reply) => {
    const projectId = (request.params as { projectId?: string } | undefined)?.projectId;
    if (!projectId || !sshProjectGitRequest(request.url, projectId)) return;
    const project = projects.getById(projectId);
    if (!project?.ssh) return;
    return read(reply, async signal => {
      const response = await workbenches.call<SshWorkbenchResponse>(project, {
        kind: 'http', method: request.method, url: request.url, body: request.body,
      }, signal);
      if (response.contentType) reply.type(response.contentType);
      return reply.code(response.status).send(response.body);
    });
  });

  async function read<T>(reply: FastifyReply, run: (signal: AbortSignal) => Promise<T>) {
    const controller = new AbortController();
    const abort = () => controller.abort();
    reply.raw.once('close', abort);
    try { return await run(AbortSignal.any([controller.signal, closing.signal])); }
    catch (error) { if (!controller.signal.aborted) return sendError(reply, error); }
    finally { reply.raw.removeListener('close', abort); }
  }

  server.post<{ Body: { host?: unknown; path?: unknown; name?: unknown; password?: unknown; projectId?: unknown } }>('/api/projects/ssh', async (request, reply) =>
    read(reply, async signal => {
      const { host, path, name, password, projectId } = request.body ?? {};
      delete request.body?.password;
      if (!isSshWorkspaceHost(host)) throw projectError('ASTRAGIT_SSH_WORKSPACE_HOST_INVALID', '请输入有效的 SSH 主机或主机别名。');
      if (!isSshWorkspacePath(path)) throw projectError('ASTRAGIT_SSH_WORKSPACE_PATH_INVALID', '请输入开发机上的绝对目录路径。');
      if (name !== undefined && (typeof name !== 'string' || name.trim().length > 120)) throw projectError('ASTRAGIT_PROJECT_NAME_INVALID', '项目名称无效。');
      if (projectId !== undefined) {
        const saved = typeof projectId === 'string' ? projects.getById(projectId)?.ssh : undefined;
        if (saved?.host !== host || saved.path !== path) throw projectError('ASTRAGIT_SSH_WORKSPACE_NOT_FOUND', '该 SSH 工作区的连接信息已变化，请重新打开项目。');
      }
      if (password !== undefined) {
        if (!isSshWorkspacePassword(password)) throw projectError('ASTRAGIT_SSH_WORKSPACE_PASSWORD_INVALID', '请输入有效的 SSH 密码。');
        await sessions.login(host, password, signal);
      }
      const location = await resolveSshWorkspaceLocation({ host, path }, sessions.socketFor(host), signal);
      signal.throwIfAborted();
      if (projectId !== undefined && location.path !== path) throw projectError('ASTRAGIT_SSH_WORKSPACE_MOVED', '远程目录指向已变化，请核对项目路径。');
      const address = sshWorkspaceAddress(location);
      if (opening.has(address)) throw projectError('ASTRAGIT_SSH_WORKSPACE_BUSY', '该 SSH 工作区正在连接，请稍候。');
      opening.add(address);
      let preparedId: string | undefined;
      try {
        const project = await projects.createSsh(location, name ?? '', async candidate => {
          preparedId = candidate.id;
          await workbenches.closeProject(candidate.id);
          await workbenches.prepare(candidate, signal);
          signal.throwIfAborted();
        });
        return reply.code(201).send(project);
      } catch (error) {
        if (preparedId) await workbenches.closeProject(preparedId);
        throw error;
      } finally { opening.delete(address); }
    }),
  );

  const base = '/api/projects/:projectId/ssh-git';
  server.post<{ Params: { projectId: string; repositoryId: string }; Body: Record<string, unknown> }>(`${base}/repositories/:repositoryId/remote-sign-in`, { bodyLimit: 24 * 1024 }, async (request, reply) =>
    read(reply, async signal => {
      const { projectId, repositoryId } = request.params;
      const project = projects.getById(projectId);
      if (!project?.ssh) throw projectError('ASTRAGIT_SSH_WORKSPACE_NOT_FOUND', '该 SSH 工作区已不在项目列表中。');
      const target = parseGitRemoteSignInTarget(request.body ?? {});
      await workbenches.prepare(project, signal);
      const credential = await readLocalGitCredential(target.url, signal);
      const response = await workbenches.call<SshWorkbenchResponse>(project, {
        kind: 'http', method: 'POST',
        url: `/api/projects/${encodeURIComponent(projectId)}/git/workbench/repositories/${encodeURIComponent(repositoryId)}/remote-sign-in`,
        body: { ...target, ...credential },
      }, signal);
      if (response.contentType) reply.type(response.contentType);
      return reply.code(response.status).send(response.body);
    }),
  );
  server.get<{ Params: { projectId: string }; Querystring: { repositoryId?: string; path?: string; intent?: string } }>(`${base}/file-location`, async (request, reply) =>
    read(reply, signal => {
      const project = projects.getById(request.params.projectId);
      if (!project?.ssh) throw projectError('ASTRAGIT_SSH_WORKSPACE_NOT_FOUND', '该 SSH 工作区已不在项目列表中。');
      const { repositoryId, path, intent } = request.query;
      if (typeof repositoryId !== 'string' || typeof path !== 'string' || (intent !== 'open' && intent !== 'reveal' && intent !== 'edit-ignore-rule')) {
        throw projectError('ASTRAGIT_GIT_FILE_ACTION_INVALID', '文件操作请求无效。');
      }
      return workbenches.call<GitFileLocation>(project, { kind: 'file', repositoryId, path, intent }, signal);
    }),
  );
  return workbenches;
}
