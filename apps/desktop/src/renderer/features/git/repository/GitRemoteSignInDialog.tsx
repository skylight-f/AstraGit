import { useState } from 'react';
import type { DashboardClient, GitRemoteSignInInput } from '../../../api/apiClient.js';
import { VisibleApplicationError } from '../../../ui/ApplicationErrorDialog.js';
import { Button } from '../../../ui/Button.js';
import { CheckboxField, Select, TextInput } from '../../../ui/FormControls.js';
import { FormDialog } from '../../../ui/FormDialog.js';

export type GitRemoteSignInTarget = Pick<GitRemoteSignInInput, 'remote' | 'url' | 'direction'> & { repositoryId: string; repositoryName: string };

export function GitRemoteSignInButton({ url, sessionCredentialUrls, disabled, zh, onSignIn }: {
  url: string;
  sessionCredentialUrls?: string[];
  disabled: boolean;
  zh: boolean;
  onSignIn?: () => void;
}) {
  if (!onSignIn || !/^https?:\/\//iu.test(url)) return null;
  const signedIn = sessionCredentialUrls?.includes(url);
  const label = signedIn ? (zh ? '更换 Git 凭据…' : 'Change Git credentials…') : (zh ? '登录 Git 远端…' : 'Sign in to Git remote…');
  return <div>
    <Button size="compact" variant="ghost" disabled={disabled} onClick={onSignIn}>{label}</Button>
    {signedIn ? <small role="status">{zh ? '将使用本次 SSH 会话的 Git 凭据' : 'Uses Git credentials from this SSH session'}</small> : null}
  </div>;
}

export function GitRemoteSignInDialog({ client, projectId, sshHost, target, zh, onClose, onSignedIn }: {
  client: Pick<DashboardClient, 'signInGitRemote'>;
  projectId: string;
  sshHost: string;
  target: GitRemoteSignInTarget;
  zh: boolean;
  onClose(): void;
  onSignedIn(): void;
}) {
  const [source, setSource] = useState<'local' | 'manual'>('local');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [allowHttp, setAllowHttp] = useState(false);
  const [reuseForGitService, setReuseForGitService] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const http = /^http:\/\//iu.test(target.url);
  const valid = (!http || allowHttp) && (source === 'local' || Boolean(username.trim() && password));
  const text = (cn: string, en: string) => zh ? cn : en;

  async function signIn() {
    if (busy || !valid) return;
    const request = { remote: target.remote, url: target.url, direction: target.direction, allowHttp, reuseForGitService };
    const input: GitRemoteSignInInput = source === 'local' ? { ...request, source } : { ...request, source, username: username.trim(), password };
    setPassword('');
    setError(null);
    setBusy(true);
    try {
      await client.signInGitRemote(projectId, target.repositoryId, input);
      onSignedIn();
    } catch (reason) { setError(reason); }
    finally { setBusy(false); }
  }

  return <FormDialog
    title={text('登录 Git 远端', 'Sign in to Git remote')}
    description={text(`${target.repositoryName} · ${target.remote} · ${sshHost}。凭据用于当前 SSH 工作区会话。`, `${target.repositoryName} · ${target.remote} · ${sshHost}. Credentials are used for the current SSH workspace session.`)}
    zh={zh}
    busy={busy}
    submitLabel={text('验证并登录', 'Verify and sign in')}
    submitDisabled={!valid}
    onClose={onClose}
    onSubmit={event => { event.preventDefault(); void signIn(); }}
  >
    <label>{text('Git 远端地址', 'Git remote URL')}<TextInput readOnly value={target.url} /></label>
    <label>{text('凭据来源', 'Credential source')}
      <Select ariaLabel={text('凭据来源', 'Credential source')} value={source} disabled={busy}
        options={[
          { value: 'local', label: text('使用本机 Git 凭据', 'Use local Git credentials') },
          { value: 'manual', label: text('手动输入', 'Enter credentials manually') },
        ]}
        onChange={value => { setSource(value === 'manual' ? 'manual' : 'local'); setPassword(''); setError(null); }} />
    </label>
    {source === 'local' ? <p className="zeus-form-description">
      {text('从本机 Git 凭据助手读取该地址的凭据，通过 SSH 提供给开发机。', 'Read credentials for this address from the local Git credential helper and send them to the development machine over SSH.')}
    </p> : <>
      <label>{text('Git 用户名', 'Git username')}
        <TextInput autoComplete="off" spellCheck={false} required maxLength={256}
          value={username} onChange={event => { setUsername(event.target.value); setError(null); }} />
      </label>
      <label>{text('Git 密码或访问令牌', 'Git password or access token')}
        <TextInput type="password" autoComplete="off" required maxLength={4096}
          value={password} onChange={event => { setPassword(event.target.value); setError(null); }} />
      </label>
    </>}
    <CheckboxField checked={reuseForGitService} onChange={event => setReuseForGitService(event.target.checked)}>
      {text('供此 SSH 工作区中同一 Git 服务的仓库使用', 'Reuse for repositories on the same Git service in this SSH workspace')}
    </CheckboxField>
    {http ? <CheckboxField checked={allowHttp} onChange={event => setAllowHttp(event.target.checked)}>
      {text('允许开发机通过此未加密的 HTTP 地址发送凭据', 'Allow the development machine to send credentials to this unencrypted HTTP address')}
    </CheckboxField> : null}
    {error ? <div role="alert"><VisibleApplicationError error={error} language={zh ? 'zh-CN' : 'en'} /></div> : null}
  </FormDialog>;
}
