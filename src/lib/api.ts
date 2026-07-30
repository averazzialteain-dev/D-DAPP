export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getClientToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = localStorage.getItem("emberfall_token");
    if (token) return token;
  } catch {}
  try {
    const match = document.cookie.match(/(?:^|;\s*)emberfall_token=([^;]+)/);
    if (match?.[1]) return decodeURIComponent(match[1]);
  } catch {}
  return null;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const token = getClientToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers["x-emberfall-token"] = token;
  }

  const res = await fetch(url, {
    credentials: "include",
    ...init,
    headers,
  });
  if (!res.ok) {
    let message = `Richiesta fallita (${res.status})`;
    try {
      const body = (await res.json()) as { error?: string };
      if (body.error) message = body.error;
    } catch {
      /* non-JSON body */
    }
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url),
  post: <T>(url: string, body?: unknown) =>
    request<T>(url, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(url: string, body: unknown) =>
    request<T>(url, { method: "PATCH", body: JSON.stringify(body) }),
  del: <T>(url: string) => request<T>(url, { method: "DELETE" }),
};

export const fetcher = <T>(url: string) => api.get<T>(url);
