// Start the Git for Windows Bash wrapper from either Windows OpenSSH shell.
// Keep the Git protocol byte-for-byte when the login shell passes output as text.
const bootstrap = String.raw`
$ErrorActionPreference = 'Stop'
$source = [Convert]::FromBase64String(($input | ForEach-Object { [string]$_ }) -join '')
$git = Get-Command git.exe -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
$roots = @()
if ($git) {
  $directory = (Get-Item -LiteralPath $git.Source).Directory
  for ($depth = 0; $directory -and $depth -lt 3; $depth++) {
    $roots += $directory.FullName
    $directory = $directory.Parent
  }
}
$roots += (Get-ItemProperty -LiteralPath 'HKCU:\Software\GitForWindows' -ErrorAction SilentlyContinue).InstallPath
$roots += (Get-ItemProperty -LiteralPath 'HKLM:\Software\GitForWindows' -ErrorAction SilentlyContinue).InstallPath
foreach ($base in @($env:ProgramFiles, [Environment]::GetEnvironmentVariable('ProgramFiles(x86)'))) {
  if ($base) { $roots += [IO.Path]::Combine($base, 'Git') }
}
if ($env:LOCALAPPDATA) { $roots += [IO.Path]::Combine($env:LOCALAPPDATA, 'Programs\Git') }

$bash = $null
foreach ($root in $roots) {
  if (!$root) { continue }
  $candidate = [IO.Path]::Combine($root, 'bin\bash.exe')
  if ([IO.File]::Exists($candidate)) { $bash = $candidate; break }
}
if (!$bash) {
  [Console]::WriteLine('AstraGit SSH exit 88')
  exit 88
}

$info = New-Object System.Diagnostics.ProcessStartInfo
$info.FileName = $bash
$info.Arguments = '--noprofile --norc -s'
$info.UseShellExecute = $false
$info.CreateNoWindow = $true
$info.RedirectStandardInput = $true
$info.RedirectStandardOutput = $true
$info.RedirectStandardError = $true
$info.EnvironmentVariables.Remove('BASH_ENV')
$child = [Diagnostics.Process]::Start($info)
$stderr = $child.StandardError.BaseStream.CopyToAsync([Console]::OpenStandardError())
$stdin = $child.StandardInput.BaseStream
try { $stdin.Write($source, 0, $source.Length) }
catch [IO.IOException] { }
finally { $stdin.Close() }

$buffer = New-Object byte[] 8192
$stdout = $child.StandardOutput.BaseStream
while (($length = $stdout.Read($buffer, 0, $buffer.Length)) -gt 0) {
  [Console]::WriteLine('AstraGit SSH data ' + [Convert]::ToBase64String($buffer, 0, $length))
}
[void]$stderr.GetAwaiter().GetResult()
$child.WaitForExit()
$code = $child.ExitCode
[Console]::WriteLine('AstraGit SSH exit ' + $code)
exit $code
`.trim();

export const windowsSshShell = [
  'powershell.exe', '-NoLogo', '-NoProfile', '-NonInteractive', '-InputFormat', 'Text', '-OutputFormat', 'Text',
  '-EncodedCommand', Buffer.from(bootstrap, 'utf16le').toString('base64'),
];

export function readWindowsSshReply(output: Buffer): { output: Buffer; exitCode?: number } {
  const chunks: Buffer[] = [];
  let exitCode: number | undefined;
  for (const line of output.toString('utf8').split(/\r?\n/u)) {
    const data = /^AstraGit SSH data ([A-Za-z0-9+/]+={0,2})$/u.exec(line);
    if (data) chunks.push(Buffer.from(data[1], 'base64'));
    const exit = /^AstraGit SSH exit (-?\d+)$/u.exec(line);
    if (exit) exitCode = Number(exit[1]);
  }
  return { output: Buffer.concat(chunks), exitCode };
}
