// Extracted from Zeus for AstraGit on 2026-10-09; package scope and app identity adapted locally.
/** 产品提示使用现有语言设置；英文地区变体采用同一份英文文案。 */
export type UserFacingErrorLanguage = 'zh-CN' | 'en' | 'en-US';

/** 错误原因是可选诊断信息，不改变原有错误码或业务结果。 */
export interface UserFacingErrorCause {
  /** 原始错误身份。 */
  code?: string;
  /** 有界、脱敏的原始说明。 */
  message: string;
  /** 补充诊断原文只出现在展开详情中。 */
  details?: string;
  /** Git 明确报告会被覆盖的文件种类，不能由任意错误正文推断。 */
  blockedBy?: 'tracked' | 'untracked' | 'both';
  /** Git 明确报告的受影响路径，仅用于展示和定位文件。 */
  affectedFiles?: string[];
  affectedFileCount?: number;
  /** 后端核实的执行状态；刷新失败不能被解释成 Git 动作失败。 */
  operationStatus?: 'completed' | 'conflict' | 'unknown_after_write' | 'failed_before_write';
  /** 包装错误保留的底层原因。 */
  cause?: UserFacingErrorCause;
}

/** 仅提供解决方向；调用方仍须检查业务状态和可用处理函数，不能据此自动重发。 */
export interface UserFacingErrorDescription {
  /** 用户能理解的实际原因。 */
  message: string;
  /** 写入诊断日志的脱敏错误链；不能代替界面中的实际原因。 */
  details: string;
  /** 上次操作尚无确定结果，场景只能核对，不能据此再次发送。 */
  outcomeUnconfirmed: boolean;
  /** 场景可以使用的现有解决入口。 */
  action: 'sign_in' | 'model_settings' | 'settings' | 'choose_model' | 'retry' | 'check' | null;
}

/** 同一原因的中英文解释；按错误身份匹配，不根据任意消息中的关键词猜测原因。 */
type ErrorExplanation = readonly [zh: string, en: string, action?: UserFacingErrorDescription['action']];

