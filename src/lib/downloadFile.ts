import type { MouseEvent } from 'react';

export async function triggerFileDownload(url: string, filename: string): Promise<void> {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    const contentType = response.headers.get('content-type') ?? '';
    if (!response.ok || contentType.includes('text/html')) {
      throw new Error(`Unexpected download response: ${response.status} ${contentType}`);
    }

    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 10_000);
  } catch {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
}

export function handleFileDownloadClick(
  e: MouseEvent<HTMLAnchorElement>,
  url: string,
  filename: string,
  onAfter?: () => void
): void {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
    onAfter?.();
    return;
  }

  e.preventDefault();
  void triggerFileDownload(url, filename);
  onAfter?.();
}
