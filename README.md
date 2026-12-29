# AstraGit

独立的本地 Git 桌面工作台，提供项目列表、变更与历史、Git 操作和 AI 提交说明。部分代码源自 Zeus；源码、依赖、构建和用户数据均由 AstraGit 自己管理。

## 当前状态

- 七个本地包：`desktop`、`plugin`、`git-server`、`git-core`、`ai-runtime`、`shared`、`storage`，统一使用 `@astragit/*`。
- 不需要 Zeus 工作树、构建产物或已安装应用；`zeus/` 本地链接已移除。
- Electron 经带随机令牌的本机 HTTP API 访问服务，Git 操作和 AI 文本生成已接通。
- 顶部 **仓库管理 / 项目提交** 切换；项目提交汇总当前项目内的多个仓库，支持勾选范围、AI 填写和逐仓库提交。
- 左下角 **设置** 打开的独立设置窗口 → 通用 → 界面语言 支持跟随系统、简体中文和 English，立即生效并记住选择；模型配置位于 **设置 → AI 模型**。
- `pnpm build:app` 构建独立的 macOS `AstraGit.app`；`main` 推送触发自动发行，应用内提供更新检查、下载与安装。

## 源码目录

`apps/desktop/src/main/` 管理 Electron 窗口、原生能力和更新，`preload/` 提供窗口桥接，`renderer/` 实现桌面界面。Git 执行、服务、存储、AI 运行时及跨进程共享契约分别由 `packages/` 下的工作区包维护。

桌面界面从 `renderer/main.tsx` 启动，其余文件按使用范围归入下列目录。

| 目录（相对于 `renderer/`） | 放置内容 |
| --- | --- |
| `app/` | 应用外壳、工作区布局和启动类型 |
| `api/` | 本机 HTTP 传输、客户端组装和公共接口类型 |
| `ui/` | 与业务无关的按钮、选择器、弹窗、菜单及其交互逻辑 |
| `styles/` | 全局样式、品牌和主题 |
| `features/` | 按功能组织的界面，如 `projects/`、`search/`、`models/` 和 `code-review/`。功能专用的组件、状态、样式和图片放在一起 |
| `features/git/` | `changes/` 放本地变更与暂存，`history/` 放提交历史与重放，`stash/` 放贮藏详情与操作，`conflicts/` 放冲突编辑器。工作台在 `workbench/`，Git 专用共享控件在 `components/`，请求与契约在 `api/` |

`ProjectGitWorkbench` 组装导航、各面板和操作弹窗，`useProjectGitWorkbench` 协调跨面板的仓库选择、刷新与 Git 操作。面板自己的展开、选中和滚动状态留在功能目录。

组件先放在使用它的功能目录。例如，分支删除选择器与分支管理弹窗同放在 `features/git/branches/`。多个 Git 功能共用且含有 Git 语义的控件放在 `features/git/components/`，如文件类型与状态标记。跨功能使用、通过属性和回调即可工作的基础控件放在 `ui/`，如 `Button` 和 `FormDialog`。业务界面可以组合这些基础控件，`ui/` 不引用业务页面。

## 开发

界面设计、组件复用、样式实现和验收遵循 [AstraGit 界面设计与样式指南](docs/DESIGN.md)。

需要 Node.js 24、pnpm 10，以及本机 Git。使用 Codex 订阅模型时，需要另行安装可用的 Codex CLI。

```bash
pnpm install --frozen-lockfile
pnpm setup:desktop
pnpm check:isolation
pnpm dev
```

日常开发和界面验证优先使用 `pnpm dev`。`setup:desktop` 准备本项目使用的 Electron 二进制（未缓存时需要下载）。开发启动只编译 Main、preload 和本地服务依赖，Renderer 直接加载 Vite 页面，无需先打包应用。

macOS 首次启动会在 `.tmp/development-runtime` 准备独立的 **AstraGit Development.app**（后续复用缓存），使用本仓库图标和独立开发身份，方便区分正在运行的正式应用。它仍直接运行源码与 Vite，不生成正式发行包，也不覆盖 `/Applications`。

| 保存的代码 | 开发行为 |
| --- | --- |
| Renderer TSX / CSS | Vite / React Fast Refresh，通常保留组件状态 |
| Main / preload | 编译成功后自动退出旧 Electron、启动新进程 |
| shared / git-core / storage / ai-runtime / git-server | 按依赖顺序编译并同步本地包，成功后重启 Electron；shared 同时由 Vite 读取源码 |
| TypeScript、工作区包配置 | 自动重新编译并重启；依赖变化仍需先执行 `pnpm install` |

