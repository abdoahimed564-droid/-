export async function parseJsonResponse<T>(res: Response): Promise<T> {
  const raw = await res.text();
  if (!raw.trim()) {
    if (!res.ok) {
      throw new Error(`Server returned an empty error response (HTTP ${res.status}).`);
    }
    return {} as T;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    const trimmed = raw.trimStart();
    if (trimmed.startsWith('<')) {
      if (res.status === 401 || res.status === 403) {
        throw new Error(
          `Preview session expired or request was blocked by the proxy (HTTP ${res.status}). Reload the page and try again.`
        );
      }
      throw new Error(
        `Server is temporarily unavailable or restarting (HTTP ${res.status}). Please try again in a moment.`
      );
    }
    throw new Error(`Unexpected response from server (HTTP ${res.status}).`);
  }
}