/** 跨页面、原生窗口和通知共用的原因目录。每组只合并具有相同产品含义的错误。 */
const explanations: ReadonlyArray<readonly [codes: readonly string[], explanation: ErrorExplanation]> = [
  [['ASTRAGIT_GIT_PATCH_SERIES_INVALID'], ['提交序列范围无效，请重新选择提交或起止版本；邮箱序列需要包含完整提交，不能限定部分文件。', 'The commit-series scope is invalid. Select commits or a revision range again. A mailbox needs complete commits and cannot be restricted to selected files.']],
  [['ASTRAGIT_GIT_PATCH_SERIES_MERGE'], ['邮箱补丁不能保留合并提交。请只选择非合并提交，或切换到普通差异格式导出合并后的内容。', 'A mailbox cannot preserve merge commits. Select non-merge commits or use a regular diff to export the merged contents.']],
  [['ASTRAGIT_GIT_PATCH_SERIES_TOO_LARGE'], ['序列超过 2000 个提交，请缩小范围后分批导出。', 'The series exceeds 2,000 commits. Narrow the scope and export it in smaller batches.']],
  [['ASTRAGIT_GIT_MAILBOX_INVALID', 'ASTRAGIT_GIT_MAILBOX_ENCODING'], ['无法完整解析邮箱补丁、作者或提交说明，请检查文件内容与编码，或使用普通文件差异导入。', 'The mailbox, authors or commit messages could not be parsed completely. Review its contents and encoding, or import a regular file diff.']],
  [['ASTRAGIT_GIT_MAILBOX_CHANGED'], ['仓库、邮件内容或导入选项已变化，本次未开始导入。请重新预览并核对提交顺序。', 'The repository, mailbox or import options changed. No import was started. Preview again and review the commit order.', 'check']],
  [['ASTRAGIT_GIT_MAILBOX_BLOCKED'], ['当前仓库有本地修改、目标路径被占用或已有整合未结束，尚未开始导入。请先处理下方具体路径或当前整合。', 'Local changes, occupied target paths or an active integration prevent the import from starting. Review the affected paths or current integration first.']],
  [['ASTRAGIT_GIT_MAILBOX_PAUSED'], ['邮件补丁导入已暂停，前面的提交可能已经完成。请核对当前步骤，处理并暂存修改后继续，或选择跳过、终止；不要从头重复导入。', 'Mailbox import paused; earlier commits may already have completed. Review the current step, resolve and stage changes, then continue, skip or abort. Do not import the whole series again.', 'check']],
  [['ASTRAGIT_GIT_LINES_INVALID', 'ASTRAGIT_GIT_LINES_PATH'], ['逐行操作范围无效，本次未应用。请重新选择当前仓库内的实际增删行。', 'The selected-line scope is invalid. Nothing was applied. Select actual changed lines in the current repository.']],
  [['ASTRAGIT_GIT_LINES_CHANGED'], ['文件、分支、暂存区、属性或配置已变化，本次未应用所选行。请重新读取差异后再选择，不要重复使用旧选择。', 'The file, branch, index, attributes or configuration changed. Selected lines were not applied. Reload the diff and select again; do not reuse the old selection.', 'check']],
  [['ASTRAGIT_GIT_LINES_READ', 'ASTRAGIT_GIT_LINES_CHECK_FAILED'], ['逐行差异读取或 Git 校验未完整通过，本次未应用。请重新读取并查看 Git 详情；也可使用整文件操作或外部工具。', 'The selected-line diff could not be read or validated completely. Nothing was applied. Reload and review Git details, or use whole-file actions or external tools.']],
  [['ASTRAGIT_GIT_LINES_TOO_LARGE'], ['文件或逐行差异超出完整核对范围，本次未应用。请使用整文件操作或外部工具，不会对截断内容执行操作。', 'The file or line diff exceeds the complete-review limit. Nothing was applied. Use whole-file actions or external tools; truncated contents are not applied.']],
  [['ASTRAGIT_GIT_LINES_UNSUPPORTED'], ['文件类型、编码或 Git filter 不支持当前逐行操作，本次未应用。请使用整文件操作或外部工具。', 'The file type, encoding or Git filter is unsupported for this line operation. Nothing was applied. Use whole-file actions or external tools.']],
  [['ASTRAGIT_GIT_LINES_CONFLICT'], ['文件仍有未解决的冲突，本次未应用所选行。请先使用冲突编辑器处理。', 'The file still has unresolved conflicts. Selected lines were not applied. Use the conflict editor first.']],
  [['ASTRAGIT_GIT_LINES_EMPTY'], ['当前选择没有可应用的文本更改，本次未应用。请重新读取并选择实际增删行。', 'The selection has no applicable text changes. Nothing was applied. Reload and select actual changed lines.']],
  [['ASTRAGIT_GIT_STAGE_INVALID', 'ASTRAGIT_GIT_STAGE_PATH'], ['暂存范围或大文件提醒选项无效，本次未暂存。请重新选择仓库内文件及有效阈值。', 'The staging scope or large-file warning options are invalid. Nothing was staged. Select repository files and a valid threshold.']],
  [['ASTRAGIT_GIT_STAGE_READ', 'ASTRAGIT_GIT_STAGE_TOO_LARGE'], ['无法完整核对暂存文件及属性，本次未暂存。请缩小范围或查看 Git 详情后重试。', 'Staging files and attributes could not be reviewed completely. Nothing was staged. Narrow the scope or review Git details before retrying.']],
  [['ASTRAGIT_GIT_STAGE_CHANGED'], ['确认后暂存范围、文件、属性、配置或分支已变化，本次未暂存。请重新读取文件并确认。', 'The staging scope, files, attributes, configuration or branch changed after review. Nothing was staged. Reload the files and review again.', 'check']],
  [['ASTRAGIT_GIT_STAGE_CONFLICT_MARKERS'], ['所选文件的磁盘内容仍有冲突标记。请处理并保存这些文件，再重新暂存。', 'Selected files on disk still contain conflict markers. Resolve and save those files, then stage again.', 'check']],
  [['ASTRAGIT_GIT_STAGE_LARGE_FILES'], ['所选范围包含尚未由 LFS 跟踪的大文件，本次未暂存。请配置 LFS，或明确选择按普通 Git 暂存。', 'The selection includes large files not tracked by LFS. Nothing was staged. Set up LFS or explicitly choose ordinary Git staging.']],
  [['ASTRAGIT_GIT_STAGE_LFS_SETUP'], ['所选文件已声明使用 LFS，但 Git 未配置 LFS clean/process，本次未暂存。请先在 Git LFS 管理中初始化或修复 filters，再重新暂存。', 'Selected files declare LFS, but Git has no LFS clean/process configured. Nothing was staged. Initialize or repair filters in the Git LFS manager, then stage again.', 'settings']],
  [['ASTRAGIT_GIT_LFS_INVALID', 'ASTRAGIT_GIT_LFS_PATH', 'ASTRAGIT_GIT_LFS_CONFIG'], ['Git LFS 规则、路径或配置无效，请核对 .gitattributes 和具体原因。', 'The Git LFS rule, path or configuration is invalid. Review .gitattributes and the details.']],
  [['ASTRAGIT_GIT_LFS_UNAVAILABLE'], ['未找到系统 Git LFS，请安装独立的 git-lfs 后重新读取。不会使用其他应用内部的程序。', 'System Git LFS was not found. Install git-lfs independently and reload. Other applications’ internal tools are not used.', 'settings']],
  [['ASTRAGIT_GIT_LFS_INIT_REQUIRED'], ['当前仓库尚未初始化 Git LFS。请明确初始化后再读取跟踪规则或传输内容，打开视图不会自动修改仓库配置。', 'Git LFS is not initialized for this repository. Initialize it explicitly before reading tracking rules or transferring contents; opening the view does not change repository configuration.', 'settings']],
  [['ASTRAGIT_GIT_LFS_READ'], ['无法完整读取 Git LFS 状态，请核对工具版本、JSON 查询支持和 Git 详情。', 'Git LFS state could not be read completely. Review the tool version, JSON query support and Git details.']],
  [['ASTRAGIT_GIT_LFS_CHANGED', 'ASTRAGIT_GIT_LFS_RULE_MISSING'], ['Git LFS 规则、配置、分支、暂存区或文件已变化，操作尚未开始。请重新读取并确认范围。', 'Git LFS rules, configuration, branch, index or files changed. The operation was not started. Reload and review the scope.', 'check']],
  [['ASTRAGIT_GIT_LFS_INTEGRATION', 'ASTRAGIT_GIT_LFS_CONFLICT'], ['当前整合或属性文件冲突尚未完成，请先处理后再执行此 LFS 操作。', 'An active integration or attribute-file conflict must be completed before this LFS operation.']],
  [['ASTRAGIT_GIT_LFS_REMOTE', 'ASTRAGIT_GIT_LFS_EMPTY'], ['请选择实际远程及已有提交的 LFS 版本，再执行内容传输。', 'Select an existing remote and an LFS version with commits before transferring contents.']],
  [['ASTRAGIT_GIT_LFS_HOOK'], ['现有钩子无法由内置流程修改。请选择保留钩子，再手动整合 git lfs pre-push 调用。', 'The existing hook cannot be modified by this flow. Keep it and integrate git lfs pre-push manually.']],
  [['ASTRAGIT_GIT_LFS_OUTCOME_UNKNOWN'], ['Git LFS 操作未确认完成，配置、缓存、工作区或远端可能已部分更新。请刷新并核对实际状态，不要直接重复操作。', 'The Git LFS result is unconfirmed. Configuration, cache, worktree or remote contents may have partially changed. Reload and review the actual state before repeating the operation.', 'check']],
  [['ASTRAGIT_GIT_FLOW_UNAVAILABLE', 'ASTRAGIT_GIT_FLOW_VERSION', 'ASTRAGIT_GIT_FLOW_RESOURCE_INVALID'], ['应用内置 Git Flow 不可用或资源校验失败，本次未开始。请修复或重新安装 AstraGit，再重新读取。', 'Bundled Git Flow is unavailable or its resources failed verification. The operation was not started. Repair or reinstall AstraGit, then reload.', 'check']],
  [['ASTRAGIT_GIT_FLOW_INVALID', 'ASTRAGIT_GIT_FLOW_BASE', 'ASTRAGIT_GIT_FLOW_REMOTE', 'ASTRAGIT_GIT_FLOW_MESSAGE', 'ASTRAGIT_GIT_FLOW_TEMP'], ['Git Flow 名称、基础分支、远程或标签说明无效，请核对选项和详情后重新预览。', 'Git Flow names, base branch, remote or tag message are invalid. Review the options and details, then preview again.']],
  [['ASTRAGIT_GIT_FLOW_INIT_REQUIRED'], ['当前仓库尚未初始化 Git Flow，请先核对生产/开发分支与命名前缀并明确初始化。', 'Git Flow is not initialized. Review production/development branches and naming prefixes, then initialize explicitly.', 'settings']],
  [['ASTRAGIT_GIT_FLOW_READ', 'ASTRAGIT_GIT_FLOW_TOO_LARGE'], ['无法完整读取 Git Flow 状态，请查看工具、文件范围和具体原因。', 'Git Flow state could not be read completely. Review the tool, file scope and details.']],
  [['ASTRAGIT_GIT_FLOW_CHANGED'], ['Git Flow 的分支、标签、配置、文件或选项已变化，本次未开始。请重新读取并确认。', 'Git Flow branches, tags, configuration, files or options changed. The operation was not started. Reload and review.', 'check']],
  [['ASTRAGIT_GIT_FLOW_EXISTS', 'ASTRAGIT_GIT_FLOW_MISSING', 'ASTRAGIT_GIT_FLOW_TAG_EXISTS'], ['所选 Git Flow 分支或版本已经存在、已删除或尚未完成，请重新读取并选择实际分支与版本。', 'The selected Git Flow branch or version already exists, was deleted or is still unfinished. Reload and select the actual branch and version.', 'check']],
  [['ASTRAGIT_GIT_FLOW_DIRTY', 'ASTRAGIT_GIT_FLOW_INTEGRATION', 'ASTRAGIT_GIT_FLOW_CONFLICT'], ['当前本地修改或提交整合需要先处理。请提交/贮藏修改，或解决并继续、终止已有整合，再重新预览 Git Flow。', 'Local changes or an active integration need attention first. Commit or stash changes, or resolve and continue or abort the existing integration, then preview Git Flow again.']],
  [['ASTRAGIT_GIT_FLOW_WORKTREE'], ['Git Flow 要修改的分支正在其他工作区使用。本次未开始，请到对应工作区切换分支后重新预览。', 'A branch Git Flow needs to modify is in use by another worktree. The operation was not started. Switch that worktree away and preview again.']],
  [['ASTRAGIT_GIT_FLOW_PAUSED'], ['Git Flow 已暂停，部分分支或标签可能已完成。请先处理冲突并继续当前整合，再重新预览并完成原 Git Flow 分支；中止当前合并不会撤销先前已完成的步骤。', 'Git Flow paused; some branches or tags may already be complete. Resolve conflicts and continue the current integration, then preview and finish the original Git Flow branch again. Aborting this merge does not undo earlier completed steps.', 'check']],
  [['ASTRAGIT_GIT_FLOW_CHECKOUT_BLOCKED'], ['本地文件会被目标分支覆盖，Git 拒绝了新分支检出。Git Flow 可能已写入分支配置；请核对文件，提交或贮藏本地修改后重新预览。', 'Local files would be overwritten, so Git refused to check out the new branch. Git Flow may already have written branch configuration. Review the files, commit or stash local changes, then preview again.', 'check']],
  [['ASTRAGIT_GIT_FLOW_OUTCOME_UNKNOWN', 'ASTRAGIT_GIT_FLOW_RESULT'], ['Git Flow 未确认全部完成，分支、标签、配置或远程可能已部分更新。请刷新并核对具体结果，不要直接重复执行。', 'Git Flow did not confirm full completion. Branches, tags, configuration or remotes may have partially changed. Reload and review the actual result before repeating the operation.', 'check']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_INVALID', 'ASTRAGIT_GIT_EXTERNAL_TOOL_PATH'], ['外部工具参数或文件范围无效，请重新选择仓库内的文件与版本。', 'The external tool options or file scope are invalid. Select repository files and revisions again.']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_REQUIRED', 'ASTRAGIT_GIT_EXTERNAL_TOOL_UNAVAILABLE'], ['尚未选择可用的外部工具，请打开外部工具设置，核对安装、工具名称、命令和可执行路径。', 'No available external tool was selected. Open external tool settings and review the installation, tool name, command and executable path.', 'settings']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_CHANGED'], ['文件、分支、暂存区或工具配置已变化，请重新读取并核对版本后再启动。', 'Files, branch, index or tool settings changed. Reload and review the versions before launching.', 'check']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_READ', 'ASTRAGIT_GIT_EXTERNAL_TOOL_UNSUPPORTED'], ['未能完整读取所选版本或该文件类型不适合当前工具，请查看具体文件与 Git 原因。', 'The selected versions could not be read completely, or the file type is unsuitable for this tool. Review the file and Git details.']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_TOO_LARGE'], ['所选文件版本过大，请缩小比较范围或使用外部工具自身的文件打开功能。', 'The selected file versions are too large. Narrow the comparison or open files directly in the external tool.']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_MARKERS_REMAIN', 'ASTRAGIT_GIT_EXTERNAL_TOOL_UNRESOLVED'], ['外部工具返回后仍有冲突或冲突标记，请回到内置编辑器核对结果后再标记为已解决。', 'Conflicts or conflict markers remain after the external tool returned. Review the result in the built-in editor before marking it resolved.', 'check']],
  [['ASTRAGIT_GIT_EXTERNAL_TOOL_OUTCOME_UNKNOWN'], ['外部工具未完整完成，工作区或配置可能已有变化。请关闭仍打开的外部窗口，刷新并核对文件与暂存状态；不要直接重复启动或假定冲突已解决。', 'The external tool did not complete; worktree or configuration changes may have occurred. Close any remaining external windows, reload and review files and index state. Do not relaunch blindly or assume conflicts are resolved.', 'check']],
  [['ASTRAGIT_GIT_SUBMODULE_INVALID', 'ASTRAGIT_GIT_SUBMODULE_PATH', 'ASTRAGIT_GIT_SUBMODULE_URL', 'ASTRAGIT_GIT_SUBMODULE_CONFIG'], ['子模块选项、路径或配置无效，请核对目录、地址和 .gitmodules，具体原因见详情。', 'The submodule options, path or configuration are invalid. Review the directory, URL and .gitmodules; see details for the cause.']],
  [['ASTRAGIT_GIT_SUBMODULE_NOT_FOUND', 'ASTRAGIT_GIT_SUBMODULE_CHANGED'], ['父仓库、子模块或选项已变化，本次未开始操作。请重新读取并核对目标。', 'The parent repository, submodule or options changed. The operation was not started. Reload and review the target.', 'check']],
  [['ASTRAGIT_GIT_SUBMODULE_DIRTY', 'ASTRAGIT_GIT_SUBMODULE_CONFIG_DIRTY', 'ASTRAGIT_GIT_SUBMODULE_BLOCKED'], ['本地修改或未结束的整合阻止子模块操作。请核对下方路径，保存内容后再处理；移除登记时可选择保留目录。', 'Local changes or an active integration prevent this submodule operation. Review the paths below and save the contents first; registration removal can retain the directory.']],
  [['ASTRAGIT_GIT_SUBMODULE_ADOPT_REQUIRED'], ['目标已是 Git 仓库。若要登记当前仓库，请选择“登记现有仓库”并重新预览。', 'The destination is already a Git repository. Select “Register an existing repository” and preview again to register it.']],
  [['ASTRAGIT_GIT_SUBMODULE_READ'], ['无法完整读取子模块，请重新载入并查看 Git 详情。', 'Submodule state could not be read completely. Reload and review the Git details.']],
  [['ASTRAGIT_GIT_SUBMODULE_OUTCOME_UNKNOWN'], ['子模块操作未完整完成，配置、索引或工作区可能已有变化。请刷新父仓库与子仓库核对，处理冲突或 Git 原因后再决定下一步；不要直接重复操作。', 'The submodule operation did not complete; configuration, index or worktree changes may have occurred. Reload the parent and child repositories, review conflicts or the Git cause, then decide the next step. Do not repeat the operation blindly.', 'check']],
  [['ASTRAGIT_GIT_TAG_INVALID', 'ASTRAGIT_GIT_TAG_QUERY_INVALID', 'ASTRAGIT_GIT_TAG_OPTIONS_INVALID'], ['标签名称、类型或查询条件无效，请重新检查后操作。', 'The tag name, type or query is invalid. Review the options before continuing.']],
  [['ASTRAGIT_GIT_TAG_EXISTS'], ['该本地标签已存在，现有标签未替换。请选择其他名称，或先核对已有标签。', 'This local tag already exists and was not replaced. Choose another name or review the existing tag.']],
  [['ASTRAGIT_GIT_TAG_TARGET_INVALID'], ['标签目标不存在或不是提交，请重新选择有效的目标版本。', 'The tag target does not exist or is not a commit. Select a valid target revision.']],
  [['ASTRAGIT_GIT_TAG_TARGET_CHANGED'], ['目标分支已移动，本次未创建标签。请重新读取并核对目标提交。', 'The target branch moved. No tag was created. Reload and review the target commit.', 'check']],
  [['ASTRAGIT_GIT_TAG_LOCAL_CHANGED', 'ASTRAGIT_GIT_TAG_NOT_FOUND'], ['本地标签已变化或不存在。请重新载入并核对标签对象，再执行推送或删除。', 'The local tag changed or is missing. Reload and review its object before pushing or deleting it.', 'check']],
  [['ASTRAGIT_GIT_TAG_LIST_CHANGED'], ['标签对象、推送地址或筛选条件已变化，旧列表不能继续分页。请从第一页重新载入。', 'Tag objects, push destinations or filters changed. Reload from the first page before continuing.', 'check']],
  [['ASTRAGIT_GIT_TAG_LIST_INVALID'], ['未能完整读取标签对象和版本，请重新载入并查看 Git 详情。', 'Tag objects and versions could not be read completely. Reload and review the Git details.']],
  [['ASTRAGIT_GIT_TAG_REMOTE_REQUIRED', 'ASTRAGIT_GIT_REMOTE_CONFIG_INVALID'], ['远程推送地址或 Git 命令配置不可用，请先核对仓库设置。', 'Remote push destinations or Git command configuration are unavailable. Review repository settings first.', 'settings']],
  [['ASTRAGIT_GIT_TAG_REMOTE_CHANGED', 'ASTRAGIT_GIT_TAG_REVIEW_REQUIRED'], ['远程推送地址或核对版本不可用，操作未执行。请重新读取远程标签并确认每个目标。', 'Push destinations or reviewed versions are unavailable. The operation was not performed. Reload remote tags and confirm each destination.', 'check']],
  [['ASTRAGIT_GIT_TAG_REMOTE_VERSION_CHANGED'], ['服务器上的标签对象已变化，删除被拒绝。即使指向同一提交，也需要重新核对标签版本。', 'The server tag object changed, so deletion was refused. Review the tag version again even if it points to the same commit.', 'check']],
  [['ASTRAGIT_GIT_TAG_REMOTE_REJECTED'], ['服务器拒绝删除标签，请检查标签保护、权限或服务端检查，具体原因见 Git 详情。', 'The server refused tag deletion. Check tag protection, permissions or server checks; see Git details for the cause.']],
  [['ASTRAGIT_GIT_TAG_REMOTE_OUTCOME_UNKNOWN'], ['无法确认全部推送目标的标签删除结果，部分目标可能已完成。请逐一重新读取服务器并核对，不要直接重复删除。', 'Tag deletion could not be confirmed for every push destination; some may have completed. Reload and review each server before attempting another deletion.', 'check']],
  [['ASTRAGIT_GIT_PATCH_IMPORT_INVALID', 'ASTRAGIT_GIT_PATCH_EXPORT_INVALID'], ['补丁内容、编码或范围无效，请重新选择文件和选项，再预览核对。', 'The patch contents, encoding or scope are invalid. Select the file and options again, then preview them.']],
  [['ASTRAGIT_GIT_PATCH_PATH_INVALID'], ['补丁涉及仓库外路径、Git 元数据或符号链接祖先，不能通过内置导入处理。请检查补丁路径和前缀层数。', 'The patch involves outside paths, Git metadata or a symbolic-link ancestor. Review the paths and strip count before importing.']],
  [['ASTRAGIT_GIT_PATCH_PATH_ENCODING'], ['补丁文件名不是有效 UTF-8，无法在界面中完整核对，请使用支持该编码的外部 Git 工具。', 'Patch filenames are not valid UTF-8. Use an external Git tool that supports their encoding.']],
  [['ASTRAGIT_GIT_PATCH_TOO_LARGE'], ['补丁超过 8 MiB，请缩小文件或版本范围，分批导出和应用。', 'The patch exceeds 8 MiB. Narrow the file or revision scope and process it in smaller batches.']],
  [['ASTRAGIT_GIT_PATCH_EMPTY'], ['所选范围没有可导出或应用的文件变动，请重新选择范围。', 'The selected scope has no file changes to export or apply. Select another scope.']],
  [['ASTRAGIT_GIT_PATCH_PREVIEW_CHANGED', 'ASTRAGIT_GIT_PATCH_EXPORT_CHANGED'], ['仓库、文件、暂存区或补丁选项已变化。请重新生成预览，核对范围后再操作。', 'The repository, files, index or patch options changed. Generate a new preview and review its scope before continuing.', 'check']],
  [['ASTRAGIT_GIT_PATCH_CHECK_FAILED'], ['补丁与当前内容或路径不匹配，本次未应用。请查看具体文件、路径前缀层数和 Git 原因，再重新预览。', 'The patch does not match the current contents or paths. It was not applied. Review the files, strip count and Git details, then preview again.']],
  [['ASTRAGIT_GIT_PATCH_FILE_INVALID', 'ASTRAGIT_GIT_PATCH_FILE_CHANGED'], ['补丁文件读取或保存内容无效，或文件已变化，请重新选择或生成补丁。', 'The patch file or save contents are invalid, or the file changed. Select or generate the patch again.']],
  [['ASTRAGIT_GIT_PATCH_DESKTOP_REQUIRED'], ['请在 AstraGit 桌面应用中选择或保存补丁文件。', 'Choose or save patch files in the AstraGit desktop app.']],
  [['ASTRAGIT_GIT_REPLAY_INVALID', 'ASTRAGIT_GIT_REPLAY_PARENT_INVALID'], ['请核对提交版本、父级来源和提交选项。', 'Review the commit, mainline parent and commit options.']],
  [['ASTRAGIT_GIT_REPLAY_PARENT_REQUIRED'], ['该提交有多个父级，请选择拣选或反向提交的来源，再核对文件范围。', 'This commit has multiple parents. Select the mainline parent and review the files before cherry-picking or reverting.']],
  [['ASTRAGIT_GIT_REPLAY_PREVIEW_CHANGED'], ['提交来源、父级、选项或本地内容已变化，请重新预览后执行。', 'The source commit, parent, options or local contents changed. Preview again before applying.']],
  [['ASTRAGIT_GIT_REPLAY_MANUAL_COMMIT_REQUIRED'], ['本次序列不自动提交。请先解决并暂存冲突，提交已应用的内容，再继续剩余提交。', 'This replay sequence does not commit automatically. Resolve and stage conflicts, commit the applied changes, then continue the remaining commits.']],
  [['ASTRAGIT_GIT_REPLAY_INDEX_DIRTY'], ['立即提交要求暂存区与当前提交一致。请先提交或贮藏现有暂存内容，或选择不立即提交。', 'Automatic commits require the index to match HEAD. Commit or stash existing staged contents first, or turn off automatic commits.']],
  [['ASTRAGIT_GIT_REPLAY_IN_PROGRESS', 'ASTRAGIT_GIT_REPLAY_CONFLICTED'], ['当前存在未完成的整合或冲突，请先解决、继续或终止当前操作。', 'An integration or conflict is already in progress. Resolve, continue or abort it before starting another operation.']],
  [['ASTRAGIT_GIT_ARCHIVE_INVALID', 'ASTRAGIT_GIT_ARCHIVE_FILE_INVALID'], ['请核对源码存档的版本、格式、相对目录及保存位置。', 'Check the source archive revision, format, relative folder and save location.']],
  [['ASTRAGIT_GIT_ARCHIVE_REVISION_INVALID'], ['所选版本不存在、不是提交或仓库尚无提交，请重新选择。', 'The revision is missing, is not a commit, or the repository has no commits yet. Choose another revision.']],
  [['ASTRAGIT_GIT_ARCHIVE_READ_FAILED'], ['Git 未能完整生成源码存档，请查看具体原因后重新核对版本。', 'Git could not create the complete source archive. Review the details and recheck the revision.']],
  [['ASTRAGIT_GIT_ARCHIVE_TIMEOUT'], ['源码存档超时，请稍后重试。', 'Source archiving timed out. Try again later.']],
  [['ASTRAGIT_GIT_ARCHIVE_BUSY'], ['已有源码存档正在导出，请等待完成或取消。', 'A source archive is already being exported. Wait for it to finish or cancel it.']],
  [['ASTRAGIT_GIT_ARCHIVE_SAVE_FAILED'], ['源码存档未能完成保存，请检查空间、权限和目标位置。', 'The source archive could not be saved. Check available space, permissions and the destination.']],
  [['ASTRAGIT_GIT_ARCHIVE_DESKTOP_REQUIRED'], ['请在 AstraGit 桌面应用中保存源码存档。', 'Save source archives in the AstraGit desktop app.']],
  [['ASTRAGIT_GIT_ARCHIVE_NOT_AVAILABLE'], ['应用正在退出，源码存档尚未开始，请重新打开应用后再试。', 'The app is quitting and archiving has not started. Reopen the app and try again.']],
  [['ASTRAGIT_GIT_PATCH_READ_FAILED', 'ASTRAGIT_GIT_PATCH_READ_INVALID', 'ASTRAGIT_GIT_PATCH_READ_REVISION_INVALID'], ['无法解析补丁或读取所选版本，请检查补丁格式、版本范围和 Git 详情。', 'The patch or selected revision could not be read. Review the patch format, revision scope and Git details.']],
  [['ASTRAGIT_GIT_PATCH_READ_TIMEOUT', 'ASTRAGIT_GIT_PATCH_READ_TOO_LARGE', 'ASTRAGIT_GIT_PATCH_READ_ENCODING'], ['补丁读取超时、内容过大或路径编码不受支持，请缩小范围并重新预览，或使用外部 Git 工具。', 'The patch read timed out, was too large, or used unsupported filename encoding. Narrow the scope and preview again, or use an external Git tool.']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_INVALID'], ['历史搜索条件或分页范围无效，请重新选择字段与分支范围。', 'The history search or page scope is invalid. Select the field and branch scope again.']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_EXPIRED'], ['历史查询已过期、应用服务已重启或条件已变化。请重新载入历史，建立新的完整查询范围。', 'The history query expired, the app service restarted, or its filters changed. Reload history to start a new complete scope.', 'retry']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_CHANGED'], ['Git 替代对象已变化，旧范围不能继续分页。请重新载入历史，核对新的提交关系。', 'Git replacement objects changed. Reload history to review the new commit relationships before continuing.', 'check']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_FAILED'], ['无法完整读取历史搜索结果，请重新载入并查看 Git 详情。', 'History search results could not be read completely. Reload and review the Git details.']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_TOO_LARGE'], ['本页提交元数据超出读取范围，请缩小分支范围或搜索条件。', 'The commit metadata exceeds the page read limit. Narrow the branch scope or search.']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_REVISION_INVALID'], ['历史分支或版本已不存在，或不是提交。请刷新并重新选择范围。', 'The history branch or revision is missing or is not a commit. Refresh and select the scope again.']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_TIMEOUT'], ['搜索完整历史超时，请缩小分支范围或使用更具体的条件。', 'Searching the complete history timed out. Narrow the branch scope or use a more specific search.', 'retry']],
  [['ASTRAGIT_GIT_HISTORY_QUERY_ENCODING'], ['提交元数据不是有效 UTF-8，无法完整显示历史搜索结果。请使用支持该编码的外部 Git 工具查看。', 'Commit metadata is not valid UTF-8. Use an external Git tool supporting that encoding to view the complete results.']],
  [['ASTRAGIT_GIT_FILE_HISTORY_INVALID'], ['请选择当前仓库内的文件与有效历史范围，不能读取 Git 元数据或仓库外路径。', 'Select a file and valid history range in this repository. Git metadata and outside paths cannot be read.']],
  [['ASTRAGIT_GIT_FILE_HISTORY_REVISION_INVALID'], ['所选版本不存在或不是提交，请重新选择历史版本。', 'The selected revision does not exist or is not a commit. Select another revision.']],
  [['ASTRAGIT_GIT_DIFF_READ_FAILED'], ['无法完整读取 Git 差异或文件清单。请重新载入并检查 Git 详情，不能据此判断仓库没有变动。', 'The Git diff or file list could not be read completely. Reload and inspect the Git details; this does not mean the repository is unchanged.', 'retry']],
  [['ASTRAGIT_GIT_DIFF_TOO_LARGE'], ['差异超过内置读取范围，请减少选择的文件或使用外部工具比较。', 'The diff exceeds the built-in read limit. Select fewer files or compare with an external tool.']],
  [['ASTRAGIT_GIT_DIFF_TIMEOUT'], ['读取差异超时，请缩小范围后重新载入。', 'Reading the diff timed out. Narrow the scope and reload.', 'retry']],
  [['ASTRAGIT_GIT_DIFF_ENCODING'], ['差异内容或文件名不是有效 UTF-8，无法完整显示。请使用支持该编码的外部工具。', 'Diff contents or filenames are not valid UTF-8. Use an external tool supporting that encoding.']],
  [['ASTRAGIT_GIT_DIFF_INCOMPLETE'], ['差异未完整读取，不能导出补丁。请缩小到所需文件并重新读取，或使用外部 Git 工具导出。', 'The diff is incomplete and cannot be exported as a patch. Narrow the scope and reload, or export with an external Git tool.']],
  [['ASTRAGIT_GIT_DIFF_MIXED_STAGES'], ['同一文件包含不同暂存阶段的差异，不能直接拼接导出。请在补丁导出中明确选择已暂存、未暂存或工作区范围。', 'The same file has changes from different staging states. Choose Staged, Unstaged or Working tree in patch export rather than concatenating these patches.']],
  [['ASTRAGIT_GIT_COMPARISON_INVALID'], ['请选择当前仓库中两个有效提交，明确比较的起点与终点。', 'Select two valid commits in this repository and specify the comparison direction.']],
  [['ASTRAGIT_GIT_STATE_READ_FAILED'], ['无法完整读取仓库状态、分支或引用，不能确认工作区干净。请重新载入并查看 Git 详情。', 'Repository state, branches or refs could not be read completely. A clean worktree has not been confirmed. Reload and review the Git details.', 'retry']],
  [['ASTRAGIT_GIT_STATE_LOCATION'], ['仓库目录已移动、不存在或不是目录。请在项目中重新选择实际仓库位置。', 'The repository folder moved, is missing, or is not a directory. Select its current location in the project.']],
  [['ASTRAGIT_GIT_STATE_ACCESS_DENIED'], ['无法访问仓库目录或 Git 元数据。请检查目录访问权限后重新载入。', 'The repository folder or Git metadata could not be accessed. Review folder permissions and reload.']],
  [['ASTRAGIT_GIT_STATE_OWNERSHIP'], ['Git 因目录所有权拒绝读取仓库。请核对仓库归属与 Git 详情后再处理。', 'Git refused to read the repository because of folder ownership. Review its ownership and Git details before proceeding.']],
  [['ASTRAGIT_GIT_INDEX_CORRUPT'], ['Git 暂存区索引无法读取，可能已损坏。请保留工作区文件并查看 Git 详情，修复前不要继续提交或切换。', 'The Git index could not be read and may be corrupt. Preserve working files and review the Git details before committing or switching.']],
  [['ASTRAGIT_GIT_STATE_TOO_LARGE'], ['仓库状态或引用清单超出内置读取范围，未返回不完整清单。请使用外部 Git 工具检查后再操作。', 'Repository state or refs exceed the built-in read limit. No incomplete list was returned. Inspect with an external Git tool before proceeding.']],
  [['ASTRAGIT_GIT_STATE_TIMEOUT'], ['读取 Git 仓库状态超时，请检查仓库及后台 Git 进程后重新载入。', 'Reading repository state timed out. Check the repository and background Git processes, then reload.', 'retry']],
  [['ASTRAGIT_GIT_STATE_ENCODING'], ['仓库路径、引用或提交元数据不是有效 UTF-8，内置界面无法完整核对。请使用支持该编码的外部工具。', 'Repository paths, refs or commit metadata are not valid UTF-8. Review them with an external tool supporting that encoding.']],
  [['ASTRAGIT_GIT_SMART_STATUS_UNCONFIRMED'], ['更新后的仓库状态未确认，先前本地修改仍保留为贮藏；没有继续自动恢复或删除贮藏。请刷新并核对分支、文件和贮藏后再决定下一步，避免重复更新或恢复。', 'Repository state after the update is unconfirmed. Earlier local changes remain saved as a stash; automatic restoration and stash deletion did not continue. Refresh and review the branch, files and stash before proceeding. Avoid repeating the update or restoration.', 'check']],
  [['ASTRAGIT_GIT_FILE_HISTORY_CHANGED'], ['读取期间文件、暂存区、当前提交或筛选范围发生变化。请重新载入，避免把旧归属对应到新内容。', 'The file, index, current commit or search scope changed during the read. Reload to avoid showing old attribution against new contents.', 'check']],
  [['ASTRAGIT_GIT_FILE_HISTORY_FAILED'], ['无法完整读取文件历史或代码归属，请重新载入并查看 Git 详情。', 'File history or line attribution could not be read completely. Reload and review the Git details.']],
  [['ASTRAGIT_GIT_FILE_HISTORY_TOO_LARGE'], ['历史元数据或差异超出内置读取范围，请缩小版本范围或使用外部 Git 工具查看。', 'History metadata or diff exceeds the built-in read limit. Narrow the revision range or use an external Git tool.']],
  [['ASTRAGIT_GIT_FILE_HISTORY_TIMEOUT'], ['读取文件历史超时，请缩小范围或稍后重新载入。', 'Reading file history timed out. Narrow the scope or reload later.', 'retry']],
  [['ASTRAGIT_GIT_FILE_HISTORY_ENCODING'], ['文件名或提交元数据不是有效 UTF-8，内置历史无法完整显示；请使用支持该编码的外部工具查看。', 'A filename or commit metadata is not valid UTF-8. Use an external tool supporting that encoding to view the complete history.']],
  [['ASTRAGIT_GIT_MERGE_FF_ONLY'], ['当前分支已经分叉，Git 的仅快进配置拒绝了合并。请查看历史，并在合并选项中确认是否允许创建合并提交。', 'The branches diverged, and Git’s fast-forward-only configuration refused the merge. Review the history and use Merge options to choose whether to allow a merge commit.']],
  [['ASTRAGIT_GIT_MERGE_TARGET_CHANGED'], ['合入分支或提交已变化，本次未合并。请关闭合并窗口并刷新，重新确认目标。', 'The destination branch or commit changed. No merge was performed. Close the merge dialog, refresh and confirm the destination again.', 'check']],
  [['ASTRAGIT_GIT_MERGE_SOURCE_CHANGED'], ['来源分支已变化，本次未合并。请关闭合并窗口并刷新，重新确认来源。', 'The source branch changed. No merge was performed. Close the merge dialog, refresh and confirm the source again.', 'check']],
  [['ASTRAGIT_GIT_TRACKING_PATH_INVALID'], ['请选择当前仓库内的有效文件或目录，不能操作 Git 元数据或仓库外路径。', 'Select valid files or directories within this repository, excluding Git metadata and outside paths.']],
  [['ASTRAGIT_GIT_TRACKING_INDEX_INVALID'], ['无法完整读取暂存区条目，请刷新并检查 Git 索引后再操作。', 'The index entries could not be read completely. Refresh and inspect the Git index before continuing.']],
  [['ASTRAGIT_GIT_STOP_TRACKING_NOT_TRACKED'], ['所选路径已不在索引中，请刷新后重新选择仍在跟踪的文件。', 'Some selected paths are no longer in the index. Refresh and select tracked files again.']],
  [['ASTRAGIT_GIT_STOP_TRACKING_CHANGED'], ['分支、目录范围或暂存版本已变化，本次未停止跟踪。请重新载入范围并确认。', 'The branch, directory scope or staged versions changed. Tracking was not stopped. Reload and confirm the scope again.', 'check']],
  [['ASTRAGIT_GIT_STOP_TRACKING_STAGED'], ['Git 拒绝移除与磁盘及 HEAD 都不同的暂存版本。请先核对所选文件；确认舍弃这些索引版本时，可勾选强制移除。磁盘文件会保留。', 'Git refused to remove staged versions that differ from both disk and HEAD. Review the files, then explicitly enable force removal if you want to discard those index versions. Disk files are kept.']],
  [['ASTRAGIT_GIT_IGNORED_QUERY_INVALID'], ['忽略文件查询范围无效，请重新选择目录或筛选条件。', 'The ignored-file query is invalid. Select a directory or filter again.']],
  [['ASTRAGIT_GIT_IGNORED_LIST_INVALID'], ['无法完整解析 Git 的忽略信息，请刷新并查看 Git 日志。', 'Git’s ignore information could not be parsed completely. Refresh and inspect the Git log.']],
  [['ASTRAGIT_GIT_IGNORED_PATH_CHANGED'], ['所选项或忽略规则已变化，请返回上级或刷新后重新选择。', 'The selected item or ignore rules changed. Go back or refresh and select it again.']],
  [['ASTRAGIT_GIT_IGNORED_LIST_CHANGED'], ['忽略文件清单已变化，请重新载入后继续浏览。', 'The ignored-file list changed. Reload it before continuing.', 'check']],
  [['ASTRAGIT_GIT_IGNORE_INVALID'], ['忽略规则或范围无效。请按 Git 忽略格式每行填写一条规则（最多 200 条、64 KiB）。', 'The ignore rules or scope are invalid. Enter one Git ignore rule per line, up to 200 rules and 64 KiB.']],
  [['ASTRAGIT_GIT_IGNORE_FILE_INVALID'], ['忽略文件路径不适用。请查看目标路径及详情，修正规则文件类型或链接后重新载入。', 'The ignore file path is not usable. Review the path and details, fix its file type or links, then reload.']],
  [['ASTRAGIT_GIT_IGNORE_CHANGED'], ['忽略文件或配置路径已变化，本次未追加规则。请重新载入并核对目标文件。', 'The ignore file or configured path changed. No rules were appended. Reload and review the destination file.']],
  [['ASTRAGIT_GIT_IGNORE_OUTCOME_UNKNOWN'], ['规则文件保存结果未确认。请检查该文件和 Git 状态后再操作，不要直接重复追加规则。', 'The ignore file save could not be confirmed. Inspect the file and Git status before appending the rules again.', 'check']],
  [['ASTRAGIT_GIT_FILE_ACTION_INVALID'], ['文件操作请求无效，请从当前仓库的文件菜单重新操作。', 'The file action is invalid. Use the current repository’s file menu.']],
  [['ASTRAGIT_GIT_FILE_ACTION_UNAVAILABLE'], ['此功能需要在 AstraGit 桌面应用中使用。', 'This feature requires the AstraGit desktop app.']],
  [['ASTRAGIT_GIT_FILE_OPEN_FAILED'], ['系统未能打开所选文件。请确认已安装适用的默认应用，并查看详情中的系统原因。', 'The system could not open the selected file. Check its default app and review the system error in the details.']],
  [['ASTRAGIT_GIT_FILE_MISSING'], ['所选文件已不存在，无法打开。可使用“在 Finder 中定位”查看其所在目录。', 'The selected file is missing. Use Reveal in Finder to view its containing directory.']],
  [['ASTRAGIT_GIT_FILE_NOT_FOUND'], ['该路径已不在仓库文件列表中，请刷新后重新选择。', 'The path is no longer in the repository file list. Refresh and select it again.']],
  [['ASTRAGIT_GIT_REBASE_HEAD_REQUIRED'], ['仓库尚无提交，无法交互变基。请先创建第一次提交。', 'There are no commits to rebase. Create the first commit first.']],
  [['ASTRAGIT_GIT_REBASE_RANGE_INVALID', 'ASTRAGIT_GIT_REBASE_BASE_NOT_ANCESTOR'], ['来源基点必须是当前 HEAD 的祖先；计划只整理此基点之后的提交。需要改变提交位置时，请另填“新基点”。', 'The source base must be an ancestor of the current HEAD. Only later commits are included. Use New base to change where they are replayed.']],
  [['ASTRAGIT_GIT_REBASE_RANGE_TOO_LARGE'], ['本次提交范围或说明总量过大。请选择更近的来源基点，分批整理；单次最多 2000 个提交。', 'The commit range or total message data is too large. Choose a closer source base and split the work. Each plan supports up to 2000 commits.']],
  [['ASTRAGIT_GIT_REBASE_PLAN_INVALID', 'ASTRAGIT_GIT_REBASE_MESSAGE_INVALID'], ['提交计划或说明不完整、包含无效内容或超过大小限制，未开始重放。请重新载入并核对；每项说明最多 128 KiB。', 'The plan or messages are incomplete, invalid, or too large. Replay did not start. Reload and review the plan. Each message supports up to 128 KiB.']],
  [['ASTRAGIT_GIT_REBASE_FIRST_COMBINED'], ['第一个保留的提交没有前项，不能向前合并。请将它改为保留、改说明或暂停编辑。', 'The first retained commit has no previous commit to combine into. Choose Pick, Reword or Edit.']],
  [['ASTRAGIT_GIT_REBASE_PREVIEW_CHANGED'], ['当前分支、提交、暂存区或磁盘内容已变化，尚未开始交互变基。请重新载入影响范围和计划后确认。', 'The branch, commits, index or disk contents changed. The interactive rebase did not start. Reload and review the scope and plan before confirming.', 'check']],
  [['ASTRAGIT_GIT_REBASE_NO_COMMITS'], ['来源基点后没有可整理的提交。请选择要整理的首个提交之前的基点。', 'No commits follow this source base. Select a base before the first commit you want to organize.']],
  [['ASTRAGIT_GIT_REBASE_LOCAL_CHANGES'], ['当前仓库还有未提交的跟踪修改，尚未开始变基。请先查看受影响文件，提交或贮藏后重新载入计划。', 'Tracked files have uncommitted changes. The rebase did not start. Review the affected files, commit or stash them, then reload the plan.']],
  [['ASTRAGIT_GIT_REBASE_MERGES_CONFIRMATION_REQUIRED'], ['范围内含有合并提交。当前计划会线性重放，移除合并节点及仅存在于合并提交中的改动。请核对并明确确认。', 'The range contains merge commits. Linear replay removes merge nodes and changes made only in merge commits. Review and explicitly confirm this effect.']],
  [['ASTRAGIT_GIT_REBASE_OBSTACLES_CONFIRMATION_REQUIRED'], ['重放路径与未跟踪、忽略文件或其他仓库数据重名。请先备份并核对预览，明确确认可能的覆盖或移除。', 'Replay paths overlap untracked or ignored files, or data in other repositories. Back up needed contents, review the preview, and explicitly confirm possible replacement or removal.']],
  [['ASTRAGIT_GIT_REBASE_RECOVERY_INVALID', 'ASTRAGIT_GIT_REBASE_PLAN_CHANGED'], ['交互变基恢复数据或原生计划已变化，本次未继续重放。请核对 Git 状态；可以在外部 Git 中处理，或在应用中终止当前变基。', 'The rebase recovery data or native plan changed. This continuation did not replay commits. Review Git state. Handle it in external Git or abort the current rebase in the app.', 'check']],
  [['ASTRAGIT_GIT_REBASE_EDIT_REQUIRED', 'ASTRAGIT_GIT_REBASE_EDIT_CHANGED'], ['当前不是有效的 edit 暂停步骤，或步骤、HEAD、暂存内容已变化。未修订提交；请刷新后重新打开当前步骤。', 'This is not a valid edit pause, or the step, HEAD or staged contents changed. No commit was amended. Refresh and reopen the current step.', 'check']],
  [['ASTRAGIT_GIT_RESET_MODE_INVALID', 'ASTRAGIT_GIT_RESET_PATH_INVALID'], ['重置方式或文件路径无效，未执行重置。请重新选择提交与重置方式。', 'The reset mode or file path is invalid. No reset was attempted. Select the commit and reset mode again.']],
  [['ASTRAGIT_GIT_RESET_PREVIEW_CHANGED'], ['当前分支、暂存区或文件内容已变化，未执行重置。请重新载入影响范围，核对后再确认。', 'The branch, index or file contents changed. No reset was attempted. Reload the affected scope and review it before confirming.', 'check']],
  [['ASTRAGIT_GIT_INTEGRATION_PREVIEW_CHANGED'], ['当前整合步骤或文件内容已变化，未执行跳过。请重新载入当前步骤并确认要舍弃的处理结果。', 'The integration step or file contents changed. Nothing was skipped. Reload the current step and review the work that will be discarded.', 'check']],
  [['ASTRAGIT_GIT_RESET_NESTED_CONFIRMATION_REQUIRED'], ['操作范围包含其他 Git 仓库的数据。请核对预览中的目录并明确确认影响后再操作。', 'This operation affects data in other Git repositories. Review the listed directories and explicitly confirm their impact.']],
  [['ASTRAGIT_GIT_RESET_SOFT_UNMERGED'], ['当前合并尚未结束或暂存区仍有冲突，Git 不允许 soft 重置。请先处理当前整合，或明确选择 mixed／hard。', 'Git cannot soft reset during a merge or with an unmerged index. Handle the current integration first, or explicitly choose mixed or hard.']],
  [['ASTRAGIT_GIT_RESET_OUTCOME_UNKNOWN'], ['重置命令已执行，但当前提交与确认目标不一致。请刷新并核对分支、文件与操作日志，不要直接重复重置。', 'The reset command ran, but the current commit differs from the reviewed target. Refresh and inspect the branch, files and operation log before repeating the reset.', 'check']],
  [['ASTRAGIT_GIT_INDEX_ENTRY_NOT_UPTODATE'], ['Git 拒绝更新某些暂存条目。请检查本地内容及 assume-unchanged／skip-worktree 标记，并刷新核对分支和文件；不要直接重复丢弃操作。', 'Git refused to update some index entries. Inspect local contents and assume-unchanged/skip-worktree flags, then refresh and verify the branch and files before repeating a discard.', 'check']],
  [['ASTRAGIT_GIT_BRANCH_NOT_MERGED'], ['分支尚未合入，普通删除已被阻止。请先查看提交；确认不再需要这些提交时，可在删除窗口勾选强制删除。', 'The branch is not fully merged, so normal deletion was blocked. Review its commits first. If they are no longer needed, select force deletion in the delete dialog.']],
  [['ASTRAGIT_GIT_BRANCH_IN_USE'], ['分支正在当前或其他工作区中使用，不能删除。请先到对应工作区切换分支，再重新删除。', 'The branch is checked out in this or another worktree and cannot be deleted. Switch branches in that worktree before deleting it.']],
  [['ASTRAGIT_GIT_BRANCH_REVIEW_CHANGED'], ['分支提交或跟踪关系已变化，本次修改未执行。请重新打开窗口，核对最新状态后再操作。', 'The branch commit or tracking relationship changed. No change was made. Reopen the dialog and review the current state.', 'check']],
  [['ASTRAGIT_GIT_REMOTE_BRANCH_CHANGED'], ['远程分支的版本与确认时不同，删除已被阻止。请抓取并查看该分支的最新提交，重新确认后再删除。', 'The remote branch differs from the reviewed version, so deletion was blocked. Fetch and review its latest commits, then confirm deletion again.', 'check']],
  [['ASTRAGIT_GIT_REMOTE_TARGET_CHANGED'], ['远程推送目标已变化，未执行删除。请重新打开删除窗口，核对目标地址后再操作。', 'The remote push destinations changed. Deletion was not attempted. Reopen the delete dialog and review the destination addresses.', 'check']],
  [['ASTRAGIT_GIT_REMOTE_DELETE_REJECTED'], ['服务器拒绝删除分支。请展开 Git 日志，检查分支保护、默认分支限制或服务端检查结果。', 'The server rejected branch deletion. Expand the Git log and review branch protection, default-branch restrictions or server checks.']],
  [['ASTRAGIT_GIT_REMOTE_DELETE_OUTCOME_UNKNOWN'], ['尚未确认远程删除的完整结果；部分目标可能已经执行。请逐一核对服务器分支，避免直接重复删除。', 'The complete remote deletion outcome is unconfirmed; some destinations may already have changed. Check each server branch before repeating deletion.', 'check']],
  [['ASTRAGIT_GIT_UPSTREAM_SELF', 'ASTRAGIT_GIT_UPSTREAM_INVALID'], ['请选择已存在且不同于自身的本地或远程跟踪分支作为上游。', 'Choose an existing local or remote-tracking branch other than the branch itself as its upstream.']],
  [['ASTRAGIT_GIT_SETTINGS_INVALID'], ['仓库设置参数无效，请重新载入设置后操作。', 'The repository settings request is invalid. Reload settings before continuing.']],
  [['ASTRAGIT_GIT_SETTINGS_STALE'], ['仓库配置已变化，本次设置未保存。请重新载入设置，核对后再保存。', 'Repository configuration changed. These settings were not saved. Reload and review before saving again.', 'check']],
  [['ASTRAGIT_GIT_IDENTITY_INVALID'], ['提交姓名或邮箱无效。请填写不含尖括号和换行的单行文字。', 'The identity is invalid. Enter a single line without angle brackets or line breaks.']],
  [['ASTRAGIT_GIT_REMOTE_NAME_INVALID'], ['远程名称无效，请使用有效的 Git 远程名称。', 'The remote name is invalid. Enter a valid Git remote name.']],
  [['ASTRAGIT_GIT_REMOTE_CHANGED'], ['远程已变化，或名称已被使用。请重新载入仓库设置后核对。', 'The remote changed, or its name is already in use. Reload repository settings and review.']],
  [['ASTRAGIT_GIT_REMOTE_INHERITED'], ['此远程继承自仓库外的 Git 配置。请在原配置中修改；本窗口只修改当前仓库的配置。', 'This remote is inherited from Git configuration outside this repository. Edit its original configuration; this dialog only changes repository configuration.']],
  [['ASTRAGIT_GIT_AMEND_HEAD_REQUIRED'], ['仓库还没有提交，无法修订上次提交。请先创建第一次提交。', 'There is no commit to amend. Create the first commit first.']],
  [['ASTRAGIT_GIT_AMEND_MESSAGE_INVALID'], ['修订说明不能为空、包含无效字节或超过 128 KiB。请检查完整说明后再提交，原提交尚未修订。', 'The amendment message must be nonempty, contain no invalid bytes, and fit within 128 KiB. Review the full message before submitting. The original commit was not amended.']],
  [['ASTRAGIT_GIT_AMEND_STALE'], ['当前分支、上次提交或暂存内容已变化，未执行修订。请重新打开修订窗口核对内容。', 'The branch, last commit or staged contents changed. Nothing was amended. Reopen the amend dialog and review the current contents.', 'check']],
  [['ASTRAGIT_CLONE_DESTINATION_NOT_EMPTY'], ['克隆目标不是空目录，未执行克隆。请选择新目录或空目录，已有文件不会被覆盖。', 'The clone destination is not empty. Cloning did not start. Choose a new or empty folder; existing files are kept.']],
  [['ASTRAGIT_REPOSITORY_ALREADY_INITIALIZED'], ['目标目录已经是 Git 仓库，未重新初始化。请直接打开该仓库，或选择其他目录。', 'The destination is already a Git repository and was not reinitialized. Open it directly or choose another folder.']],
  [['ASTRAGIT_REPOSITORY_SETUP_INVALID'], ['创建仓库的参数无效。请检查绝对目录、仓库地址、初始分支和克隆深度后重试。', 'The setup options are invalid. Check the absolute destination, source address, initial branch and clone depth.']],
  [['ASTRAGIT_GIT_REMOTE_URL_INVALID'], ['仓库地址无效。请输入有效的 HTTPS、SSH、Git 地址或本地仓库绝对路径。', 'The repository address is invalid. Enter an HTTPS, SSH or Git address, or an absolute local repository path.']],
  [['ASTRAGIT_GIT_REMOTE_CREDENTIALS_IN_URL'], ['仓库地址不能包含密码、令牌或查询参数。请使用系统 Git 凭据助手或 SSH 密钥认证。', 'The repository address must not contain passwords, tokens or query parameters. Authenticate with the system Git credential helper or an SSH key.']],
  [['ASTRAGIT_REPOSITORY_SETUP_CANCELLED'], ['仓库创建任务已停止。请检查目标目录，已生成的文件不会由应用自动删除。', 'Repository setup stopped. Review the destination; the app does not automatically delete generated files.']],
  [['ASTRAGIT_REPOSITORY_SETUP_INTERRUPTED', 'ASTRAGIT_REPOSITORY_SETUP_UNCONFIRMED'], ['尚未确认上次仓库创建的最终状态。请检查目标目录和 Git 进程；不会自动重新执行。', 'The previous setup outcome is unconfirmed. Check the destination and Git processes; the operation will not be restarted automatically.', 'check']],
  [['ASTRAGIT_REPOSITORY_SETUP_NOT_FOUND'], ['找不到对应的仓库创建任务。请重新连接并核对目标目录，不要重复创建。', 'The repository setup job could not be found. Reconnect and inspect the destination before starting another setup.', 'check']],
  [['ASTRAGIT_REPOSITORY_SETUP_CONFLICT'], ['任务标识与创建参数不一致。请先核对原任务，不会用新参数重复执行。', 'The job identity was reused with different options. Review the original job; it will not run again with changed options.']],
  [['ASTRAGIT_GIT_BRANCH_EXISTS'], ['本地分支名称已存在，未创建或切换分支。请使用不同名称，或在分支列表中切换到已有分支。', 'A local branch with this name already exists. No branch was created or switched. Choose another name, or switch to the existing branch in the branch list.']],
  [['ASTRAGIT_GIT_CHECKOUT_INTEGRATION_ACTIVE'], ['当前提交整合尚未结束，分支未切换。请查看文件状态，继续或终止当前整合后再切换。', 'A commit integration is still in progress. The branch was not switched. Review File Status and continue or abort the integration first.']],
  [['ASTRAGIT_GIT_CHECKOUT_STASH_OUTCOME_UNKNOWN'], ['贮藏步骤未确认完成，尚未执行分支切换。请刷新并检查工作区与贮藏列表，避免重复贮藏。', 'Stashing could not be confirmed, so the branch switch was not attempted. Refresh and review the working tree and stashes before trying again.', 'check']],
  [['ASTRAGIT_GIT_CHECKOUT_FAILED_STASH_PRESERVED'], ['本地修改已保存在贮藏中，但尚未确认切换完成。请刷新核对当前分支，再到贮藏区查看；贮藏未自动恢复或删除。', 'Local changes were saved in a stash, but the switch is unconfirmed. Refresh to check the current branch and review Stashes. The stash was not restored or deleted.', 'check']],
  // 启动目录的诊断路径与维护命令留在详情，主提示只说明阻止启动的原因。
  [['ASTRAGIT_DATA_ROOT_OFFLINE_ADOPTION_REQUIRED'], ['无法确认本地数据目录的归属，启动已停止。', 'Startup stopped because the local data folder could not be identified.']],
  // 工作安排表单复用后端明确的校验原因，用户可按提示修正草稿。
  [['请选择实际需要的成果类型。'], ['请为每份分工至少选择一种成果类型，再保存安排。', 'Select at least one output type for each assignment before saving the plan.']],
  [['请安排 1 到 12 个阶段。'], ['请安排 1 到 12 个阶段。', 'Create between 1 and 12 stages.']],
  [['每个阶段需要 1 到 24 份明确分工。'], ['每个阶段需要 1 到 24 份明确分工。', 'Each stage needs between 1 and 24 assignments.']],
  [['每个阶段至少需要一份必要分工。'], ['每个阶段至少需要一份必要分工。', 'Each stage needs at least one required assignment.']],
  [['请填写阶段名称。'], ['请填写阶段名称。', 'Enter a stage name.']],
  [['请填写分工目标。'], ['请填写分工目标。', 'Enter an assignment objective.']],
  [['请填写工作边界与完成标准。'], ['请填写工作边界与完成标准。', 'Enter the work scope and completion criteria.']],
  [['阶段推进方式无效。'], ['请重新选择阶段通过后的动作。', 'Select the action to take after the stage passes again.']],
  [['成果接纳方式无效。'], ['请重新选择成果接纳方式。', 'Select the output acceptance method again.']],
  [['分工内容无效。'], ['分工内容无法读取，请重新检查工作安排。', 'The assignment could not be read. Review the work plan.']],
  // 自动接纳的输入校验必须说明补齐方式，不把可纠正的表单错误显示为未知故障。
  [
    ['自动接纳需要至少一条明确的验证命令。', '验证命令不能为空。'],
    ['请至少填写一条验证命令，并移除空白行，再保存安排。', 'Enter at least one verification command and remove blank lines before saving the plan.'],
  ],
  [
    ['ASTRAGIT_CONVERSATION_READ_FAILED', 'ASTRAGIT_CONVERSATION_SNAPSHOT_V2_READ_FAILED', 'Snapshot V2 首屏身份、结构代次或事件水位不一致。'],
    ['会话内容暂时无法刷新', 'Conversation content could not be refreshed right now.', 'retry'],
  ],
  [['ASTRAGIT_CONVERSATION_HYDRATION_TIMEOUT'], ['对话读取超过 20 秒仍未完成，可重新加载对话。', 'The conversation took more than 20 seconds to load. Reload the conversation.', 'retry']],
  [['ASTRAGIT_CONVERSATION_REALTIME_OPEN_TIMEOUT'], ['对话内容已载入，但还未连上实时服务，暂时无法接收新回复。', 'The conversation is loaded, but the live service is not connected yet, so new replies cannot be received.', 'retry']],
  [
    ['ASTRAGIT_NATIVE_ACCEPTANCE_HYDRATION_PENDING'],
    ['暂时无法继续对话：AstraGit 尚未取得这次发送后的最新状态。请检查对话状态。', 'The conversation cannot continue until AstraGit receives the latest state after this send. Check the conversation status.', 'check'],
  ],
  [['ASTRAGIT_NATIVE_SUBMISSION_NOT_DISPATCHED'], ['这条消息尚未发送给 AI，正在等待发送确认。', 'This message has not been sent to the AI and is waiting for confirmation.']],
  // 响应解析失败不能证明发送失败，操作入口必须引导核对结果。
  [['ASTRAGIT_CODEX_RPC_PROTOCOL_ERROR'], ['Codex 的响应无法读取，暂时无法确认发送结果。请先检查会话状态。', 'The Codex response could not be read, so delivery is unconfirmed. Check the conversation status first.', 'check']],
  // 本地校验已知原因按完整文案识别，避免进入通用错误入口后丢失用户可解决的信息。
  [
    ['AstraGit 的文件编辑服务尚未连接。', 'AstraGit has not connected to the file editing service yet.'],
    ['AstraGit 的文件编辑服务尚未连接。', 'AstraGit has not connected to the file editing service yet.'],
  ],
  [
    ['原文件标签已经关闭。', 'The source tab is already closed.'],
    ['原文件标签已经关闭。', 'The source tab is already closed.'],
  ],
  [
    ['已达到 20 个打开文件上限，请先关闭一个标签。', 'The 20 open-file limit has been reached. Close a tab first.'],
    ['已达到 20 个打开文件上限，请先关闭一个标签。', 'The 20 open-file limit has been reached. Close a tab first.'],
  ],
  [
    ['请填写记忆标识、内容、来源和复核日期。', 'Enter the memory identifier, content, source, and review date.'],
    ['请填写记忆标识、内容、来源和复核日期。', 'Enter the memory identifier, content, source, and review date.'],
  ],
  [
    ['置信度必须位于 0 到 1。', 'Confidence must be between 0 and 1.'],
    ['置信度必须位于 0 到 1。', 'Confidence must be between 0 and 1.'],
  ],
  [
    ['这条记忆可能指导 AI 修改文件或其他应用，请先勾选确认。', 'This memory may guide the AI to change files or other apps. Select the confirmation before saving.'],
    ['这条记忆可能指导 AI 修改文件或其他应用，请先勾选确认。', 'This memory may guide the AI to change files or other apps. Select the confirmation before saving.'],
  ],
  [
    ['存储恢复服务尚未就绪。', 'Storage recovery is not available yet.'],
    ['存储恢复服务尚未就绪。', 'Storage recovery is not available yet.'],
  ],
  [
    ['项目模型速度偏好保存结果无效。', 'The saved project model speed preference is invalid.'],
    ['项目模型速度偏好保存结果无效。', 'The saved project model speed preference is invalid.'],
  ],
  [
    ['所选模型来源不明确或已经不可用，请重新选择模型后重试。', 'The selected model source is ambiguous or unavailable. Select the model again and retry.'],
    ['所选模型来源不明确或已经不可用，请重新选择模型后重试。', 'The selected model source is ambiguous or unavailable. Select the model again and retry.'],
  ],
  [
    ['工作目录已可用，但对话仍未连接到 AI 服务。', 'The working folder is available, but the conversation has not connected to the AI service.'],
    ['工作目录已可用，但对话仍未连接到 AI 服务。', 'The working folder is available, but the conversation has not connected to the AI service.'],
  ],
  [
    ['看板设置能力不可用。', 'Board settings are unavailable.'],
    ['看板设置能力不可用。', 'Board settings are unavailable.'],
  ],
  [
    ['无法载入看板配置。', 'Unable to load board settings.'],
    ['无法载入看板配置。', 'Unable to load board settings.'],
  ],
  [
    ['看板移动能力不可用。', 'Board move is unavailable.'],
    ['看板移动能力不可用。', 'Board move is unavailable.'],
  ],
  [
    ['已取消移动。', 'Move cancelled.'],
    ['已取消移动。', 'Move cancelled.'],
  ],
  [
    ['当前版本尚不支持启动自定义阶段。', 'Custom stages cannot be started in this version.'],
    ['当前版本尚不支持启动自定义阶段。', 'Custom stages cannot be started in this version.'],
  ],
  [
    ['找不到已验收交付物所属的对话。', 'The conversation associated with the accepted deliverable could not be found.'],
    ['找不到已验收交付物所属的对话。', 'The conversation associated with the accepted deliverable could not be found.'],
  ],
  [
    ['仓库已不在当前项目中。', 'The repository is no longer part of this project.'],
    ['仓库已不在当前项目中。', 'The repository is no longer part of this project.'],
  ],
  [
    ['目标模式暂不支持指定数字员工。请退出目标模式后再选择。', 'Goal mode does not support choosing a digital employee. Exit goal mode before selecting one.'],
    ['目标模式暂不支持指定数字员工。请退出目标模式后再选择。', 'Goal mode does not support choosing a digital employee. Exit goal mode before selecting one.'],
  ],
  [
    ['代码审查会话未被接受，请查看当前错误提示。', 'The code review conversation was not accepted. Check the current error notice.'],
    ['代码审查会话未被接受，请查看当前错误提示。', 'The code review conversation was not accepted. Check the current error notice.'],
  ],
  [
    ['无效的任务优先级。', 'Invalid task priority.'],
    ['无效的任务优先级。', 'Invalid task priority.'],
  ],
  [
    ['当前没有可处理的冲突。', 'No conflict is available.'],
    ['当前没有可处理的冲突。', 'No conflict is available.'],
  ],
  [
    ['当前操作暂时无法进入准备队列。', 'This operation cannot be queued yet.'],
    ['当前操作暂时无法进入准备队列。', 'This operation cannot be queued yet.'],
  ],
  [
    ['任务优先级更新能力不可用。', 'Task priority update is unavailable.'],
    ['任务优先级更新能力不可用。', 'Task priority update is unavailable.'],
  ],
  [['ASTRAGIT_ZENTAO_BAD_REQUEST'], ['请先填写此禅道连接的账号。', 'Enter the account for this ZenTao connection first.']],
  [['ASTRAGIT_ZENTAO_PASSWORD_MISSING'], ['禅道连接尚未保存密码，请填写密码后再验证。', 'The ZenTao connection has no saved password. Enter a password before verifying.']],
  [['ASTRAGIT_ZENTAO_API_UNAVAILABLE'], ['此禅道地址没有提供登录接口，请检查地址或联系管理员启用 REST API。', 'This ZenTao address has no sign-in endpoint. Check the address or ask the administrator to enable the REST API.']],
  [['ASTRAGIT_ZENTAO_HTTP_400'], ['禅道拒绝了登录请求的参数，请检查账号信息与实例配置。', 'ZenTao rejected the sign-in request parameters. Check the account information and instance settings.']],
  [
    ['ASTRAGIT_ZENTAO_HTTP_401', 'ASTRAGIT_ZENTAO_AUTH_FAILED'],
    ['禅道未接受登录信息，请检查账号和密码。', 'ZenTao did not accept the credentials. Check the account and password.'],
  ],
  [['ASTRAGIT_ZENTAO_HTTP_403'], ['禅道不允许当前账号访问，请检查账号权限。', 'ZenTao denied access to this account. Check its permissions.']],
  [['ASTRAGIT_ZENTAO_TOKEN_MISSING'], ['禅道响应中没有登录凭证，无法确认登录成功。请联系实例管理员检查配置。', 'ZenTao returned no sign-in token, so sign-in cannot be confirmed. Ask the instance administrator to check its configuration.']],
  [['ASTRAGIT_ZENTAO_HTTP_FAILED'], ['禅道服务返回了错误，无法完成登录检查。请查看详情中的响应状态。', 'The ZenTao service returned an error and sign-in could not be checked. See the response status in the details.']],
  [['ASTRAGIT_ZENTAO_TIMEOUT'], ['禅道未能及时响应，请检查服务地址和服务状态。', 'ZenTao did not respond in time. Check the service address and status.']],
  [['ASTRAGIT_ZENTAO_CONNECT_FAILED'], ['未能连接禅道，具体原因尚未确定。请查看错误详情。', 'ZenTao could not be reached, and the cause is unknown. See the error details.']],
  [
    ['ASTRAGIT_LONG_TERM_MEMORY_CANDIDATE_REJECTED'],
    ['此内容属于任务事实或一次性结果，不适合作为长期规则保存。请保留在对应任务中。', 'This content describes task facts or a one-time result and cannot be saved as a long-term rule. Keep it with the task.'],
  ],
  [['ASTRAGIT_LONG_TERM_MEMORY_CONFIRMATION_REQUIRED'], ['这条长期规则会影响后续操作，需要你明确确认后才能保存。', 'This long-term rule affects future actions and needs your explicit confirmation before it can be saved.']],
  [['ASTRAGIT_LONG_TERM_MEMORY_HEAD_CONFLICT'], ['这条记忆的当前版本与本次修改不一致，请载入最新记忆后再修改。', 'The current version of this memory does not match this edit. Load the latest memory before editing.']],
  [['ASTRAGIT_LONG_TERM_MEMORY_NOT_FOUND'], ['找不到要修改或移除的记忆，请刷新记忆列表。', 'The memory to edit or remove could not be found. Refresh the memory list.']],
  [['ASTRAGIT_TASK_WORK_TASK_TERMINAL'], ['任务已完成或取消，不能创建新工作项。请先重新打开任务。', 'The task is completed or cancelled and cannot accept new work. Reopen it first.']],
  [['ASTRAGIT_DIGITAL_EMPLOYEE_DISABLED'], ['这个数字员工已停用，请启用后再指派工作。', 'This digital employee is disabled. Enable it before assigning work.']],
  [['ASTRAGIT_DIGITAL_EMPLOYEE_AGENT_ENTRYPOINT_REQUIRED'], ['这个数字员工缺少可执行配置。请在员工设置中补齐配置并保存。', 'This digital employee has no executable configuration. Complete and save it in employee settings.']],
  [
    ['ASTRAGIT_TASK_WORK_SKILL_INVALID', 'ASTRAGIT_TASK_WORK_SKILL_UNAVAILABLE'],
    ['所选技能当前不可用，请重新选择技能。', 'The selected skill is unavailable. Select a skill again.'],
  ],
  [
    ['ASTRAGIT_TASK_WORK_ENVIRONMENT_INVALID', 'ASTRAGIT_TASK_WORK_LOCAL_BRANCH_INVALID', 'ASTRAGIT_TASK_WORK_SOURCE_REF_UNAVAILABLE'],
    ['所选任务分支或工作目录不可用。请重新选择可用分支或工作目录。', 'The selected task branch or working folder is unavailable. Select an available branch or folder.'],
  ],
  [['ASTRAGIT_TASK_WORK_ENVIRONMENT_CLOSED'], ['所选任务工作目录已经关闭，请选择其他目录或新建目录。', 'The selected task working folder is closed. Select another folder or create one.']],
  [
    ['ASTRAGIT_TASK_WORK_ENVIRONMENT_BUSY', 'ASTRAGIT_TASK_WORK_LOCAL_BRANCH_CHECKED_OUT', 'ASTRAGIT_TASK_WORK_LOCAL_BRANCH_MANAGED'],
    ['所选分支或目录正在被其他工作使用。请选择其他目录，或先完成现有工作。', 'Other work is using this branch or folder. Select another folder or finish the existing work first.'],
  ],
  [['ASTRAGIT_TASK_WORK_REPOSITORY_REVISION_REQUIRED'], ['未能读取完整项目仓库信息，暂时不能启动。请刷新仓库列表。', 'The project repository information could not be fully read, so work cannot start. Refresh the repository list.']],
  [
    ['ASTRAGIT_TASK_WORK_CONTEXT_DELIVERABLE_INVALID'],
    ['所选交付物尚未验收或不属于这项任务。请选择本任务中已验收的交付物。', 'The selected deliverable is not accepted or belongs to another task. Select an accepted deliverable from this task.'],
  ],
  [['ASTRAGIT_TASK_WORK_MODEL_UNAVAILABLE'], ['项目中没有可用的所选模型。请在项目的“可用模型”中启用模型后重新选择。', 'The selected model is unavailable in this project. Enable it under the project’s Available models, then select it again.']],
  [['ASTRAGIT_TASK_WORK_REASONING_NOT_ALLOWED'], ['当前模型不支持所选推理强度，请选择支持的强度。', 'The model does not support the selected reasoning effort. Select a supported level.']],
  [['ASTRAGIT_TASK_WORK_SERVICE_TIER_NOT_ALLOWED'], ['当前模型不支持所选服务速率，请选择支持的选项。', 'The model does not support the selected service tier. Select a supported option.']],
  [['ASTRAGIT_TASK_WORK_COMMAND_PARAMETER_REQUIRED'], ['有必填命令参数尚未填写。请补齐表单中的必填项；详情中列出了对应参数。', 'Required command parameters are missing. Complete the required form fields; the details identify the parameters.']],
  [
    ['ASTRAGIT_TASK_WORK_COMMAND_PARAMETER_INVALID', 'ASTRAGIT_TASK_WORK_COMMAND_PARAMETER_UNKNOWN'],
    ['命令参数的类型不正确或包含未定义项。请按命令表单重新填写，并查看详情中的参数名称。', 'A command parameter has the wrong type or is not defined. Enter values using the command form and check the parameter names in the details.'],
  ],
  [
    [
      'ASTRAGIT_GIT_COMMAND_OUTCOME_UNKNOWN',
      'ASTRAGIT_TASK_WORK_OUTCOME_UNKNOWN',
      'ASTRAGIT_TASK_WORK_STOP_OUTCOME_UNKNOWN',
      'ASTRAGIT_AUTOMATION_DISPATCH_OUTCOME_UNKNOWN',
      'ASTRAGIT_WORKSPACE_GIT_COMMAND_OUTCOME_UNKNOWN',
      'ASTRAGIT_EXECUTION_HOST_STOP_OUTCOME_UNKNOWN',
    ],
    ['上次操作的结果尚未确认，AstraGit 已暂停继续执行，避免重复操作。请检查实际处理状态。', 'The previous action’s result is unconfirmed. AstraGit paused further execution to avoid duplicate actions. Check the actual processing state.'],
  ],
  [
    ['ASTRAGIT_PROJECT_CONVERSATION_START_PERSIST_FAILED', 'ASTRAGIT_NATIVE_CONVERSATION_START_PERSIST_FAILED', 'ASTRAGIT_CONVERSATION_COMMAND_PERSIST_FAILED', 'ASTRAGIT_CONVERSATION_COMMAND_STORAGE_UNAVAILABLE'],
    ['AstraGit 无法记录这次操作，已停止继续执行。请查看本机存储错误详情。', 'AstraGit could not record this action and stopped further execution. See the local storage error details.'],
  ],
  [['ASTRAGIT_PROJECT_SOURCE_SYMLINK_READ_ONLY'], ['这是指向其他位置的链接文件，只能查看。请打开原文件后修改。', 'This file links to another location and can only be viewed here. Open the original file to edit it.']],
  [['ASTRAGIT_PROJECT_SOURCE_CONFLICT'], ['文件已被其他应用修改，本次保存已停止。请重新加载最新内容，或另存为其他文件。', 'Another app changed the file, so this save was stopped. Reload the latest content or save to another file.']],
  [['ASTRAGIT_PROJECT_SOURCE_TOO_LARGE'], ['文件超过 2 MiB，无法在内置编辑器中保存。请使用外部编辑器。', 'The file exceeds 2 MiB and cannot be saved in the built-in editor. Use an external editor.']],
  [['ASTRAGIT_PROJECT_SOURCE_MOVE_DESCENDANT'], ['文件夹不能移动到自身内部，请选择其他位置。', 'A folder cannot be moved inside itself. Choose another location.']],
  [
    ['ASTRAGIT_PROJECT_SOURCE_ROOT_INVALID', 'ASTRAGIT_PROJECT_WORKSPACE_PATH_INVALID'],
    ['项目目录不存在或无法访问。请检查目录位置和访问权限。', 'The project folder does not exist or cannot be accessed. Check its location and permissions.'],
  ],
  [
    ['ASTRAGIT_PROJECT_SOURCE_PATH_FORBIDDEN', 'ASTRAGIT_PROJECT_WORKSPACE_PATH_OUTSIDE_CONTAINER'],
    ['所选路径位于项目目录之外。请在项目目录内选择文件或文件夹。', 'The selected path is outside the project folder. Select a file or folder within the project.'],
  ],
  [['ASTRAGIT_PROJECT_SOURCE_NOT_FILE'], ['所选对象不是普通文件，请重新选择文件。', 'The selected item is not a regular file. Select a file again.']],
  [['ASTRAGIT_PROJECT_SOURCE_NOT_DIRECTORY'], ['所选对象不是文件夹，请重新选择文件夹。', 'The selected item is not a folder. Select a folder again.']],
  [['ASTRAGIT_PROJECT_SOURCE_NAME_INVALID'], ['文件或文件夹名称无效，请检查名称中是否有不允许的字符。', 'The file or folder name is invalid. Check it for unsupported characters.']],
  [['ASTRAGIT_PROJECT_SOURCE_TARGET_EXISTS'], ['目标位置已有同名文件或文件夹。请修改名称或选择其他位置。', 'A file or folder with this name already exists at the destination. Change the name or choose another location.']],
  [['ASTRAGIT_PROJECT_SHARED_PATH_TOO_BROAD'], ['不能将整个项目设为共享写入目录。请只选择需要共享的子目录。', 'The whole project cannot be shared for writing. Select only the subfolders that need to be shared.']],
  [
    ['ASTRAGIT_PROJECT_WORKSPACE_PATH_DUPLICATE', 'ASTRAGIT_PROJECT_WORKSPACE_PATH_OVERLAP'],
    ['共享目录重复或互相包含，请移除重复项或重叠的目录。', 'Shared folders are duplicated or contain one another. Remove duplicate or overlapping entries.'],
  ],
  [['ASTRAGIT_GIT_COMMIT_REQUIRED'], ['请先选择要查看的提交。', 'Select a commit to view.']],
  // Git 已知状态分别说明处理方式；超时和通用失败均先核对结果，不建议直接重做。
  [['ASTRAGIT_GIT_AUTH_REQUIRED'], ['Git 未通过远端身份验证，或当前凭据没有仓库访问权限。请检查远端地址，以及系统 Git 使用的 SSH 密钥或 HTTPS 凭据。', 'Git could not authenticate with the remote, or its credentials do not have repository access. Check the remote URL and the SSH key or HTTPS credentials used by Git.']],
  [['ASTRAGIT_GIT_WINDOWS_CREDENTIAL_STORE'], ['当前 Windows 会话无法使用 Git 凭据库。SSH 工作区可通过「登录 Git 远端」验证此仓库的凭据。', 'The Git credential store is unavailable in this Windows session. In an SSH workspace, use Sign in to Git remote to verify credentials for this repository.']],
  [['ASTRAGIT_GIT_LOCAL_CREDENTIAL_UNAVAILABLE'], ['本机 Git 未返回此远端的可用凭据。请选择手动输入 Git 用户名和密码或访问令牌。', 'Local Git returned no usable credentials for this remote. You can enter the Git username and password or access token manually.']],
  [['ASTRAGIT_GIT_REMOTE_SIGN_IN_CHANGED'], ['Git 远端地址已变化。请刷新仓库并核对地址后重新登录。', 'The Git remote URL changed. Refresh the repository, check the URL, and sign in again.']],
  [['ASTRAGIT_GIT_REMOTE_SIGN_IN_INVALID'], ['请检查 Git 远端地址、用户名和密码或访问令牌。', 'Check the Git remote URL, username, and password or access token.']],
  [['ASTRAGIT_GIT_REMOTE_SIGN_IN_HTTP'], ['请确认此远端的 HTTP 地址和凭据传输方式。', 'Confirm the HTTP remote URL and how credentials will be sent.']],
  [['ASTRAGIT_GIT_BUSY'], ['这个代码仓库正在处理另一项操作，请等待完成后再继续。', 'Another action is running in this repository. Wait for it to finish before continuing.']],
  [['ASTRAGIT_SSH_WORKSPACE_HOST_INVALID'], ['请输入 SSH 主机别名或用户名@主机。', 'Enter an SSH host alias or user@host.']],
  [['ASTRAGIT_SSH_WORKSPACE_PATH_INVALID'], ['请输入开发机上的绝对目录路径。', 'Enter an absolute directory path on the development machine.']],
  [['ASTRAGIT_SSH_WORKSPACE_DIRECTORY_MISSING'], ['无法进入远程目录，请检查路径及权限。', 'The remote directory could not be opened. Check the path and permissions.']],
  [['ASTRAGIT_SSH_WORKSPACE_ROOT_REQUIRED'], ['请选择远程 Git 工作区的根目录。', 'Choose the root of the remote Git working tree.']],
  [['ASTRAGIT_SSH_WORKSPACE_GIT_MISSING'], ['找不到开发机上的 Git，请检查 SSH 会话的 PATH。', 'Git was not found on the development machine. Check the SSH session’s PATH.']],
  [['ASTRAGIT_SSH_WORKSPACE_WINDOWS_GIT_REQUIRED'], ['找不到 Windows 开发机上的 Git Bash。请检查 Git for Windows 安装。', 'Git Bash could not be found on the Windows host. Check the Git for Windows installation.']],
  [['ASTRAGIT_SSH_WORKSPACE_CLIENT_MISSING'], ['系统找不到 OpenSSH 客户端。请在本机终端确认 ssh 可用。', 'The OpenSSH client was not found. Check that ssh works in your local terminal.']],
  [['ASTRAGIT_SSH_WORKSPACE_NODE_REQUIRED'], ['请在开发机安装 Node.js 22.14 或更新版本，并确认 SSH 会话可以运行 node。', 'Install Node.js 22.14 or later on the development machine and check that node is available in the SSH session.']],
  [['ASTRAGIT_SSH_WORKSPACE_START_FAILED'], ['开发机上的 AstraGit 工作台未能启动。请查看详情，核对 Node.js 和用户目录权限。', 'The AstraGit workbench could not start on the development machine. Check the details, Node.js and the home directory permissions.']],
  [['ASTRAGIT_SSH_WORKSPACE_CONNECTION'], ['SSH 连接失败。请在本机终端使用同一个主机地址检查连接、主机密钥和认证。', 'The SSH connection failed. Use the same host in your local terminal to check the connection, host key, and authentication.']],
  [['ASTRAGIT_SSH_WORKSPACE_AUTH_REQUIRED'], ['SSH 登录失败。请使用开发机配置的认证方式重新登录。', 'SSH sign-in failed. Sign in again using the authentication method configured on the development machine.']],
  [['ASTRAGIT_SSH_WORKSPACE_PASSWORD_REJECTED'], ['开发机拒绝了 SSH 密码，请核对后重试。', 'The development machine rejected the SSH password. Check it and try again.']],
  [['ASTRAGIT_SSH_WORKSPACE_PASSWORD_INVALID'], ['请输入有效的 SSH 密码。', 'Enter a valid SSH password.']],
  [['ASTRAGIT_SSH_WORKSPACE_PASSWORD_UNAVAILABLE'], ['当前系统无法从 AstraGit 发起 SSH 密码登录。请使用本机已配置的 SSH 密钥。', 'AstraGit could not start password sign-in on this system. Use a configured SSH key.']],
  [['ASTRAGIT_SSH_WORKSPACE_PASSWORD_TARGET_CHANGED'], ['SSH 正在为另一个主机请求密码，请在本机终端检查跳板机和目标主机的配置。', 'SSH is asking for a password for a different host. Check the jump host and destination settings in your local terminal.']],
  [['ASTRAGIT_SSH_WORKSPACE_HOST_KEY_REQUIRED'], ['SSH 主机密钥未通过校验。请先在本机终端核对开发机的 SSH 主机密钥。', 'The SSH host key could not be verified. Verify the development machine’s SSH host key in your local terminal.']],
  [['ASTRAGIT_SSH_WORKSPACE_PROTOCOL'], ['无法完整读取远程工作区。请确认 SSH 会话可以运行 Git。Windows 开发机还需提供 PowerShell 和 Git Bash。', 'The remote workspace response was incomplete. Confirm that the SSH session can run Git. Windows hosts also need PowerShell and Git Bash.']],
  [['ASTRAGIT_SSH_WORKSPACE_TIMEOUT'], ['等待远程工作区响应超时，请检查连接后刷新。', 'The remote workspace did not respond in time. Check the connection and refresh.']],
  [['ASTRAGIT_SSH_WORKSPACE_WRITE_UNKNOWN'], ['远程 Git 操作结果尚未确认。请刷新并核对开发机上的状态，再决定是否重试。', 'The result of the remote Git action is unconfirmed. Refresh and check the state on the development machine before retrying.', 'check']],
  [['ASTRAGIT_SSH_WORKSPACE_OUTPUT_LIMIT'], ['远程 Git 返回的内容超出读取限制。', 'Remote Git output exceeded the read limit.']],
  [['ASTRAGIT_SSH_WORKSPACE_MOVED'], ['远程目录指向已变化，请核对路径并重新连接工作区。', 'The remote directory now points somewhere else. Verify the path and reconnect the workspace.']],
  [['ASTRAGIT_SSH_WORKSPACE_NOT_FOUND'], ['该 SSH 工作区已不在项目列表中。', 'This SSH workspace is no longer in the project list.']],
  [['ASTRAGIT_SSH_WORKSPACE_BUSY'], ['该 SSH 工作区正在执行 Git 操作，请等待完成。', 'A Git action is running in this SSH workspace. Wait for it to finish.']],
  [['ASTRAGIT_SSH_WORKSPACE_UPSTREAM_REQUIRED'], ['请先为当前分支设置上游再拉取。', 'Set an upstream for the current branch before pulling.']],
  [['ASTRAGIT_SSH_WORKSPACE_ACTION_INVALID'], ['SSH 工作区操作参数无效，请核对所填内容。', 'The SSH workspace action has invalid input. Review the values and try again.']],
  [['ASTRAGIT_SSH_WORKSPACE_IDENTITY_REQUIRED'], ['开发机上的 Git 尚未配置提交者姓名或邮箱。请在远程仓库中配置后重试。', 'Git on the development machine has no committer name or email. Configure the identity in the remote repository and try again.']],
  [['ASTRAGIT_LOCAL_API_MUTATION_OUTCOME_UNKNOWN'], ['操作请求已超时，执行结果尚未确认。请先刷新并核对当前状态，再决定是否重试，避免重复操作。', 'The action request timed out and its result is unconfirmed. Refresh and check the current state before deciding whether to retry, to avoid repeating an action.', 'check']],
  [['ASTRAGIT_GIT_ACTION_REFRESH_FAILED'], ['Git 操作已执行，但刷新最新仓库状态失败。请先刷新并核对当前状态，不要重复执行刚才的 Git 操作。', 'The Git action ran, but refreshing the latest repository state failed. Refresh and check the current state without repeating the Git action.', 'check']],
  [['ASTRAGIT_GIT_ACTION_STATE_READ_FAILED'], ['Git 命令已结束，但未能读取执行后的仓库状态，结果尚未确认。请先刷新仓库和操作历史并核对结果，不要重复执行刚才的 Git 操作。', 'The Git command ended, but its resulting repository state could not be read, so the result is unconfirmed. Refresh the repository and operation history to check the result without repeating the Git action.', 'check']],
  [['ASTRAGIT_GIT_EXECUTABLE_MISSING'], ['找不到 Git 程序。请安装 Git，并确认 AstraGit 可以访问该程序后重新操作。', 'The Git executable could not be found. Install Git and make sure AstraGit can access it before trying again.']],
  [['ASTRAGIT_GIT_IDENTITY_REQUIRED'], ['Git 尚未配置提交者姓名或邮箱，本次提交未完成。请打开仓库设置，保存姓名和邮箱后重新提交。', 'Git has no committer name or email configured, so the commit did not complete. Open repository settings, save a name and email, then commit again.']],
  [['ASTRAGIT_GIT_NOTHING_TO_COMMIT'], ['当前没有可提交的更改。请检查已暂存文件或所选提交范围。', 'There are no changes to commit in the current scope. Check the staged files or selected commit scope.']],
  [['ASTRAGIT_GIT_INDEX_LOCKED'], ['Git 无法取得仓库锁。可能有其他 Git 操作正在运行，也可能留下了旧锁文件。请先确认其他 Git 操作已结束，再按详情核查锁文件。', 'Git could not acquire a repository lock. Another Git operation may be running, or a stale lock may remain. Confirm that other Git operations have ended before inspecting the lock file shown in the details.']],
  [['ASTRAGIT_GIT_HOOK_SELECTION_CHANGED'], ['提交钩子暂存了未勾选的文件，本次提交已被阻止。请调整钩子，或刷新文件状态后重新确认提交范围。', 'A commit hook staged files outside your selection, so the commit was blocked. Adjust the hook, or refresh the file state and review the commit scope again.']],
  [['ASTRAGIT_GIT_HOOK_REJECTED'], ['Git 钩子检查未通过，操作未完成。请查看详情修正检查错误，并刷新文件状态后再重新操作。', 'A Git hook check failed, so the action did not complete. Fix the check reported in the details and refresh the file state before trying again.']],
  [['ASTRAGIT_GIT_SIGNING_FAILED'], ['Git 签名失败，操作未完成。请检查 Git 签名配置、签名密钥及所需的解锁授权；具体错误可查看详情。', 'Git signing failed, so the action did not complete. Check the signing configuration, signing key, and any required unlock approval. See the details for the signing error.']],
  [['ASTRAGIT_GIT_PUSH_NON_FAST_FORWARD', 'ASTRAGIT_TASK_REMOTE_DIVERGED'], ['远端分支包含本地尚未合入的提交，推送被拒绝。请先抓取并核对分支差异，合并或变基后再推送。', 'The remote branch contains commits that are not integrated locally, so the push was rejected. Fetch and review the branch differences, then merge or rebase before pushing again.']],
  [['ASTRAGIT_GIT_REMOTE_REJECTED'], ['远端服务器拒绝了推送。请查看详情，检查分支保护、仓库权限及远端检查要求，再核对哪些引用已更新。', 'The remote server rejected the push. Check the details for branch protection, repository permissions, or remote checks, and verify which refs were updated.']],
  [['ASTRAGIT_GIT_HTTP_502'], ['Git 请求收到 HTTP 502（Bad Gateway）。请检查代理和 Git 服务器。如果内网仓库直连正常，请将 Git 主机名加入代理例外。若刚才在推送，请先核对远端分支。', 'The Git request received HTTP 502 (Bad Gateway). Check the proxy and Git server. If direct access to an internal repository works, add its hostname to the proxy bypass list. If you were pushing, verify the remote branch before retrying.', 'check']],
  [['ASTRAGIT_GIT_NETWORK_FAILED'], ['Git 无法连接远端，或连接在完整响应前中断。请检查网络、代理及服务器状态；如果刚才在推送，请先核对远端分支是否已更新。', 'Git could not reach the remote, or the connection ended before a complete response was received. Check the network, proxy, and server. If this happened during a push, verify the remote branch before trying again.', 'check']],
  [['ASTRAGIT_GIT_SSH_HELPER_MISSING'], ['应用的临时 SSH 代理已失效，无法建立本次连接。请完全退出 AstraGit 后重新打开，再刷新仓库并核对远端状态后重试。', 'The app’s temporary SSH proxy helper is no longer available, so this connection could not start. Fully quit and reopen AstraGit, then refresh the repository and verify the remote state before retrying.', 'check']],
  [['ASTRAGIT_GIT_SSH_PROXY_PROTOCOL'], ['SSH 代理客户端拒绝了成功的连接响应（HTTP 200），存在握手协议兼容问题。请更新 AstraGit；若使用自定义 ProxyCommand，请检查其代理客户端。刷新仓库无法修复此问题。', 'The SSH proxy client rejected a successful HTTP 200 response because of a protocol compatibility problem. Update AstraGit; if you use a custom ProxyCommand, check its proxy client. Refreshing the repository cannot fix this problem.', 'check']],
  [['ASTRAGIT_GIT_SSH_PROXY_FAILED'], ['SSH 代理未能建立连接。请检查代理服务、代理认证及目标地址，并查看详情中的代理响应。若刚才在推送，请先核对远端状态。', 'The SSH proxy could not establish the connection. Check the proxy service, proxy authentication and destination, and inspect the proxy response in the details. If you were pushing, verify the remote state before retrying.', 'check']],
  [['ASTRAGIT_GIT_CONFLICT_PATH_UNSAFE'], ['冲突文件路径无效或经过链接目录，不能在这里安全编辑。请在仓库中核对实际路径，使用外部工具处理后暂存。', 'The conflict path is invalid or passes through a linked directory, so it cannot be safely edited here. Verify the actual repository path and resolve and stage the file using an external tool.']],
  [['ASTRAGIT_GIT_CONFLICT_NOT_FOUND'], ['该文件已不处于未解决冲突状态。请刷新仓库，确认最新文件与暂存状态。', 'This file is no longer an unresolved conflict. Refresh the repository and check the latest file and index state.', 'check']],
  [['ASTRAGIT_GIT_CONFLICT_STALE', 'ASTRAGIT_GIT_CONFLICT_BLOCK_STALE'], ['冲突文件、当前提交或暂存版本已变化，本次草稿未写入。请保留草稿，重新载入冲突文件并核对最新内容。', 'The conflicted file, current commit, or index version changed, so this draft was not written. Keep the draft, reload the conflict, and review the latest contents.', 'check']],
  [['ASTRAGIT_GIT_CONFLICT_INPUT_INVALID', 'ASTRAGIT_GIT_CONFLICT_CHOICE_INVALID', 'ASTRAGIT_GIT_CONFLICT_MARKER_SIZE_INVALID'], ['冲突保存参数或版本凭据无效。请保留草稿并重新载入冲突文件，核对内容后再保存。', 'The conflict save parameters or version token are invalid. Keep the draft and reload the conflict, then review it before saving again.', 'check']],
  [['ASTRAGIT_GIT_CONFLICT_TEXT_UNSUPPORTED'], ['该冲突涉及二进制文件、子模块或符号链接，无法在文本编辑器中保存。请使用外部工具处理，并在确认结果后暂存。', 'This conflict involves a binary file, submodule, or symbolic link and cannot be saved in the text editor. Resolve it using an external tool, then review and stage the result.']],
  [['ASTRAGIT_GIT_CONFLICT_CONTENT_INVALID'], ['冲突结果不是有效的 UTF-8 文本、包含空字符或超出大小限制，无法保存。请检查草稿，或使用外部工具处理。', 'The conflict result is not valid UTF-8 text, contains a null character, or exceeds the size limit and cannot be saved. Review the draft or resolve it using an external tool.']],
  [['ASTRAGIT_GIT_CONFLICT_MARKERS_REMAIN'], ['结果中仍有未处理或格式不完整的冲突标记，不能标记为已解决。请继续处理所有冲突块，并检查手工编辑后的标记。', 'Unresolved or malformed conflict markers remain, so the file cannot be marked resolved. Resolve every conflict block and check any manually edited markers.']],
  [['ASTRAGIT_GIT_CONFLICT_READ_FAILED'], ['无法读取或核对当前冲突版本。请刷新仓库并重新载入冲突文件；已有草稿请先保留。', 'The current conflict versions could not be read or verified. Keep any existing draft, refresh the repository, and reload the conflict.', 'check']],
  [['ASTRAGIT_GIT_UNMERGED_FILES', 'ASTRAGIT_GIT_CONFLICTS_REMAIN'], ['仓库仍有未解决的冲突，操作未能继续。请处理冲突文件，并在确认内容后暂存；如有正在进行的提交整合，再继续或中止该流程。', 'The repository still has unresolved conflicts, so the action could not continue. Resolve the files and stage them after reviewing their contents. If a commit integration is in progress, continue or abort that operation.']],
  [['ASTRAGIT_GIT_LOCAL_CHANGES_BLOCKED'], ['本地修改或未跟踪文件会被此次操作覆盖，Git 已停止执行。请先提交、贮藏（未跟踪文件需勾选包含），或备份并移开相关文件，再重新操作。', 'Local changes or untracked files would be overwritten, so Git stopped the action. Commit or stash them (include untracked files when needed), or back up and move the affected files before trying again.']],
  [['ASTRAGIT_GIT_SMART_OPERATION_FAILED_RESTORED'], ['更新未完成，自动贮藏的本地修改已恢复。请刷新并核对仓库状态，再查看详情处理更新失败的原因。', 'The update did not complete, and the automatically stashed local changes were restored. Refresh and check the repository state, then review the details to resolve the update failure.', 'check']],
  [['ASTRAGIT_GIT_SMART_OPERATION_FAILED_STASH_PRESERVED'], ['更新未完成，自动贮藏的本地修改仍保留在贮藏中。请先核对当前分支和冲突状态，并查看详情中的贮藏记录；不要重复更新或删除该贮藏。', 'The update did not complete, and the automatically stashed local changes remain in the stash. Check the current branch and conflicts, then inspect the stash identified in the details. Do not repeat the update or delete that stash yet.', 'check']],
  [['ASTRAGIT_GIT_SMART_OPERATION_FAILED'], ['更新未完成。请刷新并核对当前分支、冲突及贮藏状态，再查看详情确认本地修改的保存与恢复情况。', 'The update did not complete. Refresh and check the current branch, conflicts, and stash, then inspect the details to confirm how local changes were saved or restored.', 'check']],
  [['ASTRAGIT_GIT_SMART_RESTORE_FAILED'], ['更新命令已完成，但本地修改尚未完整恢复，自动贮藏仍保留。请刷新并检查当前分支、文件及冲突状态，再按详情核查贮藏；不要重复更新或删除该贮藏。', 'The update command completed, but local changes were not fully restored. The automatic stash was preserved. Refresh and check the branch, files, and conflicts, then inspect the stash in the details. Do not repeat the update or delete that stash yet.', 'check']],
  [['ASTRAGIT_GIT_INTEGRATION_ACTIVE'], ['仓库正在进行合并、变基或其他提交整合，不能开始此次操作。请先查看文件状态，处理冲突后继续，或中止当前整合。', 'A merge, rebase, or another commit integration is in progress, so this action cannot start. Check the file state, resolve conflicts and continue, or abort the current integration.']],
  [['ASTRAGIT_GIT_INTEGRATION_CHANGED'], ['提交整合状态已变化，本次操作未继续。请刷新仓库状态后再选择对应操作。', 'The commit integration state changed, so this action did not continue. Refresh the repository state and select the appropriate action again.']],
  [['ASTRAGIT_GIT_SELECTION_CHANGED'], ['所选文件、分支或提交已变化，本次操作未继续。请刷新文件和仓库状态，重新核对操作范围。', 'The selected files, branch, or commit changed, so this action did not continue. Refresh the file and repository state, then review the action scope again.', 'check']],
  [['ASTRAGIT_GIT_DIRTY'], ['工作区还有未提交修改，暂时不能执行此次操作。请先提交或贮藏修改，再重新操作。', 'The working tree has uncommitted changes, so this action cannot proceed. Commit or stash the changes before trying again.']],
  [['ASTRAGIT_GIT_PATH_REQUIRED'], ['请先选择要操作的文件。', 'Select the files to act on first.']],
  [['ASTRAGIT_GIT_PATH_INVALID'], ['所选文件路径无效或不属于这个仓库，操作未执行。请刷新并在对应仓库中重新选择文件。', 'The selected file path is invalid or outside this repository, so the action was not performed. Refresh and select files in the correct repository.']],
  [['ASTRAGIT_GIT_DISCARD_INVALID'], ['只能放弃已跟踪文件的未暂存修改。请重新检查所选文件；未跟踪文件和冲突文件不会通过此操作删除。', 'Only unstaged changes to tracked files can be discarded here. Review the selected files; this action does not delete untracked or conflicted files.']],
  [['ASTRAGIT_GIT_CONFLICT_DISCARD_INVALID'], ['所选路径已变化或包含子模块、目录。请刷新文件状态，重新选择仍有冲突的文件。', 'The selected paths changed or include a submodule or directory. Refresh the file status and select files that are still conflicted.', 'check']],
  [['ASTRAGIT_GIT_DELETE_UNTRACKED_CHANGED'], ['所选路径已发生变化，请刷新后重新选择未跟踪文件。', 'The selected paths changed. Refresh and select the untracked files again.']],
  [['ASTRAGIT_GIT_DELETE_UNTRACKED_FAILED'], ['未能删除全部所选文件，请刷新仓库并核对剩余文件。', 'Some selected files could not be deleted. Refresh the repository and check which files remain.']],
  [['ASTRAGIT_GIT_PATCH_INVALID', 'ASTRAGIT_GIT_PATCH_TARGET_INVALID'], ['所选差异区块无效、过大或已变化，操作未执行。请刷新差异后重新选择区块。', 'The selected diff hunk is invalid, too large, or has changed, so the action was not performed. Refresh the diff and select the hunk again.']],
  [['ASTRAGIT_GIT_SUBTREE_INVALID'], ['子树目录无效或没有对应的 Git 子树记录。请核对仓库内的子树路径，具体原因可查看详情。', 'The subtree folder is invalid or has no matching Git subtree record. Check its path inside the repository and see the details for the cause.']],
  [['ASTRAGIT_GIT_SUBMODULE_INVALID'], ['所选路径不是当前仓库登记的子模块。请刷新子模块列表后重新选择。', 'The selected path is not a registered submodule of this repository. Refresh the submodule list and select again.']],
  [['ASTRAGIT_GIT_STASH_REF_INVALID'], ['所选贮藏记录无效。请刷新贮藏列表后重新选择。', 'The selected stash reference is invalid. Refresh the stash list and select again.']],
  [
    ['ASTRAGIT_GIT_TIMEOUT'],
    [
      '等待代码仓库响应超时，暂时无法确认操作结果。请刷新并核对仓库状态；如果刚才在推送，也请检查远端是否已收到改动。',
      'The repository did not respond in time, so the action result is unconfirmed. Refresh and check its state. If you were pushing, also check whether the remote received the changes.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_GIT_HOST_UNVERIFIED'],
    [
      '无法确认代码仓库服务器的身份，连接已停止。请向仓库管理员核实服务器信息，再更新本机保存的服务器记录。',
      'The repository server identity could not be verified, so the connection stopped. Confirm its identity with the repository administrator before updating the saved server record.',
    ],
  ],
  [
    ['ASTRAGIT_GIT_ACTION_FAILED', 'ASTRAGIT_GIT_COMMAND_FAILED'],
    ['代码仓库操作遇到问题。请先刷新并核对仓库状态，具体原因可查看错误详情。', 'The repository action encountered a problem. Refresh and check the repository state first, then see the error details for the cause.', 'check'],
  ],
  // 这些是业务入口给出的完整校验文案，不能被跨进程包装降级为未知原因。
  [
    ['请选择实际项目目录，不能在文件系统根目录发现仓库。'],
    ['所选范围是整个磁盘，无法作为项目扫描。请选择实际存放项目的文件夹。', 'The selected location covers the entire filesystem and cannot be scanned as a project. Select the folder that contains your project.'],
  ],
  [['源码文件不存在。'], ['找不到要打开的源码文件，它可能已被移动或删除。请刷新文件列表，确认文件位置。', 'The source file could not be found. It may have been moved or deleted. Refresh the file list and check its location.']],
  [['源码必须位于项目根目录内。'], ['这个文件不在当前项目内，无法从此入口打开。请切换到对应项目。', 'This file is outside the current project and cannot be opened here. Switch to its project.']],
  [
    ['预览授权已失效。', '文件已变化，请刷新预览。', '读取期间文件发生变化，请刷新。'],
    ['文件预览已过期，或文件内容已经变化。请刷新预览或重新打开文件。', 'The preview expired or the file changed. Refresh the preview or reopen the file.'],
  ],
  [['文件超出授权目录。'], ['这个文件不在允许预览的文件夹内。请从对应项目或附件重新打开。', 'This file is outside the folder allowed for this preview. Reopen it from its project or attachment.']],
  [['目标不是普通文件。'], ['所选内容不是可预览的普通文件。请选择文件，或使用系统打开。', 'The selected item is not a regular file that can be previewed. Select a file or open it with the system.']],
  // 文件预览自身的明确提示也支持语言切换，沿用现有系统预览和刷新入口。
  [
    ['当前环境没有文件预览服务。', 'File preview service is unavailable.'],
    ['当前环境没有文件预览服务。', 'File preview service is unavailable.'],
  ],
  [
    ['附件无法打开。', 'Could not open attachment.'],
    ['附件无法打开，请确认附件仍然存在且可以访问。', 'The attachment could not be opened. Check that it still exists and is accessible.'],
  ],
  [['当前系统不支持快速预览，请选择打开文件。'], ['当前系统不支持快速预览，请选择“打开文件”。', 'Quick Look is unavailable on this system. Select Open instead.']],
  [
    ['PDF 阅读器加载失败，请使用系统预览。', 'PDF viewer failed. Try Quick Look.'],
    ['PDF 阅读器加载失败，请使用系统预览。', 'The PDF viewer could not load. Try Quick Look.'],
  ],
  [
    ['音频无法解码，请使用系统预览。', 'Audio could not be decoded.'],
    ['无法播放这段音频，请使用系统预览。', 'This audio could not be played. Try Quick Look.'],
  ],
  [
    ['视频无法解码，请使用系统预览。', 'Video could not be decoded.'],
    ['无法播放这段视频，请使用系统预览。', 'This video could not be played. Try Quick Look.'],
  ],
  // 中止后的写入不会自动撤销，具体暂存位置等恢复信息保留在详情中。
  [
    ['ASTRAGIT_GIT_CANCELLED', 'ASTRAGIT_CANCELLED'],
    [
      'Git 操作已中止，已完成的改动不会自动撤销。请刷新并核对仓库状态；涉及推送时，也请检查远端结果。',
      'The Git operation was cancelled. Completed changes are not automatically undone. Refresh and check the repository state; if a push was involved, also check the remote result.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_GIT_REF_REQUIRED', 'ASTRAGIT_GIT_BRANCH_REQUIRED'],
    ['请先选择分支。', 'Select a branch first.'],
  ],
  [['ASTRAGIT_GIT_REPOSITORY_REQUIRED'], ['尚未选择可用的 Git 仓库，或所选目录已不是 Git 仓库。请刷新项目仓库列表后重新选择。', 'No usable Git repository is selected, or the selected folder is no longer a Git repository. Refresh the project repository list and select again.']],
  [
    ['ASTRAGIT_GIT_REPOSITORY_NOT_FOUND', 'ASTRAGIT_PROJECT_REPOSITORY_NOT_FOUND'],
    ['所选代码仓库已不在当前项目中。请刷新仓库列表后重新选择。', 'The selected repository is no longer in this project. Refresh the repository list and select again.'],
  ],
  [['ASTRAGIT_PROJECT_REPOSITORY_UNAVAILABLE'], ['项目代码仓库无法访问，或已不在允许的项目目录内。请检查仓库位置。', 'The project repository cannot be accessed or is outside the permitted project folder. Check its location.']],
  [['ASTRAGIT_TASK_BRANCH_PREFIX_REQUIRED'], ['任务分支名称必须使用当前设置的前缀，请修改分支名称。', 'Task branch names must use the configured prefix. Update the branch name.']],
  [['ASTRAGIT_TASK_BRANCH_PREFIX_INVALID'], ['分支前缀不符合 Git 的命名要求，请修改通用设置。', 'The branch prefix does not meet Git naming requirements. Update it in General settings.']],
  [
    ['ASTRAGIT_TASK_BRANCH_INVALID', 'ASTRAGIT_GIT_BRANCH_INVALID'],
    ['分支名称不符合 Git 的命名要求，请检查名称。', 'The branch name does not meet Git’s naming requirements. Check the name.'],
  ],
  [
    ['ASTRAGIT_TASK_BRANCH_ALREADY_EXISTS', 'ASTRAGIT_TASK_BRANCH_ALREADY_MANAGED', 'ASTRAGIT_TASK_LOCAL_BRANCH_CHECKED_OUT'],
    ['此分支已在其他独立工作目录中使用。请选择已有工作目录或其他分支。', 'This branch is already used by another separate working folder. Select the existing folder or another branch.'],
  ],
  [
    ['ASTRAGIT_TASK_BRANCH_NOT_FOUND', 'ASTRAGIT_GIT_BRANCH_NOT_FOUND', 'ASTRAGIT_GIT_REF_NOT_FOUND'],
    ['找不到所选分支或提交。请刷新列表并选择仍然存在的条目。', 'The selected branch or commit could not be found. Refresh the list and select an available entry.'],
  ],
  [['ASTRAGIT_TASK_LOCAL_CHANGE_CONFLICT'], ['本地未跟踪文件与所选分支中的文件冲突。请先备份并移开这些文件。', 'Local untracked files conflict with files in the selected branch. Back them up and move them before continuing.']],
  [
    ['ASTRAGIT_TASK_WORKSPACE_DETACHED', 'ASTRAGIT_GIT_NAMED_BRANCH_REQUIRED'],
    ['当前代码没有位于命名分支上。请先创建或切换到本地分支。', 'The current code is not on a named branch. Create or switch to a local branch first.'],
  ],
  [
    ['ASTRAGIT_TASK_WORKSPACE_DIRTY'],
    ['工作目录还有未提交修改，暂时不能继续。请先提交修改；不需要的修改可以在确认后放弃。', 'The working folder has uncommitted changes. Commit them before continuing, or discard unwanted changes after reviewing them.'],
  ],
  [
    ['ASTRAGIT_GIT_CHECKOUT_BLOCKED'],
    [
      '本地修改或未跟踪文件会被目标内容覆盖，本次切换未执行。请先提交、贮藏（未跟踪文件需勾选包含），或备份并移开相关文件。',
      'Local changes or untracked files would be overwritten by the target, so the checkout was not performed. Commit or stash them (include untracked files when needed), or back up and move the affected files first.',
    ],
  ],
  [
    ['ASTRAGIT_GIT_CHECKOUT_CONFLICTED'],
    ['仓库在切换前已有未解决的冲突，本次切换未执行。请先处理冲突文件并暂存；如有正在进行的提交整合，再继续或中止该流程。', 'The repository already had unresolved conflicts, so the checkout was not performed. Resolve and stage the conflicted files first. If a commit integration is in progress, continue or abort that operation.'],
  ],
  [
    ['ASTRAGIT_GIT_CHECKOUT_BRANCH_IN_USE'],
    [
      '目标分支已在其他工作区中使用，无法在这里切换。本次切换未执行；请先在另一工作区切换到其他分支。',
      'The target branch is already in use by another worktree, so it was not checked out here. Switch that worktree to another branch first.',
    ],
  ],
  [
    ['ASTRAGIT_GIT_SWITCH_FAILED'],
    ['Git 未能确认切换结果。请先刷新并核对当前分支和文件状态，再查看详情处理失败原因。', 'Git could not confirm the checkout result. Refresh and check the current branch and file state, then inspect the details to resolve the failure.', 'check'],
  ],
  [
    ['ASTRAGIT_TASK_GIT_REMOTE_UNAVAILABLE', 'ASTRAGIT_GIT_REMOTE_REQUIRED'],
    ['代码仓库尚未配置远端地址，无法执行远端操作。请先配置 Git 远端。', 'The repository has no remote configured. Configure a Git remote before performing remote operations.'],
  ],
  [
    ['ASTRAGIT_TASK_WORKSPACE_CONFLICTED', 'ASTRAGIT_GIT_CONFLICT_IN_PROGRESS'],
    ['代码仍有冲突，请先处理并确认所有冲突文件。', 'The code still has conflicts. Resolve and confirm all conflicting files first.'],
  ],
  [
    ['ASTRAGIT_TARGET_WORKTREE_CHANGED'],
    [
      '来源工作目录在冲突处理期间又发生了变化；AstraGit 没有覆盖它。请刷新代码交付，核对最新草稿后重新处理。',
      'The source working folder changed while conflicts were being resolved. AstraGit did not overwrite it. Refresh code delivery, review the latest draft, and try again.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_TARGET_WORKTREE_CONFLICTED', 'ASTRAGIT_TARGET_WORKTREE_UNSUPPORTED'],
    [
      '来源工作目录已有冲突，或包含当前流程不能安全处理的特殊文件。AstraGit 已保留现场，请先处理该目录后重试。',
      'The source working folder already has conflicts or contains a special file this flow cannot safely handle. AstraGit preserved it. Resolve the folder state and try again.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_TARGET_WORKTREE_RESTORE_FAILED', 'ASTRAGIT_TARGET_WORKTREE_VERIFICATION_FAILED', 'ASTRAGIT_TASK_LOCAL_CHANGE_STATE_INVALID'],
    [
      '来源工作目录的安全落地未能确认，AstraGit 已停止继续操作。请勿重复尝试，先查看错误详情并检查该目录的 Git 状态。',
      'The safe update of the source working folder could not be confirmed, so AstraGit stopped. Do not retry yet; review the error details and inspect the folder’s Git state first.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_TASK_GIT_PATH_INVALID'],
    ['共享目录和嵌套仓库中的文件不能随上层仓库提交。请到所属仓库中提交。', 'Files in shared folders or nested repositories cannot be committed with the parent repository. Commit them in their own repository.'],
  ],
  [['ASTRAGIT_TASK_MERGE_COMMIT_INCOMPLETE'], ['合并提交必须包含本次合并的全部修改，请选择所有相关文件。', 'A merge commit must include all changes from the merge. Select all relevant files.']],
  [['ASTRAGIT_TASK_COMMIT_SELECTION_CHANGED'], ['所选文件状态已变化，本次未提交。请刷新文件状态后重新选择提交范围。', 'The selected files have changed. Nothing was committed. Refresh the file state and select the commit scope again.', 'check']],
  [
    ['ASTRAGIT_TASK_REMOTE_VERIFICATION_FAILED'],
    ['推送后远端分支与预期内容不一致，暂时不能确认推送成功。请检查远端分支后再决定后续操作。', 'The remote branch does not match the expected content after pushing. The push cannot be confirmed as successful. Check the remote branch before deciding what to do next.', 'check'],
  ],
  [['ASTRAGIT_TASK_WORKTREE_NOT_REGISTERED'], ['Git 中找不到这个任务的独立工作目录记录，请检查任务分支和目录状态。', 'Git has no record of this task’s separate working folder. Check the task branch and folder state.']],
  [
    ['ASTRAGIT_TASK_WORKTREE_PATH_OCCUPIED'],
    [
      '任务工作目录已有其他内容，暂时无法恢复。原文件已保留，请先备份并移开占用内容，再继续对话。',
      'The task folder contains other content and cannot be restored. Existing files were preserved. Back up and move the conflicting content before continuing.',
      'check',
    ],
  ],
  [
    ['ASTRAGIT_TASK_DISCARD_CONFIRMATION_INVALID'],
    ['输入的分支名与要放弃的分支不一致，操作未执行。请输入完整分支名确认。', 'The entered branch name does not match the branch to discard. Nothing was discarded. Enter the complete branch name to confirm.'],
  ],
  [['ASTRAGIT_TASK_CONFLICT_BRANCH_MISMATCH'], ['冲突处理目录已切换到其他分支。请恢复对应分支后再继续。', 'The conflict-resolution folder has switched to another branch. Restore the expected branch before continuing.']],
  [
    ['ASTRAGIT_TASK_CONFLICT_NOT_FOUND', 'ASTRAGIT_TASK_INTEGRATION_NOT_CONFLICTED'],
    ['所选冲突已不需要处理。请刷新冲突列表查看最新状态。', 'The selected conflict no longer needs resolution. Refresh the conflict list for its current state.'],
  ],
  [
    ['ASTRAGIT_TASK_CONFLICT_BINARY_UNSUPPORTED'],
    ['这个冲突涉及图片等二进制文件，无法用文本编辑器处理。请使用外部工具。', 'This conflict involves a binary file, such as an image, and cannot be resolved in the text editor. Use an external tool.'],
  ],
  [['ASTRAGIT_TASK_CONFLICT_TOO_LARGE'], ['冲突文件超过内置编辑器的大小限制，请使用外部编辑器处理。', 'The conflicting file exceeds the built-in editor’s size limit. Resolve it in an external editor.']],
  [
    ['ASTRAGIT_TASK_PRECOMMIT_FORMAT_UNAVAILABLE'],
    ['项目要求提交前格式化代码，但尚未安装所需的 Prettier。请先安装项目依赖。', 'This project requires code formatting before commit, but Prettier is not installed. Install the project dependencies first.'],
  ],
  [
    ['ASTRAGIT_TASK_PRECOMMIT_FORMAT_FAILED'],
    ['提交前的代码格式化失败，因此没有继续提交。请查看详情并修正格式化错误。', 'Code formatting failed before the commit, so the commit did not continue. Check the details and fix the formatting error.'],
  ],
  [['ASTRAGIT_GIT_UPSTREAM_REQUIRED'], ['当前分支尚未设置跟踪分支。请先关联远端分支；首次推送时可在推送窗口选择远端目标并勾选“跟踪”。', 'The current branch has no upstream. Link it to a remote branch first. For the first push, choose the remote target and enable Track in the push dialog.']],
  [
    ['ASTRAGIT_GIT_CONFIRMATION_EXPIRED', 'ASTRAGIT_GIT_CONFIRMATION_NOT_FOUND', 'ASTRAGIT_GIT_CONFIRMATION_ALREADY_RESOLVED', 'ASTRAGIT_GIT_CONFIRMATION_ALREADY_CONSUMED'],
    ['这次 Git 操作的确认已失效或已使用。请重新打开操作预览，核对内容后确认。', 'The confirmation for this Git action expired or was already used. Reopen the action preview and review it before confirming.'],
  ],
  [['ASTRAGIT_GIT_CONFIRMATION_NOT_CONFIRMED'], ['这次 Git 操作需要你先查看并确认影响，请打开操作预览。', 'This Git action needs your review and confirmation. Open its preview first.']],
  [['ASTRAGIT_GIT_CONFIRMATION_REJECTED'], ['你已拒绝这次 Git 操作，它不会继续执行。', 'You declined this Git action. It will not continue.']],
  [
    ['ASTRAGIT_GIT_OPERATION_MISMATCH', 'ASTRAGIT_GIT_CONFIRMATION_COMMAND_CONFLICT'],
    ['Git 操作内容与已确认的内容不一致，已停止执行。请重新查看操作预览。', 'The Git action differs from what you confirmed, so it was stopped. Review the action preview again.'],
  ],
  [['ASTRAGIT_TASK_REOPEN_REQUIRED'], ['这项任务已完成或取消。请先重新打开任务，再恢复其中一段已归档对话。', 'This task is completed or cancelled. Reopen it and restore one of its archived conversations first.']],
  [
    ['ASTRAGIT_TASK_ENVIRONMENT_CHOICE_REQUIRED', 'ASTRAGIT_TASK_PUSH_WORKSPACE_MODE_REQUIRED'],
    ['请先选择本次任务使用的工作目录。', 'Choose the working folder for this task first.'],
  ],
  [
    ['ASTRAGIT_TASK_ENVIRONMENT_INVALID', 'ASTRAGIT_TASK_EXECUTION_CONTEXT_INVALID', 'ASTRAGIT_TASK_LOCAL_BRANCH_INVALID'],
    ['所选工作目录、分支或来源会话不属于这项任务，请重新选择。', 'The selected working folder, branch, or source conversation does not belong to this task. Select again.'],
  ],
  [
    ['ASTRAGIT_TASK_ENVIRONMENT_CLOSED', 'ASTRAGIT_TASK_WORKSPACE_CLOSED'],
    ['这个任务工作目录已关闭或移除，请选择可用目录或新建独立工作目录。', 'This task working folder was closed or removed. Select an available folder or create a separate working folder.'],
  ],
  [['ASTRAGIT_TARGET_HEAD_CHANGED'], ['合入期间目标分支发生了变化，请重新合入。', 'The target branch changed during the merge. Start the merge again.']],
  [
    ['ASTRAGIT_TASK_REPOSITORY_SNAPSHOT_CHANGED', 'ASTRAGIT_TASK_PUSH_CONTEXT_CHANGED', 'ASTRAGIT_TASK_HEAD_CHANGED', 'ASTRAGIT_TASK_INTEGRATION_ATTEMPT_STALE'],
    ['任务或代码分支已发生变化，当前预览已过期。请重新打开预览，确认最新内容后继续。', 'The task or code branch has changed, so this preview is out of date. Reopen it and review the current content before continuing.'],
  ],
  [
    ['ASTRAGIT_TASK_REPOSITORY_SELECTION_INCOMPLETE', 'ASTRAGIT_TASK_REPOSITORY_SELECTION_INVALID', 'ASTRAGIT_TASK_SOURCE_BRANCH_INVALID'],
    ['请为每个代码仓库选择一个可用的来源分支，且不要重复选择仓库。', 'Choose one available source branch for each repository and avoid duplicate repositories.'],
  ],
  [
    ['ASTRAGIT_TASK_ENVIRONMENT_BUSY', 'ASTRAGIT_TASK_WORK_DIRECT_WORKSPACE_BUSY'],
    ['已有 AI 会话正在修改这个目录。请等待或停止该会话，或选择其他工作目录。', 'An AI conversation is already modifying this folder. Wait for it to finish, stop it, or choose another working folder.'],
  ],
  [
    ['ASTRAGIT_TASK_WORKSPACE_NESTED_BUSY'],
    ['嵌套仓库仍有独立工作目录，请先完成并移除这些子目录，再处理上层目录。', 'Nested repositories still have separate working folders. Finish and remove those folders before handling the parent folder.'],
  ],
  [
    ['ASTRAGIT_TASK_WORKTREE_UNAVAILABLE', 'ASTRAGIT_TASK_INTEGRATION_PATH_UNAVAILABLE'],
    ['任务所需的独立工作目录不可用。请检查目录是否存在及访问权限。', 'The task’s separate working folder is unavailable. Check that it exists and that access is allowed.'],
  ],
  [['ASTRAGIT_TASK_RUNTIME_CLEANUP_BUSY'], ['正在停止此任务的运行程序，暂时不能更改任务状态。请等待停止完成。', 'Programs running for this task are being stopped. Wait for them to stop before changing the task status.']],
  [
    ['ASTRAGIT_PROJECT_TERMINAL_CLEANUP_FAILED'],
    ['项目终端尚未确认全部退出，因此项目标签已保留。请查看详情后重试。', 'The project tab was kept open because its terminals have not all been confirmed stopped. Review the details and try again.'],
  ],
  [['ASTRAGIT_TASK_INTEGRATION_NOT_MERGED'], ['任务分支还没有合入来源分支，请先完成合入再推送。', 'The task branch has not been merged into its source branch. Merge it before pushing.']],
  [['ASTRAGIT_TASK_PUSH_ATTACHMENT_UNAVAILABLE'], ['部分附件无法读取，因此没有创建对话。请检查或移除这些附件。', 'Some attachments cannot be read, so the conversation was not created. Check or remove those attachments.']],
  [['ASTRAGIT_TASK_WORK_DELIVERABLE_CORRUPT'], ['交付物内容未通过完整性检查，暂时不能使用。请查看详情并重新生成交付物。', 'The deliverable failed its integrity check and cannot be used. See the details and generate it again.']],
  [['ASTRAGIT_TASK_STAGE_INPUT_UNAVAILABLE'], ['无法完整读取上一阶段的交付物，因此当前阶段没有启动。请先检查该交付物。', 'The previous stage’s deliverable could not be fully read, so this stage did not start. Check that deliverable first.']],
  [['ASTRAGIT_TASK_WORK_CONVERSATION_REQUEST_SUPERSEDED'], ['这个待办已移到原任务对话中，请前往该对话处理。', 'This request has moved to the original task conversation. Handle it there.']],
  [['ASTRAGIT_TASK_WORK_DECISION_KIND_INVALID'], ['这个待办需要验收交付物，请使用接受或要求修改的操作。', 'This request requires deliverable review. Use the accept or request-changes action.']],
  [['ASTRAGIT_TASK_WORK_DELIVERABLE_EMPTY'], ['AI 已结束处理，但没有生成可提交的交付物。请查看会话内容后决定下一步。', 'The AI finished without producing a deliverable. Review the conversation before deciding what to do next.']],
  [
    [
      'ASTRAGIT_TASK_WORK_REVISION_CONFLICT',
      'ASTRAGIT_TASK_WORK_PREVIEW_STALE',
      'ASTRAGIT_TASK_WORK_CONTEXT_CHANGED',
      'ASTRAGIT_TASK_WORK_COMMAND_CONFIRMATION_STALE',
      'ASTRAGIT_TASK_WORK_OUTCOME_DECISION_STALE',
      'ASTRAGIT_TASK_WORK_COMMAND_FAILURE_STALE',
      'ASTRAGIT_TASK_STAGE_REVISION_CONFLICT',
      'ASTRAGIT_TASK_STAGE_DELIVERABLE_CONFLICT',
    ],
    ['这项工作已在其他位置更新，本次操作没有使用旧内容继续执行。请载入最新状态后重新确认。', 'This work was updated elsewhere. The action did not continue with the old content. Load the latest state and review it again.'],
  ],
  [['ASTRAGIT_TASK_WORK_NOT_RETRYABLE'], ['这项工作当前不允许重新运行。请先查看它的最新状态并处理阻止继续的原因。', 'This work cannot be run again in its current state. Check its latest state and resolve the reason it is blocked.']],
  [['ASTRAGIT_TASK_WORK_COMMAND_CHANGED'], ['要执行的命令已被修改。请取消当前工作项，重新指派并确认新命令。', 'The command has changed. Cancel this work item, assign it again, and confirm the updated command.']],
  [
    ['ASTRAGIT_TASK_WORK_OUTCOME_ACTION_INVALID'],
    ['请先检查实际执行结果，再选择“确认成功”或“确认失败”。确认不会重新执行命令。', 'Check the actual result, then choose Confirm success or Confirm failure. Confirming does not run the command again.'],
  ],
  [
    ['ASTRAGIT_TASK_WORK_SKILL_SNAPSHOT_MISSING', 'ASTRAGIT_TASK_WORK_PLUGIN_SKILL_SNAPSHOT_INVALID'],
    ['这次运行缺少可用的技能记录，无法按原配置继续。请重新选择技能并创建新的运行。', 'This run has no usable skill record and cannot continue with its original settings. Select skills again and create a new run.'],
  ],
  [
    ['ASTRAGIT_TASK_WORK_SKILL_UNSAFE', 'ASTRAGIT_TASK_WORK_SKILL_SNAPSHOT_PATH_INVALID'],
    ['技能包含指向不允许位置的文件，AstraGit 已阻止读取。请检查技能文件。', 'The skill contains files pointing to a disallowed location. AstraGit blocked access. Check the skill files.'],
  ],
  [['ASTRAGIT_TASK_WORK_SKILL_TOO_LARGE'], ['技能文件超过本次运行允许的大小，请减少不需要的文件。', 'The skill files exceed the size allowed for this run. Remove files that are not needed.']],
  [
    ['ASTRAGIT_TASK_WORK_SKILL_CATALOG_UNAVAILABLE', 'ASTRAGIT_TASK_WORK_PLUGIN_SKILL_CATALOG_UNAVAILABLE'],
    ['当前无法读取技能列表，请在技能或插件设置中检查是否可用。', 'The skill list cannot be read. Check availability in skill or plugin settings.'],
  ],
  [
    ['ASTRAGIT_TASK_WORK_PLUGIN_SKILL_SNAPSHOT_STALE'],
    ['所选插件技能已更新。请检查新版本并重新指派工作，当前运行不会自动切换版本。', 'The selected plugin skill was updated. Review the new version and assign the work again. The current run will not switch versions automatically.'],
  ],
  [
    ['ASTRAGIT_TASK_WORK_SKILL_SNAPSHOT_CORRUPT'],
    ['保存的技能文件已损坏或变化，无法按原配置继续。请检查技能并创建新的运行。', 'The saved skill files are damaged or changed. The run cannot continue with its original settings. Check the skill and create a new run.'],
  ],
  [
    ['ASTRAGIT_TASK_STAGE_NOT_READY', 'ASTRAGIT_TASK_STAGE_ACTIVE_ATTEMPT_EXISTS'],
    ['这个阶段已经开始，不能修改它使用的配置。请结束当前处理后创建新的尝试。', 'This stage has started and its settings cannot be changed. End the current work before creating a new attempt.'],
  ],
  [
    ['ASTRAGIT_TASK_STAGE_DOWNSTREAM_STARTED'],
    ['后续阶段已经开始，不能直接修改上一阶段的验收结果。请先取消后续阶段或要求返工。', 'A later stage has started, so the earlier review result cannot be changed directly. Cancel or request rework of the later stage first.'],
  ],
  [['ASTRAGIT_TASK_STAGE_NOT_CONFIGURED'], ['当前阶段尚未选择可用模型，请先配置模型。', 'No available model is selected for this stage. Configure its model first.']],
  [
    ['ASTRAGIT_TASK_BOARD_DERIVED_GROUP_READ_ONLY'],
    ['这列由任务的执行结果决定，不能通过拖动改变。请使用任务中对应的运行或分支操作。', 'This column is determined by task execution and cannot be changed by dragging. Use the task’s run or branch actions.'],
  ],
  [['ASTRAGIT_TASK_TITLE_REQUIRED'], ['任务标题不能为空，请填写标题。', 'The task title cannot be empty. Enter a title.']],
  [['ASTRAGIT_AUTOMATION_CONFIG_INTERVAL_INVALID'], ['运行间隔不能小于一分钟，请调整间隔。', 'The interval must be at least one minute. Adjust the interval.']],
  [
    ['ASTRAGIT_AUTOMATION_CONFIG_RRULE_REQUIRED', 'ASTRAGIT_AUTOMATION_CONFIG_RRULE_UNSUPPORTED'],
    ['高级调度需要有效的重复规则，目前支持每分钟、每小时、每日和每周。', 'Advanced scheduling needs a valid recurrence rule. Minutely, hourly, daily, and weekly schedules are supported.'],
  ],
  [['ASTRAGIT_AUTOMATION_CONFIG_LOCAL_TIME_INVALID'], ['请按“小时:分钟”填写时间，例如 09:30。', 'Enter the time as hours:minutes, for example 09:30.']],
  [['ASTRAGIT_AUTOMATION_CONFIG_TIMEZONE_INVALID'], ['时区名称无效，请选择有效时区，例如 Asia/Shanghai。', 'The time zone is invalid. Select a valid time zone, such as Asia/Shanghai.']],
  [['ASTRAGIT_AUTOMATION_CONFIG_ORIGINAL_CONVERSATION_REQUIRED'], ['请先选择自动化要继续使用的对话。', 'Select the conversation that this automation should continue.']],
  [['ASTRAGIT_AUTOMATION_CONFIG_ORIGINAL_CONVERSATION_UNAVAILABLE'], ['原对话不存在或不属于所选项目。请重新选择对话。', 'The original conversation no longer exists or belongs to another project. Select a conversation again.']],
  [
    ['ASTRAGIT_AUTOMATION_DISPATCH_ORIGINAL_CONVERSATION_ARCHIVED'],
    ['原对话已归档，自动化无法继续。请先恢复对话或选择其他对话。', 'The original conversation is archived, so the automation cannot continue. Restore it or select another conversation.'],
  ],
  [['ASTRAGIT_AUTOMATION_CONFIG_PROJECT_REQUIRED'], ['请至少选择一个运行项目。', 'Select at least one project to run in.']],
  [['ASTRAGIT_AUTOMATION_CONFIG_REVISION_CONFLICT'], ['自动化配置已在其他位置更新。请载入最新配置后再修改。', 'This automation was updated elsewhere. Load its latest settings before editing.']],
  [
    ['ASTRAGIT_AUTOMATION_PERMISSION_GRANT_REQUIRED', 'ASTRAGIT_AUTOMATION_PERMISSION_GRANT_STALE'],
    ['当前自动化配置尚未获得完全访问授权。请查看权限范围并授权，或降低所需权限。', 'This automation’s current settings do not have full-access authorization. Review and grant access, or reduce the required permissions.'],
  ],
  [['ASTRAGIT_AUTOMATION_TRIGGER_INACTIVE'], ['这个自动化已暂停，请先启用后再运行。', 'This automation is paused. Enable it before running it.']],
  [['ASTRAGIT_AUTOMATION_BUDGET_RUNS_EXHAUSTED'], ['已达到自动化每日运行次数上限。请等待下一天，或调整次数上限。', 'The automation reached its daily run limit. Wait until the next day or adjust the limit.']],
  [['ASTRAGIT_AUTOMATION_DISPATCH_INTERACTION_REQUIRED'], ['自动化需要你的回答或授权，已暂停等待。请在对应对话中处理。', 'The automation needs your answer or approval and is paused. Handle the request in its conversation.']],
  [['ASTRAGIT_AUTOMATION_QUEUE_DISCARDED'], ['已有工作阻止本次运行，已按你设置的策略跳过这次触发。', 'Existing work prevented this run. This trigger was skipped according to your configured policy.']],
  [['ASTRAGIT_AUTOMATION_QUEUE_EVICTED'], ['等待运行的任务已满，已按设置移除最早的一项。', 'The waiting queue is full. The oldest waiting run was removed according to your settings.']],
  [['ASTRAGIT_AUTOMATION_TRIGGER_CAUSAL_CYCLE'], ['这次自动化会重复触发同一项目中的自身，AstraGit 已停止它以避免无限循环。', 'This automation would trigger itself again in the same project. AstraGit stopped it to prevent an endless loop.']],
  [['ASTRAGIT_AUTOMATION_DISPATCH_NOT_QUEUED'], ['这次运行已离开等待队列，请查看最新运行状态。', 'This run is no longer waiting in the queue. Check its current state.']],
  [['ASTRAGIT_PLUGIN_ALREADY_INSTALLED'], ['此来源的插件已经安装，请使用插件的“更新”操作。', 'The plugin from this source is already installed. Use its Update action.']],
  [['ASTRAGIT_PLUGIN_PROVIDER_LEGACY_CONFLICT'], ['AI 服务中已安装同名插件。请先处理重复安装，再启用 AstraGit 中的插件。', 'The AI service already has a plugin with this name. Resolve the duplicate installation before enabling the AstraGit plugin.']],
  [['ASTRAGIT_PLUGIN_CONNECTOR_AUTH_REQUIRED'], ['插件需要的应用尚未连接。请在插件设置中完成应用授权。', 'An app required by this plugin is not connected. Authorize the app in plugin settings.']],
  [['ASTRAGIT_PLUGIN_CONNECTOR_SECRET_INVALID'], ['应用访问密钥无效，请在插件连接设置中检查密钥。', 'The app access token is invalid. Check it in the plugin’s connection settings.']],
  [['ASTRAGIT_PLUGIN_SOURCE_SELECTION_REQUIRED'], ['同名插件来自多个来源，请在选择器中明确选择要使用的那一个。', 'Plugins with this name come from multiple sources. Select the specific installation you want to use.']],
  [['ASTRAGIT_PLUGIN_SOURCE_IS_MARKETPLACE'], ['这个地址提供的是插件市场。请先添加市场，再选择要安装的插件。', 'This address is a plugin marketplace. Add the marketplace first, then select a plugin to install.']],
  [
    ['ASTRAGIT_PLUGIN_MANIFEST_MISSING', 'ASTRAGIT_PLUGIN_MANIFEST_INVALID'],
    ['插件缺少有效的安装说明文件，无法安装。请使用完整插件包或联系插件作者。', 'The plugin lacks a valid manifest and cannot be installed. Use the complete plugin package or contact its author.'],
  ],
  [['ASTRAGIT_PLUGIN_MARKETPLACE_INVALID'], ['这个来源没有有效的插件市场信息。请检查市场地址或目录。', 'This source has no valid marketplace information. Check the marketplace address or folder.']],
  [
    ['ASTRAGIT_PLUGIN_MARKETPLACE_NAME_MISMATCH'],
    ['市场中的插件名称与下载内容不一致，安装已停止。请联系市场维护者检查。', 'The marketplace plugin name does not match the downloaded content. Installation stopped. Ask the marketplace maintainer to check it.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_UNSAFE_PATH', 'ASTRAGIT_PLUGIN_UNSAFE_SOURCE'],
    ['插件中的路径指向允许范围之外，或包含不受支持的链接文件，AstraGit 已阻止访问。请检查插件来源。', 'Plugin paths point outside the allowed location or include unsupported symbolic links. AstraGit blocked access. Check the plugin source.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_TOO_LARGE', 'ASTRAGIT_PLUGIN_RECORD_TOO_LARGE'],
    ['插件内容超过 AstraGit 支持的大小或文件数量限制。请减少不需要的文件，或联系插件作者。', 'The plugin exceeds AstraGit’s size or file-count limits. Remove unnecessary files or contact the plugin author.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_COMPONENT_UNSUPPORTED'],
    ['这个插件包含 AstraGit 暂不支持的功能，无法按当前格式安装。请使用兼容的插件包。', 'This plugin contains features AstraGit does not support and cannot be installed in its current format. Use a compatible package.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_REVISION_CONFLICT', 'ASTRAGIT_PLUGIN_SOURCE_CHANGED'],
    ['插件或来源在操作期间发生变化。请刷新并确认最新内容后继续。', 'The plugin or its source changed during the action. Refresh and review the latest content before continuing.'],
  ],
  [['ASTRAGIT_PLUGIN_SOURCE_CONFLICT'], ['此插件来源已用于另一份安装。请在已安装列表中查找并管理已有插件。', 'This plugin source is already used by another installation. Manage it from the installed plugin list.']],
  [['ASTRAGIT_PLUGIN_MARKETPLACE_ENTRY_UNAVAILABLE'], ['插件市场的规则不允许安装这个插件。请查看市场规则或选择其他插件。', 'Marketplace policy does not allow this plugin to be installed. Review the policy or choose another plugin.']],
  [
    ['ASTRAGIT_PLUGIN_MCP_CONFIGURATION_INVALID', 'ASTRAGIT_PLUGIN_CONFIGURATION_INVALID'],
    ['插件连接配置无效。请按插件提供的说明检查命令、服务地址和访问参数。', 'The plugin connection configuration is invalid. Check the command, service address, and access parameters against the plugin’s instructions.'],
  ],
  [['ASTRAGIT_PLUGIN_MCP_APP_APPROVAL_REQUIRED'], ['这个应用操作需要授权。请在插件设置中检查该工具的权限。', 'This app action requires approval. Review the tool’s permissions in plugin settings.']],
  [
    ['ASTRAGIT_PLUGIN_MCP_TOOL_DENIED', 'ASTRAGIT_PLUGIN_HOOK_TOOL_DENIED', 'ASTRAGIT_PLUGIN_HOOK_PERMISSION_DENIED'],
    ['插件的权限规则拒绝了这个操作。请查看插件权限及错误详情。', 'The plugin’s permission rules denied this action. Check the plugin permissions and error details.'],
  ],
  [['ASTRAGIT_PLUGIN_MCP_TOOL_DECLINED'], ['你已拒绝这次插件操作，它不会继续执行。', 'You declined this plugin action. It will not continue.']],
  [
    ['ASTRAGIT_PLUGIN_HOOK_PROMPT_BLOCKED', 'ASTRAGIT_PLUGIN_HOOK_COMPACTION_BLOCKED'],
    ['插件的检查规则阻止了这次请求。请查看插件提供的原因。', 'The plugin’s checks blocked this request. Review the reason provided by the plugin.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_TOOL_APPROVAL_CHANNEL_UNAVAILABLE'],
    ['插件的授权连接已断开，当前操作不能继续。请重新连接后处理最新授权请求。', 'The plugin’s approval connection was lost, so the action cannot continue. Reconnect and handle the latest approval request.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_MCP_TOOL_CHANGED'],
    ['插件工具在本次对话期间已更新。请开始新对话使用新版本，当前对话不会自动切换。', 'The plugin tool changed during this conversation. Start a new conversation to use the new version. This conversation will not switch automatically.'],
  ],
  [
    ['ASTRAGIT_PLUGIN_ACTIVATION_CORRUPT', 'ASTRAGIT_PLUGIN_STORED_COMPONENTS_INVALID', 'ASTRAGIT_PLUGIN_STORED_JSON_INVALID'],
    ['AstraGit 无法读取保存的插件配置。请查看错误详情并检查插件安装。', 'AstraGit cannot read the saved plugin configuration. See the error details and check the plugin installation.'],
  ],
  [
    ['ASTRAGIT_SKILL_NOT_FOUND', 'ASTRAGIT_SKILL_INPUT_INVALID', 'ASTRAGIT_PLUGIN_REFERENCE_NOT_FOUND', 'ASTRAGIT_TASK_WORK_PLUGIN_SKILL_UNAVAILABLE'],
    ['所选技能或插件在当前项目中不可用，请重新选择可用项。', 'The selected skill or plugin is unavailable in this project. Select an available item.'],
  ],
  [['ASTRAGIT_SKILL_REFERENCE_DUPLICATE'], ['同一条消息不能重复选择同一个技能，请移除重复项。', 'The same skill cannot be selected twice for one message. Remove the duplicate.']],
  [['ASTRAGIT_SKILL_REFERENCES_INVALID'], ['一条消息最多选择 8 个技能，请检查技能选择。', 'Select up to 8 skills for one message. Check your selection.']],
  [['ASTRAGIT_ZENTAO_BASE_URL_INVALID'], ['禅道地址必须是完整的 http:// 或 https:// 地址，且不能包含账号或查询参数。', 'Enter a complete http:// or https:// ZenTao address without credentials or query parameters.']],
  [
    ['ASTRAGIT_ZENTAO_DUPLICATE_HOST', 'ASTRAGIT_ZENTAO_INSTANCE_ALREADY_EXISTS'],
    ['这个禅道地址已经配置，请编辑已有连接。', 'This ZenTao address is already configured. Edit its existing connection.'],
  ],
  [['ASTRAGIT_ZENTAO_INSTANCE_NOT_FOUND'], ['找不到这个禅道连接，请刷新连接列表。', 'This ZenTao connection could not be found. Refresh the connection list.']],
  [['ASTRAGIT_BROWSER_SECURE_FIELD_BLOCKED'], ['密码等敏感信息需要由你在浏览器登录窗口中填写。', 'Enter sensitive information, such as passwords, yourself in the browser sign-in window.']],
  [['ASTRAGIT_BROWSER_EXTENSION_TIMEOUT'], ['浏览器扩展未能及时响应。请检查目标浏览器和 AstraGit 扩展是否已打开。', 'The browser extension did not respond in time. Check that the target browser and AstraGit extension are open.']],
  [['ASTRAGIT_MODEL_HTTP_401'], ['模型服务拒绝了访问密钥（API Key）。请在模型供应商设置中检查密钥。', 'The model service rejected the API key. Check it in model provider settings.', 'model_settings']],
  [['ASTRAGIT_MODEL_HTTP_403'], ['模型服务不允许访问模型目录。请检查账号权限和服务设置。', 'The model service denied access to its catalog. Check account permissions and service settings.', 'model_settings']],
  [
    ['ASTRAGIT_MODEL_HTTP_404'],
    ['模型服务找不到目录接口。请检查服务地址和模型目录路径，或手动添加模型。', 'The model service could not find the catalog endpoint. Check the service address and catalog path, or add models manually.', 'model_settings'],
  ],
  [['ASTRAGIT_MODEL_HTTP_429'], ['模型服务暂时限制了目录请求。请稍后再读取模型列表。', 'The model service temporarily limited catalog requests. Load the model list later.', 'retry']],
  [
    ['ASTRAGIT_MODEL_HTTP_500', 'ASTRAGIT_MODEL_HTTP_502', 'ASTRAGIT_MODEL_HTTP_503', 'ASTRAGIT_MODEL_HTTP_504'],
    ['模型服务处理目录请求时发生错误，暂时无法读取模型列表。', 'The model service encountered an error handling the catalog request. The model list cannot be loaded yet.', 'retry'],
  ],
  [['ASTRAGIT_IM_TASK_EDIT_FIELD_INVALID'], ['只能修改任务标题或描述。用法：/task edit <任务> title|description <内容>', 'Only the task title or description can be edited. Usage: /task edit <task> title|description <content>']],
  [
    ['服务地址必须是完整 URL。', '服务地址只支持 HTTP 或 HTTPS。'],
    ['服务地址需要以 https:// 或 http:// 开头，请填写完整地址。', 'Enter a complete service address starting with https:// or http://.', 'model_settings'],
  ],
  [
    ['服务地址不能包含账号、密码、查询参数或片段。'],
    ['服务地址不能包含账号、密码或问号、井号后的参数。请将密钥填写在 API Key 输入框中。', 'The service address cannot contain credentials, query parameters, or a fragment. Enter the key in the API key field.', 'model_settings'],
  ],
  [['模型目录路径必须是站内绝对路径。'], ['模型目录路径必须以 / 开头，且不能包含 ..、? 或 #，例如 /models。', 'The model catalog path must start with / and cannot contain .., ?, or #; for example, /models.', 'model_settings']],
  [['模型列表必须是数组且不能超过 200 项。'], ['一次最多配置 200 个模型，请检查导入的模型列表格式和数量。', 'Configure up to 200 models at a time. Check the imported model list’s format and size.', 'model_settings']],
  [['模型配置必须是对象。'], ['模型配置格式无法读取，请在模型供应商设置中重新填写。', 'The model configuration format cannot be read. Enter it again in model provider settings.', 'model_settings']],
  [
    ['未找到 Homebrew。请先安装 Homebrew，再重试 AstraGit 更新。'],
    [
      '自动更新需要 Homebrew（macOS 软件安装工具），但本机没有找到它。请安装 Homebrew 后再检查更新。',
      'Automatic updates require Homebrew, a macOS package manager, but it was not found on this Mac. Install Homebrew before checking for updates.',
    ],
  ],
  [
    ['Homebrew 下载完成，但缓存安装包未通过发布清单校验。', '已预取的更新包已变化或不完整，请重新下载。'],
    ['下载的更新包不完整或与发布信息不符，AstraGit 已停止安装。请重新下载更新。', 'The downloaded update is incomplete or does not match the release information. AstraGit stopped installation. Download the update again.', 'retry'],
  ],
  [['当前没有可预取的 AstraGit 更新。'], ['目前没有可下载的 AstraGit 更新。', 'No AstraGit update is currently available to download.']],
  [['更新状态与当前 AstraGit App 版本不一致。'], ['更新信息与当前 AstraGit 版本不一致。请重新检查更新。', 'The update information does not match this AstraGit version. Check for updates again.', 'retry']],
  [
    ['更新安装包与当前 Mac 架构不一致。'],
    ['此更新包不支持当前 Mac 的处理器，AstraGit 已停止安装。请检查是否选择了适合这台 Mac 的版本。', 'This update does not support this Mac’s processor. AstraGit stopped installation. Check that you selected the version for this Mac.'],
  ],
  [
    ['当前 AstraGit 没有目标 Homebrew Cask 管理收据，不能自动接管安装。', 'Homebrew Cask 管理的 AstraGit App 不是当前正在使用的日常正式应用。', 'Homebrew 安装后的 AstraGit App 位置与当前日常正式应用不一致。'],
    [
      'Homebrew 管理的安装与当前使用的 AstraGit 不一致，无法自动更新这份应用。请检查 AstraGit 的安装来源和位置。',
      'The installation managed by Homebrew does not match this AstraGit app. It cannot be updated automatically. Check the app’s installation source and location.',
    ],
  ],
  [
    ['Homebrew Cask 与 AstraGit 发布清单不一致，为避免安装错误版本已停止升级。', 'AstraGit 只允许使用 imchenway/tap 中的正式 Cask 升级。'],
    [
      'Homebrew 的更新信息与 AstraGit 官方发布不一致，安装已停止。请检查安装来源并等待发布信息更新。',
      'Homebrew’s update information does not match the official AstraGit release. Installation stopped. Check the installation source and wait for the release information to update.',
    ],
  ],
  [
    ['Homebrew 返回的 AstraGit Cask 信息不是有效 JSON。', 'Homebrew 没有返回唯一的 AstraGit Cask。', 'Homebrew AstraGit Cask 缺少必要版本或产物信息。'],
    ['Homebrew 返回的 AstraGit 安装信息不完整或无法读取，暂时不能更新。', 'Homebrew returned incomplete or unreadable AstraGit installation information. The app cannot be updated yet.'],
  ],
  [
    ['Homebrew 安装后的 AstraGit App 不存在。', 'Homebrew 安装后没有返回 AstraGit App 的精确位置。', 'Homebrew 没有返回有效的 AstraGit 缓存路径。'],
    ['Homebrew 未能找到需要的 AstraGit 应用或安装包，无法继续更新。请查看安装详情。', 'Homebrew could not locate the required AstraGit app or installer and cannot continue the update. See the installation details.'],
  ],
  [
    ['ASTRAGIT_UPDATE_INSTALLED_IDENTITY_MISMATCH'],
    ['安装后的应用名称或版本与目标更新不符，AstraGit 已停止自动启动。请查看安装详情。', 'The installed app’s identity or version does not match the update. AstraGit stopped automatic relaunch. See the installation details.'],
  ],
  [['ASTRAGIT_UPDATE_DOWNLOAD_INTERRUPTED'], ['更新下载中断，当前版本仍可使用。可以重新下载。', 'The update download was interrupted. You can keep using the current version and download again.', 'retry']],
  [['ASTRAGIT_UPDATE_HOMEBREW_NO_UPGRADE'], ['Homebrew 已执行升级，但尚未提供比当前运行版本更新的安装。请稍后重新检查更新。', 'Homebrew ran the upgrade, but did not install a version newer than the running app. Check for updates again later.', 'check']],
  [
    ['ASTRAGIT_RELEASE_MANIFEST_NETWORK'],
    [
      '无法连接 GitHub 更新服务，请检查网络或代理设置后重新检查更新。当前版本仍可使用。',
      'Could not connect to the GitHub update service. Check your network or proxy settings and try again. You can keep using the current version.',
      'retry',
    ],
  ],
  [['ASTRAGIT_RELEASE_MANIFEST_TIMEOUT'], ['读取 GitHub 更新清单超时，请稍后重新检查更新。当前版本仍可使用。', 'Reading the GitHub update manifest timed out. Try again later. You can keep using the current version.', 'retry']],
  [['ASTRAGIT_RELEASE_MANIFEST_HTTP_TRANSIENT'], ['GitHub 更新服务暂时不可用或请求受限，请稍后重新检查更新。', 'The GitHub update service is temporarily unavailable or rate limited. Try again later.', 'retry']],
  [
    ['ASTRAGIT_RELEASE_MANIFEST_HTTP_REJECTED'],
    ['GitHub 更新清单无法访问，请查看错误详情中的响应状态。当前版本仍可使用。', 'The GitHub update manifest is not accessible. See the response status in the error details. You can keep using the current version.'],
  ],
  [['ASTRAGIT_RELEASE_MANIFEST_INVALID'], ['收到的更新清单不完整或格式不正确，已停止本次更新。请稍后重新检查更新。', 'The update manifest is incomplete or invalid, so this update was stopped. Check for updates again later.']],
  [
    ['unauthorized', 'invalid_api_key', 'authentication_error'],
    ['AI 服务拒绝了登录信息。请在设置中检查登录状态或访问密钥（API Key）。', 'The AI service rejected the credentials. Check your sign-in or API key in Settings.', 'model_settings'],
  ],
  [
    ['permission_denied', 'permission_error'],
    ['AI 服务不允许此账号执行该请求。请检查账号或模型的使用权限。', 'The AI service does not allow this account to perform the request. Check account or model access.', 'settings'],
  ],
  [
    ['usageLimitExceeded', 'insufficient_quota', 'quota_exceeded', 'billing_hard_limit_reached'],
    ['AI 服务的账户用量或余额已达限制，暂时无法继续。请检查该服务的用量与账单。', 'The AI service account has reached its usage or credit limit. Check the service’s usage and billing.', 'settings'],
  ],
  [
    ['rateLimitExceeded', 'rate_limit_exceeded', 'rate_limit_error', 'tooManyRequests'],
    ['AI 服务收到的请求过多，暂时限制了使用。请等待限制解除后再继续。', 'The AI service is receiving too many requests and has temporarily limited access. Wait until the limit clears before continuing.'],
  ],
  [
    ['contextWindowExceeded', 'context_length_exceeded'],
    ['对话内容超过了模型可处理的长度，无法继续这次请求。请缩短输入或选择容量更大的模型。', 'The conversation exceeds the model’s length limit. Shorten the input or choose a model with a larger context window.', 'choose_model'],
  ],
  [
    ['httpConnectionFailed', 'responseStreamConnectionFailed'],
    ['与 AI 服务的连接未能建立，无法读取回复。请检查该服务的连接设置。', 'A connection to the AI service could not be established. Check the service’s connection settings.', 'settings'],
  ],
  [['responseStreamDisconnected'], ['AI 服务在回复结束前断开了连接，因此没有收到完整回复。', 'The AI service disconnected before finishing its response, so the reply is incomplete.']],
  [['responseTooManyFailedAttempts'], ['AI 服务连续多次未能完成响应，当前请求已经停止。请稍后再继续。', 'The AI service failed to complete the response repeatedly, so this request has stopped. Try again later.']],
  [['internalServerError'], ['AI 服务内部发生错误，当前请求无法完成。请等待服务恢复后再继续。', 'The AI service encountered an internal error and could not complete this request. Wait for the service to recover.']],
  [
    ['model_not_found', 'modelUnavailable'],
    ['AI 服务找不到所选模型，或当前账号无权使用它。请检查模型名称和账号权限。', 'The AI service cannot find the selected model, or this account cannot access it. Check the model name and account access.', 'choose_model'],
  ],
  [
    ['content_filter', 'safety_violation'],
    ['AI 服务拒绝了这次请求的内容。请调整请求后再继续。', 'The AI service declined the content of this request. Revise it before continuing.'],
  ],
  [['ASTRAGIT_UNIFIED_QUEUE_HEAD_FAILED'], ['这条消息的处理已暂停，AstraGit 尚未确定具体原因。请查看错误详情。', 'Processing of this message is paused, and AstraGit has not identified the cause. See the error details.']],
  /** 队列调度失败不代表消息丢失，明确保留状态以免用户重复发送。 */
  [
    ['ASTRAGIT_UNIFIED_QUEUE_SCHEDULER_FAILED'],
    ['消息已保存，但处理已暂停。请在对话中检查状态并重新恢复，无需重复发送。', 'Your message is saved, but processing is paused. Check its status in the conversation and resume; do not send it again.', 'check'],
  ],
  [['ASTRAGIT_COMPUTER_SECURE_FIELD_BLOCKED'], ['密码、验证码等敏感字段需要由你在目标应用中填写。', 'Enter passwords, verification codes, and other sensitive fields yourself in the target app.']],
  [['ASTRAGIT_COMPUTER_DISABLED'], ['尚未启用电脑操作。请在“设置 → 浏览器”中启用并授予系统权限。', 'Computer actions are disabled. Enable them and grant system permissions under Settings → Browser.', 'settings']],
  [
    ['ASTRAGIT_MODEL_CONNECTION_INSECURE_HTTP_CONFIRMATION_REQUIRED'],
    [
      '此服务使用未加密的 HTTP，会暴露密钥和对话内容。请在连接设置中确认风险后再保存。',
      'This service uses unencrypted HTTP, which can expose credentials and conversations. Review and confirm the risk in connection settings before saving.',
      'model_settings',
    ],
  ],
  [['ASTRAGIT_TASK_NOT_FOUND'], ['找不到这项任务。请返回任务列表确认它是否仍然存在。', 'This task could not be found. Check whether it is still available in the task list.']],
  [['ASTRAGIT_TASK_ARCHIVED'], ['这项任务已归档，请先恢复任务再继续。', 'This task is archived. Restore it before continuing.']],
  [['ASTRAGIT_NATIVE_QUEUE_RECOVERY_REQUIRED'], ['消息处理已暂停。请在对话中检查上次处理状态后继续。', 'Message processing is paused. Check the previous request’s status in the conversation before continuing.', 'check']],
  [
    ['ASTRAGIT_MODEL_API_KEY_INVALID', 'ASTRAGIT_MODEL_API_KEY_REQUIRED'],
    ['未填写服务访问密钥（API Key）。请在模型供应商设置中填写。', 'The service API key is missing. Enter it in the model provider settings.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_MODEL_CATALOG_RESPONSE_INVALID'],
    ['模型服务返回的目录格式无法读取。请检查“模型目录路径”是否符合服务要求，或手动添加模型。', 'The model catalog response cannot be read. Check the model catalog path required by the service, or add models manually.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_MODEL_CATALOG_TIMEOUT', 'ASTRAGIT_MODEL_CATALOG_CONNECT_TIMEOUT'],
    ['模型服务未能及时响应。请检查服务地址和服务的运行状态。', 'The model service did not respond in time. Check the service address and whether it is running.', 'model_settings'],
  ],
  [['ASTRAGIT_MODEL_CONNECTION_ALREADY_EXISTS'], ['此模型连接已存在，请编辑已有连接。', 'This model connection already exists. Edit the existing connection.', 'model_settings']],
  [
    ['ASTRAGIT_MODEL_CONNECTION_IN_USE'],
    ['仍有项目在使用此模型连接。请先在这些项目的“可用模型”中移除相关模型，再删除连接。', 'Projects are still using this connection. Remove its models from Available models in those projects before deleting it.', 'model_settings'],
  ],
  [['ASTRAGIT_PROJECT_MODEL_SELECTION_INVALID'], ['选择中包含已不可用的模型。请重新选择当前可用模型。', 'Your selection contains unavailable models. Select models that are currently available.', 'choose_model']],
  [['ASTRAGIT_MODEL_CATALOG_HTTPS_PROTOCOL_MISMATCH'], ['服务地址使用 HTTPS，但该端口不支持 HTTPS。请检查服务地址和端口。', 'The service address uses HTTPS, but that port does not support HTTPS. Check the address and port.', 'model_settings']],
  [
    ['ASTRAGIT_MODEL_CATALOG_CERTIFICATE_UNTRUSTED'],
    [
      '此模型服务的 HTTPS 证书不受本机信任，连接已停止。请联系服务管理员修复证书。',
      'This Mac does not trust the model service’s HTTPS certificate, so the connection was stopped. Ask the service administrator to fix the certificate.',
      'model_settings',
    ],
  ],
  [
    ['ASTRAGIT_MODEL_CATALOG_CERTIFICATE_HOST_MISMATCH'],
    [
      '模型服务的证书与连接地址不匹配。请使用证书对应的地址，或联系服务管理员修复证书。',
      'The service certificate does not match its address. Use the address covered by the certificate or ask the administrator to fix it.',
      'model_settings',
    ],
  ],
  [
    ['ASTRAGIT_MODEL_CATALOG_CERTIFICATE_EXPIRED'],
    ['模型服务的 HTTPS 证书已过期，需要服务管理员更新证书后才能连接。', 'The model service’s HTTPS certificate has expired. The administrator must renew it before you can connect.', 'model_settings'],
  ],
  [['ASTRAGIT_MODEL_CATALOG_HOST_NOT_FOUND'], ['无法找到模型服务的地址。请检查地址是否正确，以及网络是否可用。', 'The model service address could not be resolved. Check the address and network connection.', 'model_settings']],
  [
    ['ASTRAGIT_MODEL_CATALOG_CONNECTION_REFUSED'],
    ['模型服务拒绝连接。请检查服务是否已启动，以及连接地址和端口是否正确。', 'The model service refused the connection. Check that it is running and that the address and port are correct.', 'model_settings'],
  ],
  [['ASTRAGIT_MODEL_CATALOG_CONNECTION_RESET'], ['模型服务在请求过程中断开了连接，未能读取完整模型列表。', 'The model service disconnected during the request, so the full model list could not be loaded.', 'retry']],
  [
    ['ASTRAGIT_MODEL_CATALOG_TLS_FAILED'],
    ['无法与模型服务建立加密连接。请联系服务管理员检查 HTTPS 配置。', 'An encrypted connection to the model service could not be established. Ask its administrator to check the HTTPS configuration.', 'model_settings'],
  ],
  [['ASTRAGIT_MODEL_CATALOG_NETWORK_FAILED'], ['未能连接模型目录，具体原因尚未确定。请查看错误详情。', 'The model catalog could not be reached, and the cause is not yet known. See the error details.']],
  [
    ['ASTRAGIT_IM_AGENT_PRESET_UNAVAILABLE'],
    ['机器人使用的智能体配置不可用。请在 AstraGit 桌面端的机器人设置中重新选择配置。', 'The bot’s agent settings are unavailable. Select an available configuration in the AstraGit desktop app’s bot settings.', 'settings'],
  ],
  [['ASTRAGIT_IM_ANSWER_REQUIRED'], ['请至少选择一个答案后再提交。', 'Select at least one answer before submitting.']],
  [
    ['ASTRAGIT_IM_APPROVAL_FAIL_CLOSED', 'ASTRAGIT_IM_APPROVAL_NOT_ADVERTISED'],
    ['Telegram 暂不支持允许这种操作。请在 AstraGit 桌面端查看并处理请求。', 'Telegram cannot approve this type of action. Review and handle the request in the AstraGit desktop app.'],
  ],
  [
    ['ASTRAGIT_IM_ATTACHMENT_INTEGRITY_FAILED', 'ASTRAGIT_IM_LONG_REPLY_INTEGRITY_FAILED'],
    ['附件内容或文件信息未通过检查，AstraGit 已停止发送。请在桌面端查看原文件。', 'The attachment failed content or file validation, so AstraGit stopped sending it. Check the original file in the desktop app.'],
  ],
  [['ASTRAGIT_IM_ATTACHMENT_PATH_INVALID'], ['附件位于不允许访问的目录中，AstraGit 已阻止读取。请在桌面端重新选择附件。', 'The attachment is outside the permitted folders, so AstraGit blocked access. Select the attachment again in the desktop app.']],
  [
    ['ASTRAGIT_IM_ATTACHMENT_ROOT_UNAVAILABLE', 'ASTRAGIT_IM_CONVERSATION_ATTACHMENT_ROOT_UNAVAILABLE'],
    ['AstraGit 无法访问附件保存目录。请在桌面端检查目录和文件权限。', 'AstraGit cannot access the attachment storage folder. Check the folder and file permissions in the desktop app.'],
  ],
  [['ASTRAGIT_IM_ATTACHMENT_TOO_LARGE'], ['单个附件不能超过 20 MiB，请选择更小的文件。', 'Each attachment must be no larger than 20 MiB. Choose a smaller file.']],
  [['ASTRAGIT_IM_ATTACHMENT_TOTAL_EXCEEDED'], ['一次发送的附件总大小不能超过 100 MiB，请分批发送。', 'Attachments in one message must total no more than 100 MiB. Send them in smaller batches.']],
  [
    ['ASTRAGIT_IM_CALLBACK_EXPIRED'],
    ['这个按钮已过期、已使用或不属于当前用户。请重新打开任务或对话，使用最新按钮。', 'This button has expired, was already used, or belongs to another user. Reopen the task or conversation and use its latest buttons.'],
  ],
  [
    ['ASTRAGIT_IM_CALLBACK_INVALID', 'ASTRAGIT_IM_CALLBACK_UNSUPPORTED'],
    ['此按钮无法用于当前操作。请重新打开任务或对话，使用最新按钮。', 'This button cannot be used for the current action. Reopen the task or conversation and use its latest buttons.'],
  ],
  [['ASTRAGIT_IM_COMMAND_INPUT_REQUIRED'], ['请在 /steer 后填写要补充给 AI 的内容。', 'Enter the additional instructions for the AI after /steer.']],
  [['ASTRAGIT_IM_COMMAND_UNSUPPORTED'], ['无法识别此命令。发送 /help 查看可用命令。', 'This command is not recognized. Send /help to see available commands.']],
  [['ASTRAGIT_IM_CONNECTION_EXISTS'], ['已经连接了一个 Telegram 机器人。请先移除现有连接，再添加新的机器人。', 'A Telegram bot is already connected. Remove the existing connection before adding another.', 'settings']],
  [
    ['ASTRAGIT_IM_CONNECTION_NOT_FOUND', 'ASTRAGIT_IM_CONNECTION_RECONFIGURE_REQUIRED'],
    ['Telegram 连接不可用。请在 AstraGit 桌面端重新配置机器人连接。', 'The Telegram connection is unavailable. Configure the bot connection again in the AstraGit desktop app.', 'settings'],
  ],
  [['ASTRAGIT_IM_CONNECTION_REVISION_CONFLICT'], ['机器人设置已被更新。请刷新后再修改。', 'The bot settings have changed. Refresh before editing them.']],
  [['ASTRAGIT_IM_CONVERSATION_NOT_SELECTED'], ['尚未选择对话。发送消息开始新对话，或发送 /conversations 选择已有对话。', 'No conversation is selected. Send a message to start one, or send /conversations to select an existing conversation.']],
  [['ASTRAGIT_IM_CONVERSATION_UNAVAILABLE'], ['所选对话已不可用。请发送 /conversations 选择其他对话，或发送 /new 开始新对话。', 'The selected conversation is unavailable. Send /conversations to choose another or /new to start a new one.']],
  [
    ['ASTRAGIT_IM_EMPTY_MESSAGE', 'ASTRAGIT_IM_INTERACTION_TEXT_REQUIRED'],
    ['消息中没有可处理的内容，请填写文字或添加支持的附件。', 'The message has no content to process. Enter text or add a supported attachment.'],
  ],
  [
    ['ASTRAGIT_IM_ENDPOINT_INVALID', 'ASTRAGIT_IM_TRUSTED_ENDPOINT_MISSING', 'ASTRAGIT_IM_UNTRUSTED_ENDPOINT'],
    ['当前 Telegram 用户尚未与此机器人配对。请在 AstraGit 桌面端完成配对。', 'This Telegram user is not paired with the bot. Complete pairing in the AstraGit desktop app.'],
  ],
  [
    ['ASTRAGIT_IM_SENDER_UNAVAILABLE', 'ASTRAGIT_IM_FILE_SENDER_UNAVAILABLE', 'ASTRAGIT_IM_MESSAGE_EDITOR_UNAVAILABLE'],
    ['AstraGit 的 Telegram 发送服务暂不可用。请在桌面端检查机器人连接。', 'The AstraGit Telegram sending service is unavailable. Check the bot connection in the desktop app.'],
  ],
  [
    ['ASTRAGIT_IM_PAIRING_INVALID', 'ASTRAGIT_IM_PAIRING_PLAINTEXT_UNAVAILABLE'],
    ['配对码已失效。请在 AstraGit 桌面端重新生成，并在 10 分钟内完成配对。', 'The pairing code is no longer valid. Generate a new code in the AstraGit desktop app and pair within 10 minutes.'],
  ],
  [
    ['ASTRAGIT_IM_PLAN_STALE', 'ASTRAGIT_IM_REQUEST_STALE'],
    ['这个请求已变化、已处理或无法通过 Telegram 回答。请在 AstraGit 桌面端查看最新请求。', 'This request has changed, was already handled, or cannot be answered through Telegram. Check the latest request in the AstraGit desktop app.'],
  ],
  [['ASTRAGIT_IM_REQUEST_INVALID'], ['Telegram 无法显示这个问题，请在 AstraGit 桌面端回答。', 'Telegram cannot display this question. Answer it in the AstraGit desktop app.']],
  [['ASTRAGIT_IM_PRIVATE_CHAT_REQUIRED'], ['请使用已配对账号与机器人进行一对一私聊，群聊不受支持。', 'Use a one-to-one private chat with the bot from the paired account. Group chats are not supported.']],
  [['ASTRAGIT_IM_PROJECT_NOT_FOUND'], ['机器人绑定的项目已不可用。请在 AstraGit 桌面端检查项目并重新配置连接。', 'The project linked to the bot is unavailable. Check the project and configure the connection again in the AstraGit desktop app.']],
  [['ASTRAGIT_IM_REMOTE_APPROVAL_DISABLED'], ['远程授权已关闭，请在 AstraGit 桌面端处理操作请求。', 'Remote approvals are disabled. Handle action requests in the AstraGit desktop app.']],
  [['ASTRAGIT_IM_TASK_COMMAND_UNSUPPORTED'], ['无法识别此任务命令。发送 /task 查看用法。', 'This task command is not recognized. Send /task to see usage instructions.']],
  [
    ['ASTRAGIT_IM_TASK_CONVERSATION_MISMATCH', 'ASTRAGIT_IM_TASK_CONVERSATION_UNAVAILABLE'],
    ['所选对话不可用或不属于此任务。请重新打开任务，选择“处理此任务”。', 'The selected conversation is unavailable or belongs to another task. Reopen the task and select Work on this task.'],
  ],
  [['ASTRAGIT_IM_TASK_EDIT_VALUE_REQUIRED'], ['任务修改内容不能为空，请填写新的标题或描述。', 'Task edits cannot be empty. Enter the new title or description.']],
  [['ASTRAGIT_IM_TASK_NOT_FOUND'], ['在机器人绑定的项目中找不到此任务。请打开任务列表重新选择。', 'This task could not be found in the bot’s project. Open the task list and select again.']],
  [['ASTRAGIT_IM_TASK_PAGE_INVALID'], ['页码必须是有效的正整数。请使用 /tasks 加页码，例如 /tasks 1。', 'Use a valid positive page number after /tasks, for example /tasks 1.']],
  [['ASTRAGIT_IM_TASK_STALE'], ['任务已被更新，本次修改未执行。请重新打开任务后修改。', 'The task has changed, so this edit was not applied. Reopen the task before editing.']],
  [['ASTRAGIT_IM_TASK_STATUS_REQUIRED'], ['请填写任务和目标状态，例如 /task status 任务编号 状态。', 'Enter the task and target status, for example /task status task-code status.']],
  [
    ['ASTRAGIT_IM_TASK_TERMINAL_STATUS_DESKTOP_REQUIRED'],
    ['完成或取消任务可能停止对话并清理工作目录，请在 AstraGit 桌面端确认。', 'Completing or cancelling a task may stop conversations and clean up working folders. Confirm this in the AstraGit desktop app.'],
  ],
  [['ASTRAGIT_IM_TASK_TITLE_REQUIRED'], ['请在 /task create 后填写任务标题。', 'Enter a task title after /task create.']],
  [['ASTRAGIT_IM_TOKEN_FORMAT_INVALID'], ['机器人密钥格式不正确，请复制 BotFather 提供的完整密钥。', 'The bot token format is invalid. Copy the complete token provided by BotFather.', 'settings']],
  [
    ['ASTRAGIT_IM_TOKEN_MISSING', 'ASTRAGIT_IM_TOKEN_REQUIRED'],
    ['机器人密钥不可用。请在 AstraGit 桌面端的机器人设置中填写 BotFather 提供的密钥。', 'The bot token is unavailable. Enter the token provided by BotFather in the AstraGit desktop app’s bot settings.', 'settings'],
  ],
  [['ASTRAGIT_COMPUTER_APP_NOT_RUNNING'], ['目标应用没有运行。请先打开应用，再让 AI 继续操作。', 'The target app is not running. Open it before asking the AI to continue.']],
  [
    ['ASTRAGIT_COMPUTER_ACCESSIBILITY_PERMISSION_REQUIRED'],
    [
      '尚未授予 AstraGit 辅助功能权限。请前往 AstraGit 系统设置的 Computer Use 完成授权；本次操作不会自动重试。',
      'Accessibility permission is missing. Complete authorization in AstraGit Computer Use settings; this action will not retry automatically.',
      'settings',
    ],
  ],
  [
    ['ASTRAGIT_COMPUTER_SCREEN_CAPTURE_PERMISSION_REQUIRED'],
    [
      '尚未授予 AstraGit 录屏权限。请前往 AstraGit 系统设置的 Computer Use 完成授权；本次操作不会自动重试。',
      'Screen Recording permission is missing. Complete authorization in AstraGit Computer Use settings; this action will not retry automatically.',
      'settings',
    ],
  ],
  [['ASTRAGIT_COMPUTER_SCREEN_LOCKED'], ['电脑已锁定或当前桌面不可用，AI 暂时不能操作应用。解锁并返回桌面后再继续。', 'The computer is locked or the desktop is unavailable. Unlock it and return to the desktop before continuing.']],
  [['ASTRAGIT_COMPUTER_ELEMENT_STALE'], ['目标应用的内容已变化。需要重新读取页面后才能操作。', 'The target app’s content has changed. It must be read again before the action can continue.']],
  [['ASTRAGIT_COMPUTER_TARGET_UNAVAILABLE'], ['无法确认要操作的控件，本次动作尚未执行。需要重新读取目标窗口。', 'The target control could not be identified. The action has not run; inspect the target window again.']],
  [
    ['ASTRAGIT_COMPUTER_ACTION_CHANGED'],
    ['操作目标、内容或授权状态已变化，本次动作尚未执行。需要重新读取窗口并确认实际操作。', 'The action target, contents, or authorization has changed. The action has not run; inspect the window and confirm the actual action again.'],
  ],
  [
    ['ASTRAGIT_COMPUTER_SELF_CONTROL_BLOCKED', 'ASTRAGIT_COMPUTER_ASTRAGIT_CONTROL_BLOCKED'],
    ['AI 不能代替你操作 AstraGit 的授权窗口。请由你直接确认或拒绝。', 'The AI cannot operate AstraGit approval windows on your behalf. Approve or decline the request yourself.'],
  ],
  [['ASTRAGIT_RECOVERED_UNSENT_CONFIRMATION_REQUIRED'], ['恢复对话时发现这条消息尚未发送，请选择发送或取消。', 'This message was not sent before the conversation was restored. Choose to send or cancel it.']],
  [['ASTRAGIT_CODEX_LOGIN_REQUIRED'], ['尚未登录 Codex，无法使用该服务。请在“设置 → AI 连接”中登录。', 'Codex is not signed in. Sign in under Settings → AI connections to use this service.', 'sign_in']],
  [
    ['ASTRAGIT_CODEX_DEPENDENCY_UNAVAILABLE'],
    [
      '无法启动本机 Codex，订阅登录和模型连接暂不可用。请查看错误详情，并按官方安装指引安装或修复 Codex 后重新登录。',
      'Codex could not start on this computer, so subscription sign-in and model connections are unavailable. See the error details and official installation guide, then install or repair Codex and sign in again.',
      'settings',
    ],
  ],
  [['ASTRAGIT_CODEX_NOT_READY'], ['Codex 服务尚未就绪。请在“设置 → 模型供应商”中点击“重新连接 Codex”后再试。', 'Codex is not ready. Select Reconnect Codex under Settings → Model providers and try again.', 'model_settings']],
  [
    ['ASTRAGIT_CODEX_UPDATE_EXTERNAL_INSTALLATION'],
    ['这份 Codex 由你自行安装，AstraGit 不会修改它。请使用原安装方式更新，再重新检测。', 'This Codex installation is managed outside AstraGit. Update it with its original installer, then check again.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_CODEX_UPDATE_CONFIRMATION_REQUIRED', 'ASTRAGIT_CODEX_UPDATE_TARGET_CHANGED'],
    ['Codex 更新需要确认当前目标版本。请重新检测后，再点击安装。', 'Check for Codex updates again, then select the version to install.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_CODEX_UPDATE_BUSY', 'ASTRAGIT_CODEX_MAINTENANCE_IN_PROGRESS'],
    ['Codex 仍有任务、授权或更新正在处理，请完成后再更新。', 'Codex still has work, approvals, or an update in progress. Wait for them to finish before updating.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_CODEX_UPDATE_NOT_APPLIED'],
    ['安装结果尚未确认，请先重新检测 Codex 的实际版本，不要直接重复安装。', 'The installation result is unconfirmed. Check the actual Codex version before attempting another installation.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_CODEX_UPDATE_ACTIVATION_FAILED'],
    [
      'Codex 程序已安装，但连接未完成。请点击“重新连接 Codex”。AstraGit 未自动降级或用旧数据覆盖对话。',
      'Codex is installed, but reconnection failed. Select Reconnect Codex. AstraGit has not downgraded or overwritten conversations with older data.',
      'model_settings',
    ],
  ],
  [['ASTRAGIT_CODEX_LOGIN_TIMED_OUT'], ['登录等待超时，配置已保留。请重新登录。', 'Sign-in timed out. Your configuration is preserved; try again.', 'sign_in']],
  [['ASTRAGIT_CODEX_LOGIN_FAILED'], ['这次 Codex 登录未完成，请重新登录；具体原因可查看详情。', 'This Codex sign-in did not complete. Sign in again and check the details for the cause.', 'sign_in']],
  [['ASTRAGIT_CODEX_LOGIN_UNAVAILABLE'], ['这次 Codex 登录已失效，请重新发起登录。', 'This Codex sign-in is no longer available. Start a new sign-in.', 'sign_in']],
  [['ASTRAGIT_CODEX_MODEL_SYNC_FAILED'], ['账号已登录，但订阅模型尚未同步成功。请检查网络和模型来源配置后重试。', 'Signed in, but subscription models have not synced. Check the network and model source configuration, then retry.', 'retry']],
  [
    ['ASTRAGIT_CODEX_MODEL_CATALOG_FIXED'],
    [
      '账号已登录，但固定的本地模型名单阻止了订阅模型更新。请取消 model_catalog_json 配置后重试。',
      'Signed in, but a fixed local model catalog prevents subscription model updates. Remove the model_catalog_json override and retry.',
      'retry',
    ],
  ],
  [['ASTRAGIT_CODEX_LOGIN_BROWSER_OPEN_FAILED'], ['无法打开官方登录页，请检查系统浏览器后重试。', 'Could not open the official sign-in page. Check your system browser and retry.', 'sign_in']],
  [['ASTRAGIT_CODEX_CONFIG_ACTIVATION_REQUIRED'], ['配置已导入，但尚未启用。请重试启用。', 'Configuration was imported but is not active. Retry activation.', 'settings']],
  [
    ['ASTRAGIT_CODEX_PROVIDER_CREDENTIAL_UNAVAILABLE', 'ASTRAGIT_MODEL_CONNECTION_CREDENTIAL_UNAVAILABLE', 'ASTRAGIT_MODEL_CONNECTION_API_KEY_REQUIRED'],
    ['AI 服务的登录信息或 API 密钥不可用。请检查对应的模型连接设置。', 'The AI service credentials or API key are unavailable. Check the model connection settings.', 'model_settings'],
  ],
  [
    ['ASTRAGIT_CODEX_MODEL_AT_CAPACITY', 'serverOverloaded'],
    ['所选模型目前繁忙，无法处理这次请求。可以切换模型，或稍后再试。', 'The selected model is busy and cannot handle this request. Choose another model or try again later.', 'choose_model'],
  ],
  // 此错误同时用于订阅与第三方模型；不能一律要求重新连接 Codex。
  [
    ['ASTRAGIT_CONTEXT_MODEL_WINDOW_UNAVAILABLE'],
    ['暂时无法读取所选模型的使用限制，消息尚未发送。请检查模型配置，或选择其他模型。', 'The selected model’s limits are unavailable, so the message was not sent. Check the model configuration or choose another model.', 'model_settings'],
  ],
  // 任务文档读取失败保留具体原因；缺少可选文档由读取入口正常处理，不会进入这些错误分支。
  [
    ['项目 docs 不是普通目录或是符号链接。', 'ASTRAGIT_CONTEXT_SOURCE_PATH_INVALID: 项目 docs 不是普通目录或是符号链接。'],
    ['AstraGit 要读取的 docs 不是普通文件夹，或是指向其他位置的链接。请检查该目录。', 'The docs entry AstraGit is trying to read is not a regular folder or is a symbolic link. Check that entry.'],
  ],
  [['ASTRAGIT_CONTEXT_SOURCE_ROOT_NOT_FOUND'], ['任务文档所在的项目目录不存在或无法读取。请检查目录位置和访问权限。', 'The project folder containing task documents does not exist or cannot be read. Check its location and access permissions.']],
  [['ASTRAGIT_CONTEXT_SOURCE_NOT_FOUND'], ['找不到要读取的任务文档。请检查项目 docs 目录中的文件是否仍然存在。', 'The task document could not be found. Check whether the file still exists in the project docs folder.']],
  [['ASTRAGIT_CONTEXT_SOURCE_PATH_INVALID'], ['任务文档的路径、文件类型或内容格式不符合读取要求。请查看错误详情。', 'The task document path, file type, or content format does not meet the reading requirements. See the error details.']],
  [
    ['ASTRAGIT_CONTEXT_SOURCE_CHANGED'],
    ['任务文档在读取期间发生了变化，本次读取已停止。请等待文档保存完成后重新操作。', 'The task document changed while it was being read, so reading stopped. Wait for the document to finish saving, then try again.'],
  ],
  [
    ['ASTRAGIT_MODEL_NOT_READY', 'ASTRAGIT_MODEL_CONNECTION_NOT_FOUND', 'ASTRAGIT_CONVERSATION_ROUTE_CHANGED'],
    ['所选模型的连接已更改或不可用。请检查模型设置并重新选择可用模型。', 'The selected model connection has changed or is unavailable. Check its settings and select an available model.', 'choose_model'],
  ],
  [['ASTRAGIT_LOCAL_API_READ_TIMEOUT'], ['AstraGit 的后台服务未能及时响应，当前信息暂时无法读取。', 'The AstraGit background service did not respond in time. This information cannot be loaded yet.', 'retry']],
  [['ASTRAGIT_CODEX_RPC_TIMEOUT'], ['Codex 未能在限定时间内响应，AstraGit 暂时无法确认请求的处理情况。', 'Codex did not respond in time. AstraGit cannot yet confirm the request’s progress.', 'check']],
  [['ASTRAGIT_EXECUTION_HOST_DRAINING'], ['AstraGit 正在重启后台服务，暂时无法处理新的操作。', 'AstraGit is restarting its background service and cannot handle new actions yet.', 'retry']],
  [
    ['ASTRAGIT_STORAGE_READ_ONLY_FAULT'],
    ['AstraGit 的本地数据发生读写错误，已暂停修改以保护现有数据。请使用页面上的数据恢复入口。', 'AstraGit encountered a local data error and paused changes to protect existing data. Use the data recovery action on this page.'],
  ],
  [
    ['ASTRAGIT_STORAGE_SCHEMA_FENCED'],
    ['数据目录中的数据库受其他写入方的结构围栏保护，AstraGit 无法记录迁移。请改用新的数据目录；如确认不再需要该库，备份后移除其 git-app.db 再启动。', 'The database in this data directory is structurally fenced by another writer and AstraGit cannot record its migrations. Use a fresh data directory, or back up and remove its git-app.db first if its contents are no longer needed.'],
  ],
  [
    ['ASTRAGIT_ARTIFACT_SCHEMA_CONFLICT', 'ASTRAGIT_COMMAND_DELIVERY_SCHEMA_CONFLICT'],
    ['数据目录中的数据库与当前 AstraGit 的数据结构定义不一致，已拒绝打开以免损坏现有数据。请改用新的数据目录，或备份后处理该库。', 'The database in this data directory does not match the current AstraGit data structure definitions and was not opened, to protect existing data. Use a fresh data directory, or back up and handle that database first.'],
  ],
  [['ASTRAGIT_CONVERSATION_ARCHIVE_PENDING_MESSAGES'], ['还有消息等待处理，因此暂时不能归档。请先处理或取消这些消息。', 'Messages are still waiting to be processed. Finish or cancel them before archiving.']],
  [['ASTRAGIT_CONVERSATION_ARCHIVE_PENDING_REQUEST'], ['AI 正在等待你的回答或授权，因此暂时不能归档。请先处理会话中的问题。', 'The AI is waiting for your answer or approval. Resolve the request in the conversation before archiving.']],
  [['ASTRAGIT_CONVERSATION_ARCHIVE_ACTIVE'], ['AI 仍在处理这段对话，因此暂时不能归档。请等待处理结束，或先停止当前处理。', 'The AI is still working on this conversation. Wait for it to finish or stop the current work before archiving.']],
  [['ASTRAGIT_NATIVE_CONVERSATION_IN_PROGRESS'], ['会话中仍有未结束的处理，暂时不能归档。请查看会话中的处理状态。', 'This conversation still has unfinished work and cannot be archived yet. Check its current status.']],
  [
    ['ASTRAGIT_CONVERSATION_ARCHIVE_STATE_UNCONFIRMED'],
    ['暂时无法确认上次处理是否结束，尚未归档。请检查会话状态。', 'The conversation has not been archived because its previous work could not be confirmed as finished. Check the conversation status.', 'check'],
  ],
  [
    ['ASTRAGIT_CONVERSATION_NOT_FOUND', 'ASTRAGIT_NATIVE_CONVERSATION_NOT_FOUND'],
    ['找不到这段会话。它可能已被移除，请返回会话列表确认。', 'This conversation could not be found. It may have been removed; check the conversation list.'],
  ],
  [['ASTRAGIT_PROJECT_NOT_FOUND'], ['找不到对应项目。请返回项目列表确认项目是否仍然存在。', 'The project could not be found. Check whether it is still available in the project list.']],
  // 路径校验同时服务于变更记录和用户主动恢复，不将具体文件操作扩大成整段会话失败。
  [['ASTRAGIT_TURN_CHANGE_SET_PATH_FORBIDDEN'], ['部分文件超出本会话的工作目录，本轮修改无法撤销或重新应用。', 'Some files are outside this conversation’s working folder. Changes from this turn cannot be undone or reapplied.']],
  [['ASTRAGIT_TURN_CHANGE_SET_PATH_INVALID'], ['部分文件路径无效，本轮修改无法撤销或重新应用。', 'Some file paths are invalid. Changes from this turn cannot be undone or reapplied.']],
  [['ASTRAGIT_TURN_CHANGE_SET_UNAVAILABLE'], ['本轮文件变更记录不完整，无法安全撤销或重新应用。', 'File change records for this turn are incomplete. Changes cannot be safely undone or reapplied.']],
  [['ASTRAGIT_NATIVE_QUEUE_PROVIDER_ARCHIVED'], ['这段会话已归档，需要先恢复会话才能继续。', 'This conversation is archived. Restore it before continuing.']],
  [
    ['ASTRAGIT_NATIVE_SUBMISSION_NOT_EDITABLE', 'ASTRAGIT_NATIVE_SUBMISSION_NOT_RETRYABLE'],
    ['这条消息的处理状态已变化，当前不能执行该操作。请查看最新消息状态。', 'The message’s processing state has changed, so this action is no longer available. Check its latest status.'],
  ],
  [
    ['ASTRAGIT_NATIVE_SUBMISSION_OUTCOME_UNKNOWN', 'ASTRAGIT_NATIVE_SUBMISSION_DELIVERY_UNCONFIRMED', 'ASTRAGIT_CONVERSATION_COMMAND_OUTCOME_UNKNOWN', 'ASTRAGIT_CONVERSATION_DISPATCH_COMMAND_OUTCOME_UNKNOWN', 'ASTRAGIT_COMMAND_DELIVERY_REPLAY_BLOCKED'],
    ['尚未确认上次操作是否已执行，AstraGit 已暂停重复执行以避免重复处理。', 'AstraGit has not confirmed whether the previous action ran and has paused repeated attempts to avoid duplicate work.', 'check'],
  ],
  [
    ['ASTRAGIT_COMMAND_DELIVERY_IDEMPOTENCY_CONFLICT'],
    ['这次操作与已有提交记录冲突，AstraGit 已阻止重复执行。请刷新并查看原提交状态。', 'This action conflicts with an existing submission. AstraGit blocked duplicate execution. Refresh and check the original submission.', 'check'],
  ],
  [['ASTRAGIT_ASYNC_QUESTION_ALREADY_SUBMITTED'], ['该问题已有回答，本次未重复发送。请通过普通消息补充。', 'This question already has an answer. Nothing was sent again. Use a regular message to add more information.']],
  [['ASTRAGIT_ASYNC_QUESTION_TURN_ENDED'], ['原轮次已结束，回答未发送，草稿已保留。请明确选择作为新消息发送。', 'The original turn has ended. Your answer was not sent and the draft is preserved. Choose to send it as a new message.']],
  [
    ['ASTRAGIT_NATIVE_PROVIDER_STATE_UNCONFIRMED', 'ASTRAGIT_PROVIDER_STOP_RECOVERY_REQUIRED'],
    ['尚未确认 AI 上次的处理是否已经结束，暂时不能继续。', 'AstraGit has not confirmed that the AI’s previous work has ended, so it cannot continue yet.', 'check'],
  ],
  [
    ['ASTRAGIT_CODEX_PERMISSION_GRANT_EXCEEDS_POLICY', 'ASTRAGIT_PERMISSION_DENIED'],
    ['当前没有执行此操作所需的权限。请检查相关文件或应用的访问权限。', 'This action needs access that has not been granted. Check the relevant file or app permissions.', 'settings'],
  ],
  // 系统权限限制不能通过 AstraGit 设置解除，具体受限位置保留在错误详情中。
  [
    ['EACCES', 'EPERM'],
    [
      '系统拒绝了 AstraGit 的访问请求，当前操作无法完成。请检查所选文件或文件夹的位置及访问权限，具体位置可查看错误详情。',
      'The system denied AstraGit access, so this action could not be completed. Check the selected file or folder location and its access permissions. See the error details for the affected location.',
    ],
  ],
  [
    ['ASTRAGIT_COMPUTER_SENSITIVE_ACTION_DECLINED', 'ASTRAGIT_BROWSER_SENSITIVE_ACTION_DECLINED'],
    ['你已拒绝这次操作，AI 不会继续执行它。', 'You declined this action, so the AI will not perform it.'],
  ],
  [
    ['ASTRAGIT_NATIVE_CONVERSATION_WORKTREE_UNAVAILABLE'],
    ['任务工作目录恢复失败，暂时无法继续对话。请检查任务目录和分支后再继续。', 'The task working folder could not be restored, so the conversation cannot continue yet. Check the task folder and branch before continuing.', 'check'],
  ],
  [
    ['ASTRAGIT_CONVERSATION_EXECUTION_LEASE_HELD'],
    ['这段对话仍有一次发送准备尚未结束，暂时不能发送下一条消息。请检查对话状态后再继续。', 'A send is still being prepared for this conversation. Check the conversation state before sending another message.', 'check'],
  ],
  [
    ['ASTRAGIT_NATIVE_WORKTREE_UNAVAILABLE', 'ASTRAGIT_TASK_WORKSPACE_UNAVAILABLE'],
    ['本次任务使用的工作目录无法访问。请检查目录是否存在，以及 AstraGit 是否有访问权限。', 'The task’s working folder cannot be accessed. Check that it exists and that AstraGit has permission to access it.', 'settings'],
  ],
  [
    ['ENOENT'],
    [
      '找不到需要的文件或程序。请确认文件是否已移动或删除；如果选择了程序，请确认它已安装且位置正确。',
      'A required file or program could not be found. Check whether the file was moved or deleted. If you selected a program, check that it is installed and its location is correct.',
    ],
  ],
  [['EROFS'], ['所选位置只允许读取，无法保存改动。请选择可以写入的文件夹后再保存。', 'The selected location is read-only, so changes could not be saved. Choose a writable folder and save again.']],
  [['ENOSPC'], ['磁盘可用空间不足，无法完成此操作。请释放空间后再继续。', 'There is not enough disk space to complete this action. Free up space before continuing.']],
  [['ECONNREFUSED'], ['目标服务拒绝了连接。请确认服务已启动，并检查连接地址。', 'The destination service refused the connection. Check that it is running and that the address is correct.', 'settings']],
  [
    ['ENOTFOUND', 'EAI_AGAIN'],
    ['无法找到服务地址。请检查连接地址和网络设置。', 'The service address could not be resolved. Check the address and network settings.', 'settings'],
  ],
  [
    ['ECONNRESET', 'ETIMEDOUT'],
    ['与服务的连接中断或超时，这次操作没有取得完整响应。', 'The service connection was interrupted or timed out before a complete response was received.', 'retry'],
  ],
];

