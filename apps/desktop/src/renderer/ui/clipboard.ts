// 嵌入工作台的宿主可能拒绝异步剪贴板权限。在用户点击期间同步处理 copy，保留焦点和选区。
function copyDuringGesture(text: string): boolean {
  let handled = false;
  function onCopy(event: ClipboardEvent) {
    if (!event.clipboardData) return;
    event.clipboardData.setData('text/plain', text);
    event.preventDefault();
    event.stopImmediatePropagation();
    handled = true;
  }

  document.addEventListener('copy', onCopy, { capture: true });
  try {
    return document.execCommand('copy') && handled;
  } catch {
    return false;
  } finally {
    document.removeEventListener('copy', onCopy, { capture: true });
  }
}

export async function copyText(text: string): Promise<void> {
  const embedded = window.parent !== window;
  if (embedded && copyDuringGesture(text)) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    if (embedded || !copyDuringGesture(text)) throw error;
  }
}
