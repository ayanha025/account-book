/** 파일을 내보낸다. 휴대폰은 공유 창('파일에 저장')을, 그것이 없는 브라우저는 내려받기를 쓴다 */
export async function saveFile(name: string, content: string): Promise<'saved' | 'cancelled'> {
  const file = new File([content], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'saved';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
      throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'saved';
}
