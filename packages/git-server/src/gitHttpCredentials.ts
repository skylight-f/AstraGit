import { randomBytes } from 'node:crypto';
import { createServer, type Socket } from 'node:net';
import { once } from 'node:events';
import { projectError } from './projectStore.js';

export interface GitHttpCredential {
  url: string;
  username: string;
  password: string;
  reuseForGitService?: boolean;
}

export function isGitCredentialField(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength
    && !Array.from(value).some(character => character < ' ' || character === '\u007f');
}

export function gitHttpCredentialTarget(address: string) {
  try {
    const url = new URL(address);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) return null;
    const path = decodeURIComponent(url.pathname).replace(/^\/+|\/+$/gu, '');
    if (!isGitCredentialField(path, 4096)) return null;
    return { origin: url.origin, protocol: url.protocol.slice(0, -1), host: url.host, path };
  } catch { return null; }
}

export function parseGitRemoteSignInTarget(input: Record<string, unknown>): {
  remote: string;
  direction: 'fetch' | 'push';
  url: string;
  allowHttp: boolean;
  reuseForGitService: boolean;
} {
  const { remote, direction, url, allowHttp, reuseForGitService } = input;
  if (!isGitCredentialField(remote, 1024) || (direction !== 'fetch' && direction !== 'push') || !isGitCredentialField(url, 4096)) {
    throw projectError('ASTRAGIT_GIT_REMOTE_SIGN_IN_INVALID', '请选择要登录的 Git 远端。');
  }
  const target = gitHttpCredentialTarget(url);
  if (!target) throw projectError('ASTRAGIT_GIT_REMOTE_SIGN_IN_INVALID', '请输入有效的 HTTP 或 HTTPS Git 远端地址。');
  if (target.protocol === 'http' && allowHttp !== true) throw projectError('ASTRAGIT_GIT_REMOTE_SIGN_IN_HTTP', '此远端使用未加密的 HTTP，请确认该地址和传输方式。');
  return { remote, direction, url, allowHttp: allowHttp === true, reuseForGitService: reuseForGitService === true };
}

export function hasGitHttpCredential(address: string, credentials: readonly GitHttpCredential[]): boolean {
  const target = gitHttpCredentialTarget(address);
  if (!target) return false;
  return credentials.some(credential => credential.reuseForGitService
    ? gitHttpCredentialTarget(credential.url)?.origin === target.origin
    : credential.url === address);
}

export function redactGitHttpCredentialSecrets(output: string, credentials: readonly GitHttpCredential[]): string {
  for (const { username, password } of credentials) {
    output = output.replaceAll(Buffer.from(`${username}:${password}`).toString('base64'), '[已隐藏]').replaceAll(password, '[已隐藏]');
  }
  return output;
}

// Git supplies the actual protocol, host (including port), and path. Sharing
// across repository paths requires explicit consent for this Git service.
function credentialResponse(request: string, credentials: readonly GitHttpCredential[]): string {
  const fields = new Map(request.split(/\r?\n/u).flatMap(line => {
    const equals = line.indexOf('=');
    return equals > 0 ? [[line.slice(0, equals), line.slice(equals + 1)] as const] : [];
  }));
  const protocol = fields.get('protocol');
  const host = fields.get('host');
  if (!host || !/^[^/@?#\s]+$/u.test(host)) return '';
  for (const credential of credentials) {
    const target = gitHttpCredentialTarget(credential.url);
    if (!target || target.protocol !== protocol || (!credential.reuseForGitService && target.path !== fields.get('path'))) continue;
    if (new URL(`${protocol}://${host}`).host !== target.host) continue;
    const requestedUser = fields.get('username');
    if (requestedUser && requestedUser !== credential.username) continue;
    return `username=${credential.username}\npassword=${credential.password}\n\n`;
  }
  return '';
}

const gitCredentialHelper = `!f() {
  if [ "$1" = get ]; then
    "$ASTRAGIT_GIT_CREDENTIAL_NODE" -e '
      const socket = require("node:net").connect(Number(process.env.ASTRAGIT_GIT_CREDENTIAL_PORT), "127.0.0.1");
      socket.on("error", () => { process.exitCode = 1; });
      socket.setTimeout(5000, () => socket.destroy());
      socket.end(process.env.ASTRAGIT_GIT_CREDENTIAL_TOKEN + "\\n" + require("node:fs").readFileSync(0, "utf8"));
      socket.pipe(process.stdout);
    '
  fi
}; f`;

/** Serve credentials only to the Git helper for this operation. Secrets stay out of argv and child environments. */
export async function withGitHttpCredentials<T>(credentials: readonly GitHttpCredential[], run: (env?: NodeJS.ProcessEnv) => Promise<T>): Promise<T> {
  if (!credentials.length) return run();
  const token = randomBytes(32).toString('hex');
  const sockets = new Set<Socket>();
  const server = createServer({ allowHalfOpen: true }, socket => {
    sockets.add(socket);
    socket.on('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setTimeout(5000, () => socket.destroy());
    socket.setEncoding('utf8');
    let request = '';
    socket.on('data', chunk => {
      request += chunk;
      if (request.length > 32_768) socket.destroy();
    });
    socket.on('end', () => {
      const boundary = request.indexOf('\n');
      if (boundary < 0 || request.slice(0, boundary) !== token) return socket.end();
      try { socket.end(credentialResponse(request.slice(boundary + 1), credentials)); }
      catch { socket.end(); }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Git credential helper could not start.');
    const env: NodeJS.ProcessEnv = {
      ASTRAGIT_GIT_CREDENTIAL_NODE: process.execPath.replaceAll('\\', '/'),
      ASTRAGIT_GIT_CREDENTIAL_PORT: String(address.port),
      ASTRAGIT_GIT_CREDENTIAL_TOKEN: token,
      GIT_TERMINAL_PROMPT: '0',
      GIT_TRACE_REDACT: '1',
      GIT_TRACE_CURL: '0',
      GIT_CURL_VERBOSE: undefined,
    };
    const inheritedCount = Number(process.env.GIT_CONFIG_COUNT ?? 0);
    let count = Number.isSafeInteger(inheritedCount) && inheritedCount >= 0 ? inheritedCount : 0;
    for (const credential of credentials) {
      const scope = credential.reuseForGitService ? new URL(credential.url).origin : credential.url;
      const entries: Array<[string, string]> = [
        [`credential.${scope}.helper`, ''],
        [`credential.${scope}.useHttpPath`, 'true'],
        [`credential.${scope}.helper`, gitCredentialHelper],
        [`http.${scope}.followRedirects`, 'false'],
      ];
      for (const [key, value] of entries) {
        env[`GIT_CONFIG_KEY_${count}`] = key;
        env[`GIT_CONFIG_VALUE_${count}`] = value;
        count += 1;
      }
    }
    env.GIT_CONFIG_COUNT = String(count);
    return await run(env);
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
}
