/** 仓库颜色由稳定身份决定，源码与 Git 面板共用，避免列表重排时变色。 */
export function repositoryColor(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return ['#5b9ff0', '#c185d8', '#42b7a0', '#d9a04d', '#9183e5'][hash % 5];
}
