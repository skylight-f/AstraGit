import { FileArchiveIcon as FileArchive } from '@phosphor-icons/react/dist/csr/FileArchive';
import { FileCodeIcon as FileCode } from '@phosphor-icons/react/dist/csr/FileCode';
import { FileCssIcon as FileCss } from '@phosphor-icons/react/dist/csr/FileCss';
import { FileHtmlIcon as FileHtml } from '@phosphor-icons/react/dist/csr/FileHtml';
import { FileIcon as FileGeneric } from '@phosphor-icons/react/dist/csr/File';
import { FileImageIcon as FileImage } from '@phosphor-icons/react/dist/csr/FileImage';
import { FileJsIcon as FileJs } from '@phosphor-icons/react/dist/csr/FileJs';
import { FileJsxIcon as FileJsx } from '@phosphor-icons/react/dist/csr/FileJsx';
import { FileMdIcon as FileMd } from '@phosphor-icons/react/dist/csr/FileMd';
import { FilePdfIcon as FilePdf } from '@phosphor-icons/react/dist/csr/FilePdf';
import { FilePyIcon as FilePy } from '@phosphor-icons/react/dist/csr/FilePy';
import { FileRsIcon as FileRs } from '@phosphor-icons/react/dist/csr/FileRs';
import { FileSqlIcon as FileSql } from '@phosphor-icons/react/dist/csr/FileSql';
import { FileTextIcon as FileText } from '@phosphor-icons/react/dist/csr/FileText';
import { FileTsIcon as FileTs } from '@phosphor-icons/react/dist/csr/FileTs';
import { FileTsxIcon as FileTsx } from '@phosphor-icons/react/dist/csr/FileTsx';
import { FileVideoIcon as FileVideo } from '@phosphor-icons/react/dist/csr/FileVideo';
import { FileVueIcon as FileVue } from '@phosphor-icons/react/dist/csr/FileVue';
import { FileZipIcon as FileZip } from '@phosphor-icons/react/dist/csr/FileZip';
import { FolderIcon as Folder } from '@phosphor-icons/react/dist/csr/Folder';
import type { Icon } from '@phosphor-icons/react/dist/lib/types';
import type { GitFileStatusSummary } from '../api/gitContracts.js';
import './gitFileStatusIcon.css';

const labels = {
  added: ['新增', 'Added'],
  modified: ['修改', 'Modified'],
  deleted: ['删除', 'Deleted'],
  renamed: ['重命名', 'Renamed'],
  untracked: ['未跟踪', 'Untracked'],
  conflict: ['冲突', 'Conflict'],
  copied: ['复制', 'Copied'],
  typechange: ['类型变化', 'Type changed'],
  other: ['变更', 'Changed'],
} as const;
type FileStatusCategory = keyof typeof labels;
const statusCodes: Record<string, FileStatusCategory> = { A: 'added', M: 'modified', D: 'deleted', R: 'renamed', C: 'copied', T: 'typechange', U: 'conflict', '?': 'untracked' };
const statusSymbols: Record<FileStatusCategory, string> = {
  added: 'A',
  modified: 'M',
  deleted: 'D',
  renamed: 'R',
  untracked: '?',
  conflict: '!',
  copied: 'C',
  typechange: 'T',
  other: '·',
};

