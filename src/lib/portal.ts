export type User = {
  id: number;
  email: string;
  full_name: string;
  department: string;
  role: "admin" | "employee";
  verified: boolean;
  active: boolean;
};
export type AuthStatus = {
  setup_required: boolean;
  setup_token_required?: boolean;
  user: User | null;
  csrf_token: string | null;
};
export type Kind =
  "vacation" | "medical" | "personal" | "paid" | "unpaid" | "other";
export type Status = "pending" | "approved" | "rejected" | "cancelled";
export type Portion = "full" | "morning" | "afternoon";
export type LeaveDraft = {
  kind: Kind;
  start_date: string;
  end_date: string;
  portion: Portion;
  reason: string;
};
export type Leave = LeaveDraft & {
  id: number;
  user_id: number;
  employee_name: string;
  department: string;
  days: number;
  status: Status;
  review_note: string;
  reviewer_name: string | null;
  created_at: string;
  updated_at: string;
};
export type LeaveDetail = Leave & {
  events: {
    id: number;
    actor_name: string;
    action: string;
    note: string;
    created_at: string;
  }[];
};
export const kinds: Record<Kind, string> = {
  vacation: "Vacaciones",
  medical: "Descanso médico",
  personal: "Permiso personal",
  paid: "Licencia con goce",
  unpaid: "Licencia sin goce",
  other: "Otro permiso",
};
export const statuses: Record<Status, string> = {
  pending: "En revisión",
  approved: "Aprobada",
  rejected: "Rechazada",
  cancelled: "Cancelada",
};
export const portions: Record<Portion, string> = {
  full: "Día completo",
  morning: "Medio día · mañana",
  afternoon: "Medio día · tarde",
};
let csrfToken: string | null = null;

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError")
      throw error;
    throw new Error(
      "No se pudo conectar con el servidor. Inténtalo de nuevo.",
      { cause: error },
    );
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const detail = body?.detail;
    const message =
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail
              .map((item: { msg: string }) =>
                item.msg.replace(/^Value error, /, ""),
              )
              .join(" ")
          : "No se pudo completar la operación.";
    if (response.status === 401 && !path.startsWith("/auth/login"))
      window.dispatchEvent(new Event("session-expired"));
    throw new ApiError(message, response.status);
  }
  return response.status === 204
    ? (undefined as T)
    : (response.json() as Promise<T>);
}
const json = (method: string, data?: unknown): RequestInit => ({
  method,
  ...(data === undefined ? {} : { body: JSON.stringify(data) }),
});
async function session(path: string, options?: RequestInit) {
  const result = await request<AuthStatus>(path, options);
  csrfToken = result.csrf_token;
  return result;
}

export const portal = {
  status: () => session("/auth/status"),
  login: (data: unknown) => session("/auth/login", json("POST", data)),
  setup: (data: unknown) => session("/auth/setup", json("POST", data)),
  register: (data: unknown) =>
    request<{ message: string }>("/auth/register", json("POST", data)),
  logout: async () => {
    await request<void>("/auth/logout", json("POST"));
    csrfToken = null;
  },
  changePassword: (data: unknown) =>
    session("/auth/password", json("POST", data)),
  leaves: (signal?: AbortSignal) => request<Leave[]>("/leaves", { signal }),
  detail: (id: number) => request<LeaveDetail>(`/leaves/${id}`),
  create: (draft: LeaveDraft) => request<Leave>("/leaves", json("POST", draft)),
  edit: (id: number, draft: LeaveDraft) =>
    request<Leave>(`/leaves/${id}`, json("PUT", draft)),
  cancel: (id: number) => request<Leave>(`/leaves/${id}/cancel`, json("POST")),
  review: (id: number, decision: "approved" | "rejected", note: string) =>
    request<Leave>(`/leaves/${id}/review`, json("POST", { decision, note })),
  users: () => request<User[]>("/auth/users"),
  updateUser: (
    id: number,
    data: Partial<Pick<User, "role" | "verified" | "active">>,
  ) => request<User>(`/auth/users/${id}`, json("PATCH", data)),
};

export const folio = (id: number) => `SOL-${String(id).padStart(5, "0")}`;
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
export const formatTimestamp = (date: string) =>
  new Intl.DateTimeFormat("es", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
export const dayLabel = (days: number) =>
  `${new Intl.NumberFormat("es").format(days)} ${days === 1 ? "día" : "días"}`;
export const errorMessage = (error: unknown) =>
  error instanceof Error
    ? error.message
    : "Ocurrió un error. Inténtalo de nuevo.";

export function exportCsv(leaves: Leave[]) {
  const safe = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r\n]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows: unknown[][] = [
    [
      "Solicitud",
      "Colaborador",
      "Área",
      "Tipo",
      "Inicio",
      "Fin",
      "Jornada",
      "Días calendario",
      "Estado",
    ],
  ];
  leaves.forEach((leave) =>
    rows.push([
      folio(leave.id),
      leave.employee_name,
      leave.department,
      kinds[leave.kind],
      leave.start_date,
      leave.end_date,
      portions[leave.portion],
      leave.days,
      statuses[leave.status],
    ]),
  );
  const blob = new Blob(
    ["\uFEFF" + rows.map((row) => row.map(safe).join(";")).join("\r\n")],
    { type: "text/csv;charset=utf-8;" },
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "reporte-permisos.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