function isLikelyErrorCode(value: string): boolean {
  const candidate = value.trim();
  return /^[A-Z][A-Z0-9_.:-]{1,127}$/u.test(candidate) || explanations.some(([codes]) => codes.includes(candidate));
}

/** 只拆除自身跨进程调用和 Error 类型的固定前缀，不根据任意错误正文猜测原因。 */
function unwrapAstraGitErrorMessage(message: string): string {
  let unwrapped = message;
  for (let depth = 0; depth < 3; depth += 1) {
    const next = unwrapped.replace(/^Error invoking remote method 'astragit:[^'\r\n]+': (?:[A-Za-z_$][\w$]*Error: |Error: )?/u, '');
    if (next === unwrapped) break;
    unwrapped = next;
  }
  return unwrapped.replace(/^(?:[A-Za-z_$][\w$]*Error|Error):\s*/u, '');
}

/** 只返回允许跨界面传递的诊断字段；限制深度避免循环对象和无界错误链。 */
export function userFacingErrorCause(error: unknown, depth = 0): UserFacingErrorCause {
  const value = error !== null && typeof error === 'object' ? (error as Record<string, unknown>) : {};
  // 字符串形式的历史错误只识别开头的完整错误码，不猜测正文关键词。
  const errorField = typeof value.error === 'string' ? value.error : '';
  const message =
    typeof value.message === 'string' && value.message.trim()
      ? value.message
      : typeof error === 'string'
        ? error
        : errorField && !isLikelyErrorCode(errorField)
          ? errorField
          : typeof value.details === 'string'
            ? value.details
            : typeof value.additionalDetails === 'string'
              ? value.additionalDetails
              : Array.isArray(value.additionalDetails)
                ? value.additionalDetails.filter((item): item is string => typeof item === 'string').join('\n')
                : '';
  // Electron 会在 message 外包裹固定 IPC 前缀，仅拆解 AstraGit 自身通道的这一格式。
  const codeMessage = unwrapAstraGitErrorMessage(message);
  const code = typeof value.code === 'string' ? value.code : errorField && isLikelyErrorCode(errorField) ? errorField : /^([A-Z][A-Z0-9_]+)(?::|$)/u.exec(codeMessage)?.[1];
  // 仅保留诊断对象的有界标量字段，避免跨界面携带凭据对象或大块业务数据。
  const detailFields =
    value.details && typeof value.details === 'object' && !Array.isArray(value.details)
      ? Object.entries(value.details)
          .filter(([, detail]) => typeof detail === 'string' || typeof detail === 'number' || typeof detail === 'boolean')
          .slice(0, 16)
      : [];
  return {
    ...(code && /^[A-Za-z0-9_.:-]{1,128}$/u.test(code) ? { code } : {}),
    ...(value.blockedBy === 'tracked' || value.blockedBy === 'untracked' || value.blockedBy === 'both' ? { blockedBy: value.blockedBy } : {}),
    ...(value.operationStatus === 'completed' || value.operationStatus === 'conflict' || value.operationStatus === 'unknown_after_write' || value.operationStatus === 'failed_before_write' ? { operationStatus: value.operationStatus } : {}),
    // Canonical relative paths are data, not log prose: keep whitespace and
    // newlines intact so the file can still be located in the refreshed status.
    ...(Array.isArray(value.affectedFiles) ? { affectedFiles: value.affectedFiles.filter((path): path is string => typeof path === 'string' && Boolean(path) && !path.includes('\0') && !path.startsWith('/') && !/^[A-Za-z]:[\\/]/u.test(path) && !path.split('/').includes('..')).slice(0, 200).map(path => path.slice(0, 4096)) } : {}),
    ...(typeof value.affectedFileCount === 'number' && Number.isSafeInteger(value.affectedFileCount) && value.affectedFileCount >= 0 ? { affectedFileCount: value.affectedFileCount } : {}),
    message: redactUserFacingErrorDetails(message),
    ...(typeof value.details === 'string'
      ? { details: redactUserFacingErrorDetails(value.details) }
      : typeof value.additionalDetails === 'string'
        ? { details: redactUserFacingErrorDetails(value.additionalDetails) }
        : Array.isArray(value.additionalDetails)
          ? { details: redactUserFacingErrorDetails(value.additionalDetails.filter((item): item is string => typeof item === 'string').join('\n')) }
          : detailFields.length > 0
            ? { details: redactUserFacingErrorDetails(JSON.stringify(Object.fromEntries(detailFields))) }
            : {}),
    ...(depth < 3 && value.cause && value.cause !== error ? { cause: userFacingErrorCause(value.cause, depth + 1) } : {}),
  };
}

