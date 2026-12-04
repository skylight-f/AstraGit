export interface SshWorkspaceLocation {
  host: string;
  path: string;
}

export interface ConnectSshWorkspaceInput extends SshWorkspaceLocation {
  name?: string;
  password?: string;
  projectId?: string;
}

/** An OpenSSH Host alias or a host with an optional login name. */
export function isSshWorkspaceHost(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 255
    && /^(?:[A-Za-z0-9_][A-Za-z0-9_.-]*@)?[A-Za-z0-9_][A-Za-z0-9_.-]*$/u.test(value);
}

export function isSshWorkspacePath(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 4096
    && !/[\0\r\n]/u.test(value) && (value.startsWith('/') || isSshWindowsWorkspacePath(value));
}

export function isSshWindowsWorkspacePath(path: string): boolean {
  return /^[A-Za-z]:[\\/]/u.test(path);
}

export function isSshWorkspacePassword(value: unknown): value is string {
  if (typeof value !== 'string' || !value || new TextEncoder().encode(value).length > 1024) return false;
  return Array.from(value).every(character => {
    const code = character.charCodeAt(0);
    return code >= 32 && code !== 127;
  });
}

export function sshWorkspaceAddress({ host, path }: SshWorkspaceLocation): string {
  return `${host}:${path}`;
}
