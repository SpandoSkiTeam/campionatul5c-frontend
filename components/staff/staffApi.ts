import { baseUrl } from "@/app/utils/constants";

export type StaffRole = "Admin" | "SuperAdmin";

export type StaffAccount = {
  id: string;
  username: string;
  role: StaffRole;
  isActive: boolean;
};

export class StaffApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export async function staffRequest<T>(path: string, data?: object, method = data ? "POST" : "GET"): Promise<T> {
  const headers = new Headers();
  if (method !== "GET") {
    const { token } = await staffRequest<{ token: string }>("csrf");
    headers.set("X-CSRF-Token", token);
  }
  if (data) headers.set("Content-Type", "application/json");

  const response = await fetch(`${baseUrl}/staff/${path}`, {
    method,
    headers,
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  }).catch(() => { throw new Error("Conexiunea cu serverul nu a reușit. Încearcă din nou."); });

  if (!response.ok) {
    const problem = await response.json().catch(() => undefined);
    const errors = Array.isArray(problem?.errors) ? problem.errors.join(" ") : "";
    throw new StaffApiError(response.status, errors || (response.status === 401 ? "Sesiunea a expirat. Reîncarcă pagina și autentifică-te din nou."
      : response.status === 403 ? "Contul tău nu are acces la această operațiune."
      : "Operațiunea nu a putut fi finalizată."));
  }

  return response.status === 204 ? undefined as T : response.json();
}

export async function getSession(): Promise<StaffAccount | null> {
  try {
    return await staffRequest<StaffAccount>("me");
  } catch (error) {
    if (error instanceof StaffApiError && error.status === 401) return null;
    throw error;
  }
}

export async function login(username: string, password: string): Promise<StaffAccount | null> {
  try {
    await staffRequest("login", { username, password });
    return await getSession();
  } catch (error) {
    if (error instanceof StaffApiError && error.status === 401) return null;
    throw error;
  }
}

export const logout = () => staffRequest<void>("logout", {});

export const changePassword = (currentPassword: string, newPassword: string) =>
  staffRequest<void>("password", { currentPassword, newPassword });

export const listAccounts = () => staffRequest<StaffAccount[]>("accounts");

export const createAccount = (username: string, password: string, role: StaffRole) =>
  staffRequest<StaffAccount>("accounts", { username, password, role });

export const deactivateAccount = (id: string) =>
  staffRequest<void>(`accounts/${encodeURIComponent(id)}/deactivate`, {});
