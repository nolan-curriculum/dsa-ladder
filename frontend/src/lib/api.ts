export type Role = "admin" | "student";
export interface AuthUser { id: string; role: Role; name: string; email: string; batchId: string | null }

export interface Batch { id: string; name: string; createdAt: number; students: number; assignments: number }
export interface StudentRow extends AuthUser { createdAt: number; submissions: number }
export interface AssignmentBase { id: string; batchId: string; title: string; instructions: string; startAt?: number | null; dueAt: number | null; problemIds: string[]; createdAt: number }
export type WindowState = "scheduled" | "open" | "closed";
export interface AssignmentSummary extends AssignmentBase {
  state: WindowState; batchName: string; studentCount: number; submissionCount: number; toReview: number; completed: number }
export interface Submission {
  id: string; assignmentId: string; problemId: string; studentId: string;
  lang: "python" | "javascript"; code: string;
  passed: number | null; total: number | null; error: string | null;
  attempts: number; submittedAt: number; firstSubmittedAt: number; late: boolean;
  grade: number | null; feedback: string; reviewedAt: number | null;
}

/** Where the backend lives. Empty means "the same website" (local development goes through the Vite proxy). Set VITE_API_URL when the backend is hosted elsewhere. */
export const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").trim().replace(/\/+$/, "");

const TOKEN = "ladder-auth";
export const getToken = () => { try { return localStorage.getItem(TOKEN); } catch { return null; } };
export const setToken = (t: string | null) => { try { t ? localStorage.setItem(TOKEN, t) : localStorage.removeItem(TOKEN); } catch { /* ignore */ } };

export class ApiError extends Error { constructor(public status: number, msg: string) { super(msg); } }

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch { throw new ApiError(0, "Can't reach the server. Is it running?"); }
  let data: unknown = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string } | null)?.error ?? `Request failed (${res.status})`);
  return data as T;
}
export const get = <T,>(p: string) => api<T>("GET", p);
export const post = <T,>(p: string, b?: unknown) => api<T>("POST", p, b ?? {});
export const put = <T,>(p: string, b: unknown) => api<T>("PUT", p, b);
export const patch = <T,>(p: string, b: unknown) => api<T>("PATCH", p, b);
export const del = <T,>(p: string) => api<T>("DELETE", p);
