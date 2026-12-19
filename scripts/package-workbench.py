"""将固定提交的 Git 服务与桌面文件助手打成宿主构建依赖，不随插件下载执行。"""
import io
import json
import posixpath
import re
import subprocess
import hashlib
import tarfile
from pathlib import Path

source = Path(__file__).resolve().parents[1]


def run(*args):
    return subprocess.check_output(args, cwd=source, text=True).strip()


if run("git", "status", "--porcelain"):
    raise ValueError("需要干净的发行提交")
version = json.loads((source / "package.json").read_text())["version"] + "-host.1"
subprocess.run(["pnpm", "-r", "--filter", "./packages/**", "build"], cwd=source, check=True)
subprocess.run(["pnpm", "--filter", "@astragit/desktop", "exec", "tsc", "-p", "tsconfig.main.json", "--declaration", "--declarationMap", "false"], cwd=source, check=True)
output = source / "release"
output.mkdir(exist_ok=True)
plugin = source / "apps/plugin"
bundle = {
    "sourceCommit": run("git", "rev-parse", "HEAD"),
    "manifest": json.loads((plugin / ".codex-plugin/plugin.json").read_text()),
    "files": {name: (plugin / "dist" / name).read_text() for name in ("index.html", "plugin.js", "plugin.css")},
}
if bundle["manifest"]["version"] != json.loads((plugin / "package.json").read_text())["version"]:
    raise ValueError("插件版本不一致")
# 按实际后端内容比较，忽略发行提交、版本和压缩时间。
digest = hashlib.sha256()

with tarfile.open(output / f"workbench-host-{version}.tgz", "w:gz") as archive:
    def add(path, data, mode=0o644):
        digest.update(json.dumps([path, mode, len(data)]).encode())
        digest.update(data)
        info = tarfile.TarInfo("package/" + path)
        info.size = len(data)
        info.mode = mode
        archive.addfile(info, io.BytesIO(data))

    manifest = {
        "name": "@astragit/workbench-host", "version": version, "type": "module",
        "main": "index.js", "types": "index.d.ts", "license": "Apache-2.0",
        "gitHead": run("git", "rev-parse", "HEAD"), "dependencies": {},
    }
    modules = ["git-server", "git-core", "storage", "shared", "ai-runtime"]
    helpers = ["archiveFileAccess", "patchFileAccess", "repositoryFileLauncher"]
    files = []
    for name in modules:
        root = source / "packages" / name
        for dep, spec in json.loads((root / "package.json").read_text())["dependencies"].items():
            if not dep.startswith("@astragit/"):
                manifest["dependencies"][dep] = spec
        files.extend((root / "dist").rglob("*"))
    for name in helpers:
        files.extend((source / "apps/desktop/dist/main").glob(name + ".*"))
    for file in sorted(files):
        if not file.is_file() or not file.name.endswith((".js", ".d.ts", ".json")):
            continue
        path = file.relative_to(source).as_posix()
        def relative(match):
            target = "packages/" + match[1] + "/dist/index.js"
            return "./" + posixpath.relpath(target, posixpath.dirname(path))
        text = re.sub(r"@astragit/(shared|git-core|ai-runtime|storage)(?=['\"])", relative, file.read_text())
        add(path, text.encode())
    exports = ["packages/git-server/dist/index"] + ["apps/desktop/dist/main/" + name for name in helpers]
    for ext in ("js", "d.ts"):
        add("index." + ext, "".join(f"export * from './{file}.js';\n" for file in exports).encode())
    for file in (source / "vendor/git-flow-avh").iterdir():
        add("vendor/git-flow-avh/" + file.name, file.read_bytes(), file.stat().st_mode & 0o777)
    add("LICENSE", (source / "LICENSE").read_bytes())
    digest.update(json.dumps(manifest["dependencies"], sort_keys=True).encode())
    bundle["hostDigest"] = digest.hexdigest()
    add("package.json", json.dumps(manifest).encode())
(output / "workbench-plugin.json").write_text(json.dumps(bundle, ensure_ascii=False, separators=(",", ":")))
