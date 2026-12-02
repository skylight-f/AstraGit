export interface SubmoduleRegistration {
  repositoryId: string;
  path: string;
  initialized: boolean;
}

export function submoduleRelativePath(parentPath: string, modulePath: string): string {
  return parentPath === '.' ? modulePath : `${parentPath}/${modulePath}`;
}
