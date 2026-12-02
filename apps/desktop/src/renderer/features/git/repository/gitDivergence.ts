export function formatGitDivergence({ ahead, behind }: { ahead: number; behind: number }, zh: boolean) {
  if (!ahead && !behind) return null;
  return {
    text: [ahead ? `${ahead}↑` : '', behind ? `${behind}↓` : ''].filter(Boolean).join(' '),
    label: [
      ahead ? `${zh ? '超前' : 'Ahead'} ${ahead}` : '',
      behind ? `${zh ? '落后' : 'Behind'} ${behind}` : '',
    ].filter(Boolean).join(zh ? '，' : ', '),
  };
}
