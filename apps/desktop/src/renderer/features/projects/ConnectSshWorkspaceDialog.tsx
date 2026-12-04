import { useEffect, useRef, useState } from 'react';
import { isSshWorkspaceHost, isSshWorkspacePassword, isSshWorkspacePath, type SshWorkspaceLocation } from '@astragit/shared';
import { AstraGitApiError, type DashboardClient, type GitAppProject } from '../../api/apiClient.js';
import { FormDialog } from '../../ui/FormDialog.js';
import { Select, TextInput } from '../../ui/FormControls.js';
import { VisibleApplicationError } from '../../ui/ApplicationErrorDialog.js';

export function ConnectSshWorkspaceDialog({ client, zh, reconnect, onConnected, onClose }: {
  client: DashboardClient;
  zh: boolean;
  reconnect?: SshWorkspaceLocation & { projectId: string };
  onConnected(project: GitAppProject): void;
  onClose(): void;
}) {
  const [host, setHost] = useState(reconnect?.host ?? '');
  const [path, setPath] = useState(reconnect?.path ?? '');
  const [name, setName] = useState('');
  const [usePassword, setUsePassword] = useState(Boolean(reconnect));
  const [password, setPassword] = useState('');
  const passwordInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const hostValid = isSshWorkspaceHost(host.trim());
  const pathValid = isSshWorkspacePath(path);
  const inputValid = hostValid && pathValid && (!usePassword || isSshWorkspacePassword(password));
  const text = (cn: string, en: string) => zh ? cn : en;

  useEffect(() => { if (usePassword && !busy) passwordInput.current?.focus(); }, [usePassword, busy]);

  async function connect() {
    if (busy || !inputValid) return;
    const input = { host: host.trim(), path, name, ...(reconnect ? { projectId: reconnect.projectId } : {}), ...(usePassword ? { password } : {}) };
    setPassword('');
    setBusy(true);
    setError(null);
    try { onConnected(await client.connectSshWorkspace(input)); }
    catch (reason) {
      if (reason instanceof AstraGitApiError && reason.error === 'ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED') setUsePassword(true);
      setError(reason);
    }
    finally { setBusy(false); }
  }

  return <FormDialog
    title={reconnect ? text('重新登录 SSH', 'Sign in to SSH') : text('连接 SSH 工作区', 'Connect SSH workspace')}
    description={reconnect
      ? text('登录开发机后，AstraGit 会重新读取这个工作区。', 'AstraGit will reload this workspace after signing in to the development machine.')
      : text('输入开发机上的 Git 仓库根目录。首次打开时，AstraGit 会通过 SSH 准备工作台，开发机需在 SSH 会话中提供 Git 和 Node.js 22.14 或更新版本。', 'Enter the Git repository root on the development machine. AstraGit prepares its workbench over SSH on first use. The SSH session needs Git and Node.js 22.14 or later.')}
    zh={zh}
    busy={busy}
    submitLabel={reconnect ? text('登录并打开', 'Sign in and open') : text('连接并打开', 'Connect and open')}
    submitDisabled={!inputValid}
    onClose={onClose}
    onSubmit={event => { event.preventDefault(); void connect(); }}
  >
    <label>{text('SSH 主机', 'SSH host')}
      <TextInput data-modal-initial-focus={reconnect ? undefined : true} readOnly={Boolean(reconnect)} required value={host} maxLength={255} placeholder="dev-box" autoCapitalize="none" spellCheck={false}
        onChange={event => { setHost(event.target.value); setError(null); setPassword(''); }}
        aria-invalid={Boolean(host.trim()) && !hostValid} />
    </label>
    {host.trim() && !hostValid ? <small role="alert">{text('请输入主机别名或用户名@主机。', 'Enter a host alias or user@host.')}</small> : null}
    <label>{text('远程仓库路径', 'Remote repository path')}
      <TextInput readOnly={Boolean(reconnect)} required value={path} maxLength={4096} placeholder={text('D:\\项目\\仓库 或 /home/dev/project', 'D:\\work\\repo or /home/dev/project')} autoCapitalize="none" spellCheck={false}
        onChange={event => { setPath(event.target.value); setError(null); }}
        aria-invalid={Boolean(path) && !pathValid} />
    </label>
    {path && !pathValid ? <small role="alert">{text('请输入绝对路径，例如 D:\\work\\repo 或 /home/dev/repo。', 'Enter an absolute path such as D:\\work\\repo or /home/dev/repo.')}</small> : null}
    {!reconnect ? <label>{text('项目名称（可选）', 'Project name (optional)')}
      <TextInput value={name} maxLength={120} onChange={event => setName(event.target.value)} />
    </label> : null}
    <label>{text('认证方式', 'Authentication')}
      <Select ariaLabel={text('认证方式', 'Authentication')} value={usePassword ? 'password' : 'system'} disabled={busy}
        options={[
          { value: 'system', label: text('本机 SSH 配置', 'Local SSH configuration') },
          { value: 'password', label: text('SSH 密码', 'SSH password') },
        ]}
        onChange={value => { setUsePassword(value === 'password'); setPassword(''); setError(null); }} />
    </label>
    {usePassword ? <label>{text('开发机 SSH 密码', 'Development machine SSH password')}
      <TextInput ref={passwordInput} data-modal-initial-focus={reconnect ? true : undefined} type="password" autoComplete="off"
        required value={password} maxLength={1024} onChange={event => { setPassword(event.target.value); setError(null); }} />
      <small>{text('密码只用于登录当前 SSH 会话。', 'The password is used only to establish this SSH session.')}</small>
    </label> : null}
    {busy ? <small role="status">{text('正在连接开发机并启动工作台…', 'Connecting and starting the workbench…')}</small> : null}
    {error ? <div role="alert"><VisibleApplicationError error={error} language={zh ? 'zh-CN' : 'en'} /></div> : null}
  </FormDialog>;
}
