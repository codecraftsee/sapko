/** The API's Serbian `detail` message from an HTTP error, when there is one. */
export const apiMessage = (e: unknown): string | null => {
  const detail = (e as { error?: { detail?: unknown } } | null)?.error?.detail;
  return typeof detail === 'string' ? detail : null;
};

/** HTTP status of an error from HttpClient, or 0 when there is none (e.g. offline). */
export const apiStatus = (e: unknown): number => {
  const status = (e as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? status : 0;
};