type FileTypeKey = 'ts' | 'js' | 'vue' | 'md' | 'json' | 'config' | 'css' | 'scss' | 'html' | 'py' | 'rs' | 'sql' | 'pdf' | 'image' | 'archive' | 'text' | 'video' | 'generic';
const fileTypeIcons: Record<string, { icon: Icon; type: FileTypeKey }> = {
  ts: { icon: FileTs, type: 'ts' }, mts: { icon: FileTs, type: 'ts' }, cts: { icon: FileTs, type: 'ts' },
  tsx: { icon: FileTsx, type: 'ts' },
  vue: { icon: FileVue, type: 'vue' },
  js: { icon: FileJs, type: 'js' }, mjs: { icon: FileJs, type: 'js' }, cjs: { icon: FileJs, type: 'js' },
  jsx: { icon: FileJsx, type: 'js' },
  md: { icon: FileMd, type: 'md' }, markdown: { icon: FileMd, type: 'md' },
  json: { icon: FileCode, type: 'json' }, jsonc: { icon: FileCode, type: 'json' }, json5: { icon: FileCode, type: 'json' },
  yml: { icon: FileCode, type: 'config' }, yaml: { icon: FileCode, type: 'config' }, toml: { icon: FileCode, type: 'config' }, ini: { icon: FileCode, type: 'config' },
  css: { icon: FileCss, type: 'css' },
  scss: { icon: FileCss, type: 'scss' }, less: { icon: FileCss, type: 'scss' },
  html: { icon: FileHtml, type: 'html' }, htm: { icon: FileHtml, type: 'html' },
  py: { icon: FilePy, type: 'py' },
  rs: { icon: FileRs, type: 'rs' },
  sql: { icon: FileSql, type: 'sql' },
  pdf: { icon: FilePdf, type: 'pdf' },
  png: { icon: FileImage, type: 'image' }, jpg: { icon: FileImage, type: 'image' }, jpeg: { icon: FileImage, type: 'image' }, gif: { icon: FileImage, type: 'image' }, webp: { icon: FileImage, type: 'image' }, svg: { icon: FileImage, type: 'image' },
  zip: { icon: FileZip, type: 'archive' }, gz: { icon: FileArchive, type: 'archive' }, tar: { icon: FileArchive, type: 'archive' }, tgz: { icon: FileArchive, type: 'archive' },
  txt: { icon: FileText, type: 'text' }, log: { icon: FileText, type: 'text' },
  mp4: { icon: FileVideo, type: 'video' }, mov: { icon: FileVideo, type: 'video' }, webm: { icon: FileVideo, type: 'video' },
};

/** 暂存区和工作区各自显示该侧状态，避免 AM 文件两边都显示新增。 */
export function gitFileStatusCategory(file: GitFileStatusSummary | undefined, stage?: 'staged' | 'unstaged'): FileStatusCategory {
  if (!file) return 'other';
  if (file.category === 'conflict' || ['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU'].includes(file.indexStatus + file.workingTreeStatus)) return 'conflict';
  if (stage) return statusCodes[stage === 'staged' ? file.indexStatus : file.workingTreeStatus] ?? 'other';
  if (file.category === 'other') return statusCodes[file.indexStatus.trim() || file.workingTreeStatus.trim()] ?? 'other';
  return Object.hasOwn(labels, file.category) ? (file.category as FileStatusCategory) : 'other';
}

export function gitFileStatusLabel(category: FileStatusCategory, zh: boolean): string {
  return labels[category][zh ? 0 : 1];
}

/** 按文件类型着色的图标，固定在行首，不随 Git 状态变色。 */
export function GitFileTypeIcon(props: { path: string; submodule?: boolean }) {
  if (props.submodule || props.path.endsWith('/')) return <Folder className="git-file-type-icon" data-file-type="folder" aria-hidden="true" />;
  const name = props.path.slice(props.path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  const extension = dot >= 0 ? name.slice(dot + 1).toLowerCase() : '';
  const match = fileTypeIcons[extension] ?? (extension ? { icon: FileGeneric, type: 'generic' as const } : { icon: FileCode, type: 'config' as const });
  const IconComponent = match.icon;
  return <IconComponent className="git-file-type-icon" data-file-type={match.type} aria-hidden="true" />;
}

/** 颜色、字母/符号与完整无障碍名称同时表达状态，固定在行尾。 */
export function GitFileStatusIcon(props: { category: FileStatusCategory; zh: boolean }) {
  const label = gitFileStatusLabel(props.category, props.zh);
  return (
    <span className="git-file-status-badge" data-status={props.category} role="img" aria-label={label} title={label}>
      <span aria-hidden="true">{statusSymbols[props.category]}</span>
    </span>
  );
}
