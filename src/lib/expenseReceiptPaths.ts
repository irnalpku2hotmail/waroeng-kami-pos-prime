export const EXPENSE_RECEIPTS_BUCKET = 'expense-receipts';

/** Resolve a saved reference to a safe object path in this project's private bucket. */
export function getExpenseReceiptPath(reference: string | null | undefined, projectUrl: string): string | null {
  if (!reference || typeof reference !== 'string') return null;

  let path = reference.trim();
  if (!path) return null;

  if (/^https?:\/\//i.test(path)) {
    try {
      const url = new URL(path);
      const projectOrigin = new URL(projectUrl).origin;
      if (url.origin !== projectOrigin) return null;
      const match = url.pathname.match(
        /\/storage\/v1\/(?:object|render\/image)\/(?:public|authenticated|sign)\/expense-receipts\/(.+)$/,
      );
      if (!match) return null;
      path = match[1];
    } catch {
      return null;
    }
  }

  try {
    path = decodeURIComponent(path);
  } catch {
    return null;
  }

  if (
    path.startsWith('/') ||
    path.includes('\\') ||
    /[\u0000-\u001f\u007f?#]/.test(path) ||
    path.split('/').some((part) => !part || part === '.' || part === '..')
  ) {
    return null;
  }

  return path;
}