/** 原文进入详情前移除密钥、个人路径和堆栈；摘要不能成为敏感信息的旁路。 */
export function redactUserFacingErrorDetails(value: string): string {
  return value
    .replace(/(^|\n)\s*(authorization|proxy-authorization|cookie|set-cookie)\s*:\s*[^\r\n]*/giu, '$1$2: [REDACTED]')
    .replace(/\b([A-Za-z0-9_.-]*(?:api[ _-]?key|(?:access|refresh|session)[ _-]?token|token|password|passphrase|secret|authorization|cookie))["']?\s*[=:]\s*(["'])(?:\\.|(?!\2)[^\r\n])*?\2/giu, '$1=[REDACTED]')
    .replace(/(https?:\/\/[^\s?#]+)\?[^\s#]*/giu, '$1?[REDACTED]')
    .replace(/\b(Bearer|Basic)\s+[^\s,;"']+/giu, '$1 [REDACTED]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,}|glpat-[A-Za-z0-9_-]{20,})\b/gu, '[REDACTED]')
    .replace(/\b\d{5,20}:[A-Za-z0-9_-]{20,128}\b/gu, '[REDACTED]')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?-----END [^-]*PRIVATE KEY-----/gu, '[REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{6,}/gu, '[REDACTED]')
    .replace(/\b([A-Za-z0-9_.-]*(?:api[ _-]?key|(?:access|refresh|session)[ _-]?token|token|password|passphrase|secret|authorization|cookie))["']?\s*[=:]\s*["']?[^\s,;"'&]+/giu, '$1=[REDACTED]')
    .replace(/((?:https?|ssh):\/\/)[^\s/@]+@/giu, '$1[REDACTED]@')
    .replace(/(?:file:\/\/)?\/(?:Users|home)\/[^\s,;"'<>]+/gu, '[LOCAL PATH]')
    .replace(/[A-Za-z]:\\[^\s,;"'<>]+/gu, '[LOCAL PATH]')
    .split(/\r?\n/u)
    .filter((line) => !/^\s*at\s/u.test(line))
    .join('\n')
    .trim()
    .slice(0, 2000);
}

/** 这些文案只是旧版兜底，不应再次作为“具体原因”回显到新的错误弹窗。 */
function isGenericErrorMessage(value: string): boolean {
  return (
    /^(?:error|unknown error|未知错误|发生了未知错误)[.!。]?$/iu.test(value.trim()) || /^(?:AstraGit 尚未识别这次错误的具体原因。请查看错误详情。|AstraGit has not identified the cause of this error\. See the error details\.)$/u.test(value.trim())
  );
}

/** 去掉 Electron IPC 的固定包装，只保留适合直接显示的一行具体原因。 */
function visibleFallbackMessage(item: UserFacingErrorCause): string {
  const withoutTransportPrefix = unwrapAstraGitErrorMessage(item.message);
  const withoutCodePrefix = item.code && withoutTransportPrefix.startsWith(`${item.code}:`) ? withoutTransportPrefix.slice(item.code.length + 1) : withoutTransportPrefix;
  const message = withoutCodePrefix.replace(/\s+/gu, ' ').trim();
  if (message && !isGenericErrorMessage(message)) return message.slice(0, 600);
  const detail = item.details?.replace(/\s+/gu, ' ').trim() ?? '';
  return detail && !isGenericErrorMessage(detail) ? detail.slice(0, 600) : '';
}

/** 未收录的错误也必须显示已有的具体原因，不能把原始消息只藏在详情中。 */
function describeUncataloguedError(chain: readonly UserFacingErrorCause[], language: UserFacingErrorLanguage): string {
  const candidates = [...chain].reverse().map((item) => ({ item, message: visibleFallbackMessage(item) }));
  const specific = candidates.find(({ item, message }) => message && message !== item.code && !isGenericErrorMessage(message));
  if (specific) return specific.message;
  const available = candidates.find(({ message }) => Boolean(message) && !isGenericErrorMessage(message));
  if (available) return available.message;
  const code = candidates.find(({ item }) => Boolean(item.code))?.item.code;
  if (code) return language === 'zh-CN' ? `操作失败（错误代码：${code}）。` : `The action failed (error code: ${code}).`;
  return language === 'zh-CN' ? '发生了未知错误。' : 'An unknown error occurred.';
}

const checkoutBlockExplanations: Readonly<Record<'tracked' | 'untracked', ErrorExplanation>> = {
  tracked: [
    '已跟踪文件的本地修改会被目标内容覆盖，本次切换未执行。请先提交或贮藏这些修改，再重新切换。',
    'Local changes to tracked files would be overwritten by the target, so the checkout was not performed. Commit or stash these changes before checking out again.',
  ],
  untracked: [
    '本地未跟踪文件会被目标内容覆盖，本次切换未执行。请先备份并移开这些文件，或在贮藏时勾选“包含未跟踪文件”，再重新切换。',
    'Local untracked files would be overwritten by the target, so the checkout was not performed. Back up and move these files, or stash them with Include untracked files enabled, before checking out again.',
  ],
};

const conflictWriteUnconfirmedExplanation: ErrorExplanation = [
  '冲突保存结果尚未确认，工作区或暂存区可能已变化。请保留草稿，先刷新并重新载入冲突文件核对，不要重复保存或覆盖。',
  'The conflict save result is unconfirmed, and the working tree or index may have changed. Keep the draft, refresh, and reload the conflict to check it before saving or overwriting again.',
  'check',
];

const gitRefreshOutcomeExplanations: Readonly<Record<'completed' | 'conflict', ErrorExplanation>> = {
  completed: [
    'Git 操作已完成，但刷新最新仓库状态失败。请先刷新并核对当前状态，不要重复执行刚才的 Git 操作。',
    'The Git action completed, but refreshing the latest repository state failed. Refresh and check the current state without repeating the Git action.',
    'check',
  ],
  conflict: [
    'Git 操作已执行并留下冲突，但刷新最新仓库状态失败。请先刷新并核对冲突文件，再处理冲突；不要重复执行刚才的 Git 操作。',
    'The Git action ran and left conflicts, but refreshing the latest repository state failed. Refresh and check the conflicted files before resolving them; do not repeat the Git action.',
    'check',
  ],
};

function gitRefreshOutcomeExplanation(item: UserFacingErrorCause): ErrorExplanation | null {
  return item.code === 'ASTRAGIT_GIT_ACTION_REFRESH_FAILED' && (item.operationStatus === 'completed' || item.operationStatus === 'conflict') ? gitRefreshOutcomeExplanations[item.operationStatus] : null;
}

/** 只根据 Git 边界提供的明确分类细化建议；普通贮藏默认不包含未跟踪文件。 */
function gitCheckoutBlockExplanation(item: UserFacingErrorCause): ErrorExplanation | null {
  return item.code === 'ASTRAGIT_GIT_CHECKOUT_BLOCKED' && (item.blockedBy === 'tracked' || item.blockedBy === 'untracked') ? checkoutBlockExplanations[item.blockedBy] : null;
}

/** 优先解释已知原因；页面可提供未知错误简述，避免把原始诊断当作首屏摘要。 */
export function describeUserFacingError(error: unknown, language: UserFacingErrorLanguage = 'zh-CN', fallbackMessage?: string): UserFacingErrorDescription {
  const root = userFacingErrorCause(error);
  const chain: UserFacingErrorCause[] = [];
  for (let item: UserFacingErrorCause | undefined = root; item; item = item.cause) chain.push(item);
  // 已解释过的字符串仍可切换语言，避免再次格式化时丢失原因。
  const normalizedMessage = unwrapAstraGitErrorMessage(root.message);
  const translated = [...explanations.map(([, copy]) => copy), ...Object.values(checkoutBlockExplanations), ...Object.values(gitRefreshOutcomeExplanations), conflictWriteUnconfirmedExplanation].find((copy) => copy[0] === normalizedMessage || copy[1] === normalizedMessage);
  // 发送后核对可能包住读取失败，仍优先解释刷新状态，底层原因继续完整保留在详情中。
  const readFailure = chain.find((item) => item.code === 'ASTRAGIT_CONVERSATION_READ_FAILED' || item.code === 'ASTRAGIT_CONVERSATION_ARCHIVE_STATE_UNCONFIRMED');
  // 写入请求超时不能根据已收到的局部原因推断最终结果。
  const mutationOutcome = chain.find((item) => item.code === 'ASTRAGIT_LOCAL_API_MUTATION_OUTCOME_UNKNOWN');
  // 冲突保存发生部分写入后，不能用写入前校验文案承诺草稿从未落盘。
  const conflictFailure = chain.find((item) => item.code?.startsWith('ASTRAGIT_GIT_CONFLICT_'));
  const conflictWriteUnconfirmed = conflictFailure && chain.some((item) => item.operationStatus === 'unknown_after_write') ? conflictFailure : undefined;
  // 动作后的读取失败必须保留已确认的执行事实，不能由底层读取异常改写成动作未执行。
  const postActionRead = chain.find((item) => item.code === 'ASTRAGIT_GIT_ACTION_REFRESH_FAILED' || item.code === 'ASTRAGIT_GIT_ACTION_STATE_READ_FAILED');
  // 恢复结果由外层流程核实；底层命令失败只说明原因，不能覆盖本地修改已恢复/仍在贮藏中的事实。
  const recoveryOutcome = chain.find((item) => item.code === 'ASTRAGIT_GIT_SMART_OPERATION_FAILED_RESTORED' || item.code === 'ASTRAGIT_GIT_SMART_OPERATION_FAILED_STASH_PRESERVED' || item.code === 'ASTRAGIT_GIT_SMART_RESTORE_FAILED' || item.code === 'ASTRAGIT_GIT_SMART_STATUS_UNCONFIRMED');
  // 通用命令包装只说明失败，不能盖过其他层已经明确的业务原因。
  const genericGitCodes = new Set(['ASTRAGIT_GIT_COMMAND_FAILED', 'ASTRAGIT_GIT_ACTION_FAILED', 'ASTRAGIT_COMMAND_FAILED', 'ASTRAGIT_ACTION_FAILED']);
  // Query wrappers explain the actual read domain; the shared native reader's
  // historical helper name must not turn an index/diff failure into file history.
  // A known outer write/recovery fact still takes precedence over this selection.
  const gitQueryFailure = chain.find((item, index) => /^ASTRAGIT_GIT_(?:STATE_|DIFF_|INDEX_CORRUPT$)/u.test(item.code ?? '') && chain.slice(0, index).every(parent => !parent.code || genericGitCodes.has(parent.code)));
  const deepestFirst = [...chain].reverse();
  const specificFirst = [...deepestFirst.filter((item) => !genericGitCodes.has(item.code ?? '')), ...deepestFirst.filter((item) => genericGitCodes.has(item.code ?? ''))];
  // 只改变解释优先级，不改变下方对发送结果未知的保护。
  const explanationChain = mutationOutcome ? [mutationOutcome] : conflictWriteUnconfirmed ? [conflictWriteUnconfirmed] : postActionRead ? [postActionRead] : readFailure ? [readFailure] : recoveryOutcome ? [recoveryOutcome] : gitQueryFailure ? [gitQueryFailure] : specificFirst;
  const match =
    explanationChain.flatMap((item) => {
      /** 完整业务文案去除传输前缀后精确匹配，原始消息仍留在详情中。 */
      const message = unwrapAstraGitErrorMessage(item.message);
      const stateExplanation = item === conflictWriteUnconfirmed ? conflictWriteUnconfirmedExplanation : gitRefreshOutcomeExplanation(item) ?? gitCheckoutBlockExplanation(item);
      return stateExplanation ? [[[], stateExplanation] as const] : explanations.filter(([codes]) => codes.includes(message) || (item.code && codes.includes(item.code)));
    })[0]?.[1] ?? translated;
  const details = chain
    .map((item) => [[item.code, item.message].filter(Boolean).join(': '), item.details].filter(Boolean).join('\n'))
    .filter(Boolean)
    .join('\n');
  const zh = language === 'zh-CN';
  const reportedOutcome = chain.find(item => item.operationStatus !== undefined)?.operationStatus;
  const unknownOutcome = Boolean(
    mutationOutcome ||
      reportedOutcome === 'unknown_after_write' ||
      conflictWriteUnconfirmed ||
      postActionRead?.code === 'ASTRAGIT_GIT_ACTION_STATE_READ_FAILED' ||
      (postActionRead?.code !== 'ASTRAGIT_GIT_ACTION_REFRESH_FAILED' && chain.some((item) => /OUTCOME_UNKNOWN|DELIVERY_UNCONFIRMED|REPLAY_BLOCKED|ACCEPTANCE_HYDRATION_PENDING|^ASTRAGIT_CODEX_RPC_PROTOCOL_ERROR$|^ASTRAGIT_GIT_(?:TIMEOUT|SWITCH_FAILED|CHECKOUT_FAILED_STASH_PRESERVED)$|^ASTRAGIT_TASK_REMOTE_VERIFICATION_FAILED$/u.test(item.code ?? ''))),
  );
  return {
    message: match?.[zh ? 0 : 1] ?? fallbackMessage ?? describeUncataloguedError(chain, language),
    details: translated && !root.code && !root.cause && !root.details ? '' : details,
    outcomeUnconfirmed: unknownOutcome,
    action: unknownOutcome && (!match?.[2] || match[2] === 'retry') ? 'check' : (match?.[2] ?? null),
  };
}