编译失败时保留正在运行的应用，终端显示错误；修复保存后自动重试。后端重启会重新建立 API 连接，已保存项目、草稿和设置从同一个开发数据目录恢复；尚未持久化的临时状态可能重置。退出开发应用或按 `Ctrl+C` 会关闭监听和 Vite，并等待当前 API/Git 操作结束、SQLite 和 AI 服务正常关闭。

默认 Vite 地址为 `http://127.0.0.1:5179`，开发数据为 `.tmp/electron-development-data`。就绪时终端显示 Main PID、页面/API 地址及开发身份；`.tmp/dev-session.json` 记录同样的开发状态，不含令牌。修改启动脚本本身后重新执行 `pnpm dev`。

开发版的 Electron 内部名称为 `AstraGit Development <工作区标识>`，同一工作区重启保持一致，不同工作区与正式版 `AstraGit` 分离，防止开发热重启反复请求正式版 `AstraGit Safe Storage`。Cookie 加密与 AI Key 的现有存储保护保持启用。钥匙串锁定、开发运行环境换签名等场景仍可能需要本人授权；此修复不代替系统授权。详见 [开发版钥匙串隔离修复](docs/开发版钥匙串隔离修复-2026-10-15.md)。

按变更风险运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`。`typecheck` 和 `test` 会先构建本地服务依赖，干净目录无需预先准备声明文件。正式构建用于打包、签名、安装或明确要求的正式验收。

每次代码修改交付前执行 `pnpm check:lockfile`，直接检查全部包清单与锁文件的一致性。依赖、构建资源、更新或发布链路变更须执行完整 `pnpm verify:publish`，并在干净临时目录运行 `pnpm install --frozen-lockfile`。本地检查与 CI 均保留 frozen-lockfile 约束；废弃的依赖必须同步从锁文件移除。

## Astra 工作台插件

`pnpm build:plugin` 生成 API v2 的工作台。安装入口为 Astra 桌面版「扩展管理 → 插件市场 → 浏览预览插件」。项目 Git 打开与桌面版相同的工作台，包含分支、项目提交、暂存与未暂存、代码评审和设置。项目由宿主选择，应用更新通过宿主市场完成。界面不接收访问令牌。宿主通过受控通道代理模型请求，插件服务不接收 Astra 服务凭据。

正式接入需同时升级兼容宿主和签名目录。旧版只读本地开发入口不提供写权限。

## macOS 应用构建

```bash
pnpm build:app
```

Apple Silicon 产物为 `release/mac-arm64/AstraGit.app`；Intel 为 `release/mac/AstraGit.app`。应用标识为 `com.astragit.desktop`，使用自己的图标、名称与数据目录。打包会创建独立的生产依赖目录并检查外部链接，最终封装为 `app.asar`，校验代码签名后清理临时目录。运行应用不需要 Node、pnpm、Vite 或源码工作树；Git 与可选的 Codex CLI 由本机提供。正式包始终加载包内页面，不使用 `VITE_DEV_SERVER_URL`。

这是可在本机直接运行的生产构建，尚未做 Developer ID 签名或 Apple 发行公证。构建命令不会生成 DMG、发布或安装到 `/Applications`。

### 图标资源

图标在品牌蓝渐变底板上，将两条 Git 分支汇合为一颗四角星。唯一设计源为 `apps/desktop/build/icon.svg`，页面图标直接引用它。在 macOS 执行 `pnpm icons:generate`，通过系统 AppKit 和 iconutil 生成透明 PNG 与完整尺寸 ICNS，无需额外图形依赖。Main 显式设置 Dock PNG，打包时复制到应用资源目录，开发运行环境使用同源 ICNS。运行中的 `pnpm dev` 监听 PNG / ICNS，生成完成后自动重启开发应用。

## 同一项目的两种视图

打开项目后，顶部可以切换 **仓库管理** 和 **项目提交**。工作台保留原有暂存、分支、历史和逐块操作；项目提交只列出该项目目录内发现的仓库，不跨项目提交。

**项目提交**和**暂存与未暂存**共用各仓库的 Git 暂存区和提交说明。勾选文件会暂存改动，取消勾选会取消暂存。半选框表示文件还有未暂存的改动，点击半选框可暂存剩余部分。切换视图、生成说明和提交都会保留部分暂存。AI 根据当前仓库已暂存的内容生成可编辑草稿，跨仓库的批次摘要单独保存。

从 Finder 启动时，应用会读取用户登录 shell 的工具路径，供 Git hooks 查找 `pnpm`、Node 等命令；不会关闭 hooks。若工具确实未安装，需先安装并重启应用。新分支名支持中文，并在输入时提示空格等非法字符。切换分支可能覆盖本地修改时保留 Git 保护，可从错误弹窗打开贮藏后再操作。

提交按钮先打开逐仓库确认页。批次记录每个仓库的提交结果与 SHA；推送失败后 **重试失败的推送** 只执行 push。需要更新子模块引用时勾选对应选项，预览会列出父仓库引用，执行顺序为子模块、父仓库。普通嵌套仓库没有这种依赖。

### 多仓库分支组合

在 **项目提交** 或 **暂存与未暂存** 的仓库列表上方打开 **分支组合**。例如，主仓用 `feature/order`、前端用 `feature/checkout`、公共组件留在 `main`，可以把这三个目标保存为「订单联调」。组合按项目保存在本机。只保存组合不会切换分支，也不会保存文件修改。

- **保存当前分支组合** 记录勾选仓库的分支。分离 HEAD 时记录具体提交。子模块可选 **跟随父仓提交**，切换时会签出父仓目标版本记录的提交，进入分离 HEAD。未勾选的仓库保持原样。
- **多仓切换分支** 支持逐仓指定目标，也可以统一选择分支。列表中的「本地 3/5」表示五个仓库中已有三个本地分支。其余两个仓库可在 **预览切换** 中分别选起点补建，也可点 **调整目标** 改选其他分支。**多仓新建分支** 支持按仓库指定起点或确认复用已有分支。
- 选择远程分支后，确认切换时会创建本地分支并设置跟踪关系。预检只读取已经抓取的远程引用，找不到目标时请先 **抓取**。组合保存本地分支名。以后切换组合时不会自动拉取或重置分支。
- **预览切换** 列出需要切换的仓库和未提交文件。可以逐仓贮藏或携带修改，目标分支也改过的文件会单独标出。调整目标后会重新检查仓库，未变化的仓库保留本次选择。点 **调整选择** 返回编辑页时会保留已选起点和目标。
- 确认后按仓库依次切换，失败即停止。可从菜单 **继续上次切换** 或返回切换前的分支。继续时可调整未完成仓库的目标，已保存的组合保持不变。如果新建结果未能确认，请核对已有分支的提交和上游，再决定是否复用。返回时会保留新建的分支。
- **管理分支组合** 可对照当前分支、查找未匹配的仓库或用当前分支更新组合。**未恢复的修改** 可查看贮藏差异。切回原分支后，单独确认才会恢复修改，原贮藏仍保留在仓库中。若切换中断且未收到贮藏编号，继续时会提醒核对相应仓库的贮藏列表和工作区。

## SSH 工作区

在 **项目 → 添加项目 → 连接 SSH 工作区** 输入本机 SSH 主机别名或 `user@host`，以及开发机上 Git 工作区的绝对根路径。支持 `/home/dev/repo` 和 Windows 盘符路径 `D:\work\repo`。端口、跳板机和登录密钥可沿用本机 `~/.ssh/config`。

如果开发机使用 SSH 密码，在 macOS 上可将认证方式切换为 **SSH 密码**。密码只用于建立当前会话。应用重启或会话断开后，可以在工作台工具栏重新登录。

开发机的 SSH 会话需要提供 Git 和 Node.js 22.14 或更新版本。Linux 和 macOS 还需要 `sh`，Windows 需要 Windows PowerShell 和 Git for Windows（含 Git Bash）。首次打开时，AstraGit 会通过 SSH 将当前版本的工作台运行组件准备到开发机用户目录中的 `.astragit-workspace`。

SSH 项目使用相同的仓库管理和项目提交视图，分支、贮藏、提交历史、冲突处理、拉取与推送等 Git 操作在开发机执行。提交作者来自开发机的仓库 Git 配置。AI 提交说明与代码评审沿用本机的模型配置，源码存档和补丁可以保存到本机。需要在外部定位远程文件时，可从菜单复制开发机上的路径。

HTTP(S) 远端可在拉取或推送窗口打开 **登录 Git 远端**。选择 **使用本机 Git 凭据** 后，AstraGit 从本机 Git 的凭据助手读取该地址的凭据，经 SSH 提供给开发机验证。凭据用于当前 SSH 工作区会话。也可以手动输入 Git 用户名和密码或访问令牌。

## 自动发行与应用更新

从 [GitHub 最新正式版](https://github.com/skylight-f/AstraGit/releases/latest) 下载 macOS Apple Silicon 或 Intel 的 DMG，以及 Windows x64 的 EXE。

`main` 推送通过 `verify:publish` 后，Actions 准备版本提交、构建三个安装包，并在校验大小和 SHA-256 后公开 Release。失败重跑复用版本候选。仓库变量 `ASTRAGIT_AUTO_RELEASE=false` 可暂停自动发行。

macOS 应用启动后定期检查更新，也可在 **设置 → 应用更新** 手动检查。下载按照架构匹配，并识别当前应用的安装渠道。

### Windows 安装与升级

安装 [Git for Windows](https://gitforwindows.org/)，安装时选择允许第三方程序从 PATH 调用 Git。运行 Release 中的 `AstraGit-版本-win-x64-setup.exe`。支持自动更新的版本会在后台检查、下载并校验更新。可在 **设置 → 应用更新** 查看进度，就绪后点击 **重启并更新**。较早的 Windows 版本可以从 GitHub Release 手动安装新版 EXE。

### Homebrew 安装与升级

```bash
brew install --cask skylight-f/tap/astragit
brew upgrade --cask skylight-f/tap/astragit
```

Apple Silicon 与 Intel 使用各自的 DMG 和摘要。Homebrew 安装采用 Astra 当前源码的更新执行服务、原生窗口、控制器和后台调度：`brew update` 同步信息，`brew fetch --cask --retry` 预取并验证缓存。用户确认后，旧 Main 执行 `brew upgrade --cask --no-quit --yes --require-sha`，安装和复验成功后再退出，由原生辅助程序等待旧 PID 结束并打开精确应用路径。取消保留下载，安装失败保持应用运行。Homebrew 管理安装记录，系统安全检查保留。详见 [Homebrew 更新完整对齐 Astra](docs/Homebrew更新完整对齐Astra-2026-10-19.md)。

卸载可用 `brew uninstall --cask skylight-f/tap/astragit`；只有主动增加 `--zap` 才清理 Cask 声明的本地配置。更新流程保留项目、模型配置与草稿。

发行同时上传与清单一致的 `astragit.rb`，并在同一次发布流程中核对本次标签、源码提交及公开资产后更新 `skylight-f/homebrew-tap` 的 `Casks/astragit.rb`；同步失败会使发布工作流失败。发布前必须在 AstraGit 的 Actions Secrets 中配置 `HOMEBREW_TAP_TOKEN`，授予目标 Tap 仓库 Contents 读写权限。GitHub API 查询使用发布流程的 `GH_TOKEN` 认证，失败日志包含请求 ID 和限流信息。Tap 无需定时轮询。

在 [GitHub 细粒度令牌设置](https://github.com/settings/personal-access-tokens/new)创建 PAT，Resource owner 选择 `skylight-f`，Repository access 仅选择 `homebrew-tap`，Repository permissions 的 Contents 设置为 Read and write。将生成的值保存在 [AstraGit Actions Secrets](https://github.com/skylight-f/AstraGit/settings/secrets/actions) 中，名称为 `HOMEBREW_TAP_TOKEN`。令牌由 GitHub 生成，应用和发布脚本只读取 Secret；设置的有效期届满前需更新该 Secret。

### DMG 安装与升级

手动 DMG 安装的应用继续使用 DMG 更新渠道。满足当前应用与新版同一 Developer ID 签发团队、新版通过公证、安装目录可写时，可选择重启安装；辅助进程等待退出、替换应用并验证新版启动，失败时恢复旧应用。条件不足时提供已校验 DMG 的手动安装入口。

默认 CI 可以发布 ad-hoc 包。启用正式签名、公证时配置仓库 Secrets：`MACOS_CERTIFICATE`（P12 的 base64）、`MACOS_CERTIFICATE_PASSWORD`、`APPLE_ID`、`APPLE_APP_SPECIFIC_PASSWORD`、`APPLE_TEAM_ID`。设 `REQUIRE_APPLE_DISTRIBUTION=true` 可要求签名和公证缺一即阻止发布。当前本地验收包没有 Developer ID 凭据，无法证明 Apple 公证或 DMG 渠道自动替换已安装签名应用的完整生产链路。

在对应系统上运行 `pnpm build:release` 可构建本地安装包。macOS 生成 DMG 并读取 Apple 发行凭据，Windows x64 生成 EXE。正式应用验收使用 `pnpm build:app`，日常开发验证使用 `pnpm dev`。

## 系统代理

AstraGit 的 HTTP(S) 请求跟随 macOS 系统代理。更新检查与下载、模型请求使用 Electron 系统网络栈。应用启动的 Homebrew、Git HTTP(S) 和 Codex 通过本机转发服务按目标解析系统代理规则。系统代理切换后，新请求使用新规则，已建立的连接继续到结束。本机 API 与登录回调保持直连。

转发支持 HTTP、HTTPS、SOCKS4/5 及 PAC 首选路由。代理连接失败会报错，不自动尝试 PAC 后续备用项或直连，不重放写入请求。需要代理账号认证的企业代理尚未接入系统凭据。Git HTTP(S) 支持显式配置 `http.proxy`。通过外部浏览器打开的链接由浏览器管理网络。

本地工作区通过 SSH 拉取或推送时，AstraGit 沿用本机 Git 和 SSH 配置。远端地址和 `~/.ssh/config` 决定主机与端口，SSH 按该主机的配置选择密钥、`ProxyJump` 或 `ProxyCommand`。已指定的 `core.sshCommand`、`GIT_SSH` 和 `GIT_SSH_COMMAND` 按 Git 原有的优先级生效。

如果内网 Git 仓库通过代理返回 HTTP 502，可在该仓库目录先验证直连。以下命令中的地址需换成远端实际使用的协议、主机名及端口。

```sh
git -c 'http.https://git.example.test:8443.proxy=' ls-remote origin HEAD
```

如果直连成功，可用 `git config --local 'http.https://git.example.test:8443.proxy' ''` 让当前仓库持续直连该地址。用 `git config --local --unset 'http.https://git.example.test:8443.proxy'` 可恢复继承的代理规则。

## 独立数据

- macOS 默认数据目录：`~/Library/Application Support/AstraGit`。
- 开发模式默认：本项目的 `.tmp/electron-development-data`。
- `ASTRAGIT_USER_DATA_DIR` 可指定本应用的数据目录；Electron 的浏览器缓存、localStorage 与服务数据使用同一独立目录。
- `projects.json` 保存项目记录；`git-operation-history.json` 保存最近 2,000 条操作；`git-app.db` 保存模型设置、命令回执和文件缓存元数据。
- API Key 使用 macOS 钥匙串的独立 `AstraGit` service；钥匙串不可用时保存为本应用目录中的 `secrets.json`（0600）。
- Codex 默认启用，登录和配置放在 `{userData}/codex`，始终向 CLI 显式传入 `CODEX_HOME`。不自动读取 Zeus 或全局 Codex 登录目录。
- 可设置 `ASTRAGIT_CODEX_HOME`、`ASTRAGIT_CODEX_COMMAND`；`ASTRAGIT_CODEX_ENABLED=0` 可关闭 Codex。显式覆盖路径由使用者自行选择。

## AI 提交说明

在左下角 **设置** 窗口的 **AI 模型** 中添加模型连接和 API Key，手动添加模型，或刷新目录后勾选启用所需模型。已有连接支持编辑名称、API 地址与模型目录路径，保留原密钥和模型选择。连接和模型都可以单独启用/停用。也可在 AstraGit 内单独登录 Codex。

暂存改动或勾选提交范围后，选择模型并生成说明。应用读取实际 diff 与近期提交风格，将生成结果填入可编辑草稿；提交由用户操作。普通模型使用 HTTP，Codex 使用本应用管理的独立 App Server。

本地自动回归覆盖模拟模型生成、勾选提交与索引保护、多仓库发现、数据库事务、命令重放、重启恢复，以及独立目录中的 Codex 子进程握手。真实模型供应商、Codex 账号登录和 Apple 签名公证需使用对应真实账户验收；模拟服务结果不代表这些外部服务已通过。

架构与验收范围见 [设计书](docs/设计书.md)，本轮修复见 [设置与 Git 验收记录](docs/设置与Git修复验收-2026-10-15.md)，开发链路见 [热更新验收记录](docs/开发热更新验收-2026-10-14.md)，历史正式包结果见 [正式构建验收记录](docs/正式构建验收-2026-10-14.md)。代码来源与静态模型目录许可见 [第三方说明](THIRD_PARTY_NOTICES.md)。

推送 main 后，发行候选同时递增独立版和插件各自的补丁号。独立版安装包和包含界面、Git 服务及生产依赖的 workbench-plugin.json 由同一提交生成并一起公开。AstraPlugins 只接收已公开的正式发行，单独签名并更新 workbench-runtime-v1 预览目录。支持 astra-git-runtime/1 的 Astra 按项目启动独立进程，更新 Git 服务无需重新发行 Astra。旧目录保留给旧版宿主。签名密钥无需配置在本仓库。
