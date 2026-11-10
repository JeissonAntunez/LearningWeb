import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDownToLine,
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Eye,
  FileBarChart,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Sun,
  Users,
  X,
  XCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AuthScreen } from "./components/AuthScreen";
import { LeaveDetail, StatusBadge } from "./components/LeaveDetail";
import { LeaveForm } from "./components/LeaveForm";
import { Modal } from "./components/Modal";
import { Reports } from "./components/Reports";
import { SettingsPanel } from "./components/SettingsPanel";
import { UsersPanel } from "./components/UsersPanel";
import {
  dayLabel,
  errorMessage,
  exportCsv,
  folio,
  formatDate,
  formatTimestamp,
  kinds,
  portal,
  statuses,
} from "./lib/portal";
import type {
  AuthStatus,
  Kind,
  Leave,
  LeaveDraft,
  Status,
  User,
} from "./lib/portal";

type View = "home" | "requests" | "reports" | "users" | "settings";
type Dialog =
  | { type: "new" }
  | { type: "edit" | "cancel"; leave: Leave }
  | { type: "detail"; id: number }
  | null;
const navigation: { id: View; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "Inicio", icon: LayoutDashboard },
  { id: "requests", label: "Solicitudes", icon: ClipboardList },
  { id: "reports", label: "Reportes", icon: FileBarChart },
  { id: "users", label: "Usuarios", icon: Users },
  { id: "settings", label: "Configuración", icon: Settings },
];

export default function App() {
  const client = useQueryClient();
  const auth = useQuery({
    queryKey: ["auth"],
    queryFn: portal.status,
    retry: false,
    refetchOnWindowFocus: false,
  });
  function setSession(value: AuthStatus) {
    client.setQueryData(["auth"], value);
  }
  useEffect(() => {
    const expired = () => {
      client.removeQueries({
        predicate: (query) => query.queryKey[0] !== "auth",
      });
      client.setQueryData(["auth"], {
        setup_required: false,
        user: null,
        csrf_token: null,
      });
    };
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, [client]);
  if (auth.isPending)
    return (
      <div
        className="flex min-h-screen items-center justify-center gap-3 text-purple-800"
        role="status"
      >
        <LoaderCircle size={22} className="animate-spin" />
        Cargando tu espacio…
      </div>
    );
  if (auth.isError)
    return (
      <main className="mx-auto mt-24 max-w-md rounded-2xl border border-purple-100 bg-white p-8">
        <h1 className="text-xl font-semibold">No pudimos conectar</h1>
        <p className="my-4 text-sm text-slate-500" role="alert">
          {auth.error.message}
        </p>
        <button
          className="btn-primary"
          onClick={() => {
            void auth.refetch();
          }}
        >
          Reintentar
        </button>
      </main>
    );
  if (!auth.data.user)
    return (
      <AuthScreen
        setupRequired={auth.data.setup_required}
        setupTokenRequired={auth.data.setup_token_required}
        onAuthenticated={setSession}
      />
    );
  return (
    <Workspace
      user={auth.data.user}
      onSession={setSession}
      onLogout={() => {
        client.clear();
        setSession({ setup_required: false, user: null, csrf_token: null });
      }}
    />
  );
}

function Workspace({
  user,
  onSession,
  onLogout,
}: {
  user: User;
  onSession: (data: AuthStatus) => void;
  onLogout: () => void;
}) {
  const client = useQueryClient();
  const [view, setView] = useState<View>("requests");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [filter, setFilter] = useState<Status | "all">("all");
  const [kind, setKind] = useState<Kind | "all">("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const admin = user.role === "admin";
  const leaves = useQuery({
    queryKey: ["leaves", user.id],
    queryFn: ({ signal }) => portal.leaves(signal),
  });
  const data = leaves.data ?? [];
  async function refresh(message: string) {
    await client.invalidateQueries({ queryKey: ["leaves", user.id] });
    await client.invalidateQueries({ queryKey: ["leave", user.id] });
    setNotice(message);
  }
  const save = useMutation({
    mutationFn: ({ id, draft }: { id?: number; draft: LeaveDraft }) =>
      id ? portal.edit(id, draft) : portal.create(draft),
  });
  const cancel = useMutation({ mutationFn: portal.cancel });
  const logout = useMutation({
    mutationFn: portal.logout,
    onSuccess: onLogout,
  });
  const summary = {
    pending: data.filter((leave) => leave.status === "pending").length,
    approved: data.filter((leave) => leave.status === "approved").length,
    rejected: data.filter((leave) => leave.status === "rejected").length,
    cancelled: data.filter((leave) => leave.status === "cancelled").length,
  };
  const selected = data.filter(
    (leave) =>
      (filter === "all" || leave.status === filter) &&
      (kind === "all" || leave.kind === kind) &&
      `${folio(leave.id)} ${leave.employee_name} ${leave.department} ${kinds[leave.kind]}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(selected.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible =
    view === "home"
      ? data.slice(0, 5)
      : selected.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const title = {
    home: "Tu día, en equilibrio",
    requests: admin ? "Gestión de solicitudes" : "Mis solicitudes",
    reports: "Reportes y seguimiento",
    users: "Gestión de usuarios",
    settings: "Configuración",
  }[view];
  const dateLabel = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(new Date());
  const recent = data
    .slice()
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 4);
  function navigate(next: View) {
    setView(next);
    setMobileMenu(false);
    setNotifications(false);
  }
  async function submit(draft: LeaveDraft) {
    const result = await save.mutateAsync({
      id: dialog?.type === "edit" ? dialog.leave.id : undefined,
      draft,
    });
    const message =
      dialog?.type === "edit"
        ? `${folio(result.id)} actualizada correctamente.`
        : `${folio(result.id)} enviada correctamente. Está pendiente de revisión.`;
    setDialog(null);
    setView("requests");
    setFilter("all");
    setKind("all");
    setSearch("");
    setPage(1);
    await refresh(message);
  }
  async function cancelRequest() {
    if (dialog?.type !== "cancel") return;
    try {
      await cancel.mutateAsync(dialog.leave.id);
      setDialog(null);
      await refresh("Solicitud cancelada. El historial se conserva.");
    } catch (error) {
      setActionError(errorMessage(error));
    }
  }

  return (
    <div className="min-h-screen lg:pl-64">
      {mobileMenu && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
          onClick={() => setMobileMenu(false)}
        />
      )}
      <aside
        aria-label="Navegación principal"
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200/70 bg-white px-5 py-7 transition-transform lg:translate-x-0 ${mobileMenu ? "translate-x-0" : "-translate-x-full"}`}
      >
        <button
          type="button"
          className="flex items-center gap-2.5 px-3 text-2xl font-bold tracking-tight text-purple-950"
          onClick={() => navigate("home")}
        >
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#7c079f] text-white">
            <CalendarDays size={23} />
          </span>
          nexo<span className="-ml-2 text-[#ac46cd]">.</span>
        </button>
        <p className="mb-8 mt-2 pl-[65px] text-[9px] font-semibold tracking-[0.2em] text-slate-400">
          PORTAL DE PERSONAS
        </p>
        <div className="mb-7 rounded-xl border border-purple-100 bg-[#faf7fc] p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-semibold text-purple-800">
              {user.full_name
                .split(" ")
                .filter(Boolean)
                .slice(0, 2)
                .map((name) => name[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">
                {user.full_name}
              </p>
              <p className="mt-1 truncate text-[10px] text-slate-400">
                {user.department}
              </p>
            </div>
          </div>
          <p className="mt-3 flex items-center gap-1.5 border-t border-purple-100 pt-3 text-[10px] font-medium text-emerald-700">
            <ShieldCheck size={12} />
            Usuario verificado
          </p>
        </div>
        <p className="mb-3 px-3 text-[9px] font-semibold tracking-[0.18em] text-slate-400">
          MI ESPACIO
        </p>
        <nav className="space-y-1">
          {navigation
            .filter((item) => admin || item.id !== "users")
            .map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => navigate(id)}
                aria-current={view === id ? "page" : undefined}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-xs font-medium ${view === id ? "bg-[#7c079f] text-white shadow-sm shadow-purple-200" : "text-slate-500 hover:bg-purple-50 hover:text-purple-800"}`}
              >
                <Icon size={17} />
                {label}
                {id === "requests" && summary.pending > 0 && (
                  <span
                    className={`ml-auto rounded-md px-1.5 py-0.5 text-[10px] ${view === id ? "bg-white/20" : "bg-purple-50 text-purple-800"}`}
                  >
                    {summary.pending}
                  </span>
                )}
              </button>
            ))}
        </nav>
        <div className="mt-auto pt-8">
          <div className="rounded-xl bg-[#faf7fc] p-4">
            <Sun size={19} className="mb-2 text-purple-700" />
            <p className="text-xs font-semibold text-purple-950">
              El descanso también importa.
            </p>
            <p className="mt-2 text-[11px] leading-5 text-slate-500">
              Planifica tu tiempo y mantén a tu equipo al tanto.
            </p>
          </div>
          <p className="mt-5 px-3 text-[10px] text-slate-400">
            Nexo · Personas y bienestar
          </p>
        </div>
      </aside>

      <header className="relative z-20 flex min-h-20 items-center justify-between gap-3 border-b border-slate-200/70 bg-white px-5 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="icon-button lg:hidden"
            onClick={() => setMobileMenu(true)}
            aria-label="Abrir menú"
          >
            <Menu size={20} />
          </button>
          <div>
            <p className="truncate text-sm font-semibold text-[#650082]">
              Hola, {user.full_name.split(" ")[0]}
              <span className="ml-1.5">👋</span>
            </p>
            <p className="mt-1 hidden text-[11px] capitalize text-slate-400 sm:block">
              {dateLabel}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-5">
          <span className="hidden items-center gap-1.5 rounded-full bg-purple-50 px-3 py-1.5 text-[10px] font-medium text-purple-800 md:inline-flex">
            <ShieldCheck size={13} />
            {admin ? "Administrador" : "Colaborador"}
          </span>
          <button
            className={`icon-button relative ${notifications ? "bg-purple-50 text-purple-700" : ""}`}
            aria-label="Ver actividad reciente"
            aria-expanded={notifications}
            onClick={() => setNotifications(!notifications)}
          >
            <Bell size={19} />
            {summary.pending > 0 && (
              <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-purple-600 ring-2 ring-white" />
            )}
          </button>
          <button
            className="icon-button hidden sm:block"
            aria-label="Abrir configuración"
            onClick={() => navigate("settings")}
          >
            <Settings size={19} />
          </button>
          <div className="h-6 w-px bg-slate-100" />
          <button
            type="button"
            disabled={logout.isPending}
            className="flex items-center gap-2 text-xs font-medium text-slate-500 hover:text-purple-800"
            onClick={() => logout.mutate()}
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
        {notifications && (
          <section
            aria-label="Actividad reciente"
            className="absolute right-4 top-[72px] z-30 w-[calc(100%-2rem)] max-w-sm rounded-xl border border-purple-100 bg-white p-5 shadow-xl shadow-purple-950/10"
          >
            <div className="mb-4 flex justify-between">
              <h2 className="text-sm font-semibold">Actividad reciente</h2>
              <button
                className="icon-button -m-2"
                aria-label="Cerrar actividad"
                onClick={() => setNotifications(false)}
              >
                <X size={15} />
              </button>
            </div>
            {recent.length ? (
              recent.map((leave) => (
                <button
                  key={leave.id}
                  className="flex w-full items-center justify-between gap-3 border-t border-slate-100 py-3 text-left"
                  onClick={() => {
                    setDialog({ type: "detail", id: leave.id });
                    setNotifications(false);
                  }}
                >
                  <span>
                    <span className="text-xs font-medium">
                      {folio(leave.id)} · {kinds[leave.kind]}
                    </span>
                    <span className="mt-1 block text-[10px] text-slate-400">
                      {formatTimestamp(leave.updated_at)}
                    </span>
                  </span>
                  <StatusBadge status={leave.status} />
                </button>
              ))
            ) : (
              <p className="text-xs text-slate-400">
                La actividad de tus solicitudes aparecerá aquí.
              </p>
            )}
          </section>
        )}
      </header>

      <main className="mx-auto max-w-[1500px] px-5 py-7 sm:px-8 sm:py-9">
        <div className="mb-6 flex items-center gap-2 text-[10px] text-slate-400">
          <span>Mi espacio</span>
          <ChevronRight size={11} />
          <span className="text-purple-800">
            {navigation.find((item) => item.id === view)?.label}
          </span>
        </div>
        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[0.18em] text-purple-600">
              PERSONAS PRIMERO
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-xs text-slate-500 sm:text-sm">
              {view === "users"
                ? "Un acceso claro y seguro para cada persona."
                : view === "settings"
                  ? "Tu información y la seguridad de tu cuenta."
                  : view === "reports"
                    ? "Toda la información para planificar mejor."
                    : admin
                      ? "Acompaña a tu equipo y gestiona su tiempo con claridad."
                      : "Gestiona tu tiempo, consulta tus permisos y sigue cada solicitud."}
            </p>
          </div>
          {(view === "requests" || view === "home") && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => setDialog({ type: "new" })}
            >
              <Plus size={16} />
              Nueva solicitud
            </button>
          )}
        </div>
        {logout.error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {logout.error.message}
          </p>
        )}

        {(view === "requests" || view === "home") && (
          <>
            <section
              className="mb-7 grid grid-cols-2 gap-3 xl:grid-cols-4"
              aria-label="Resumen de solicitudes"
            >
              {[
                {
                  label: "Total de solicitudes",
                  value: data.length,
                  icon: ClipboardList,
                  color: "bg-purple-50 text-purple-700",
                  text: admin
                    ? "Historial del equipo"
                    : "Tu historial completo",
                },
                {
                  label: "En revisión",
                  value: summary.pending,
                  icon: Clock3,
                  color: "bg-amber-50 text-amber-600",
                  text: "Pendientes de respuesta",
                },
                {
                  label: "Aprobadas",
                  value: summary.approved,
                  icon: CheckCircle2,
                  color: "bg-emerald-50 text-emerald-600",
                  text: "Todo listo para planificar",
                },
                {
                  label: "Vacaciones aprobadas",
                  value: data
                    .filter(
                      (leave) =>
                        leave.kind === "vacation" &&
                        leave.status === "approved",
                    )
                    .reduce((sum, leave) => sum + leave.days, 0),
                  icon: Sun,
                  color: "bg-fuchsia-50 text-fuchsia-700",
                  text: "Días calendario · historial",
                },
              ].map(({ label, value, icon: Icon, color, text }) => (
                <div
                  key={label}
                  className="rounded-xl border border-slate-200/70 bg-white p-4 sm:p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 sm:text-xs">
                      {label}
                    </span>
                    <span className={`rounded-lg p-2 ${color}`}>
                      <Icon size={16} strokeWidth={1.7} />
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-800">
                    {leaves.isPending ? "—" : value}
                  </p>
                  <p className="mt-2 text-[10px] text-slate-400">{text}</p>
                </div>
              ))}
            </section>
            {view === "home" && (
              <section className="mb-7 flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-2xl bg-[#710793] px-6 py-7 text-white">
                <div>
                  <p className="mb-2 flex items-center gap-2 text-xs text-purple-200">
                    <CalendarDays size={16} />
                    Haz espacio para ti
                  </p>
                  <h2 className="text-xl font-semibold tracking-tight">
                    Tu próximo descanso empieza con un plan.
                  </h2>
                  <p className="mt-2 max-w-lg text-xs leading-6 text-purple-100/70">
                    Solicita tus vacaciones o permisos y consulta la respuesta
                    de tu equipo, desde un solo lugar.
                  </p>
                </div>
                <button
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-purple-900"
                  onClick={() => setDialog({ type: "new" })}
                >
                  Crear solicitud
                  <ArrowRight size={14} />
                </button>
              </section>
            )}
          </>
        )}
        {leaves.isError && view !== "settings" && view !== "users" && (
          <div
            className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-100 bg-red-50 p-4"
            role="alert"
          >
            <p className="text-sm text-red-800">{leaves.error.message}</p>
            <button
              className="btn-secondary"
              onClick={() => {
                void leaves.refetch();
              }}
            >
              Reintentar
            </button>
          </div>
        )}

        {(view === "requests" || view === "home") && (
          <section className="panel" aria-labelledby="requests-heading">
            <div className="panel-heading">
              <div className="flex items-center gap-2">
                <h2 id="requests-heading" className="text-sm font-semibold">
                  {view === "home"
                    ? "Últimas solicitudes"
                    : "Solicitudes y licencias"}
                </h2>
                <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[10px] font-medium text-purple-800">
                  {data.length}
                </span>
              </div>
              <button
                className="btn-secondary py-2 text-xs"
                disabled={!data.length}
                onClick={() => exportCsv(view === "home" ? data : selected)}
              >
                <ArrowDownToLine size={14} />
                <span className="hidden sm:inline">Exportar</span>
              </button>
            </div>
            {view === "requests" && (
              <>
                <div
                  className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3 sm:px-5"
                  aria-label="Filtrar solicitudes por estado"
                >
                  {(
                    [
                      "all",
                      "pending",
                      "approved",
                      "rejected",
                      "cancelled",
                    ] as const
                  ).map((status) => (
                    <button
                      type="button"
                      key={status}
                      aria-pressed={filter === status}
                      onClick={() => {
                        setFilter(status);
                        setPage(1);
                      }}
                      className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-4 text-xs font-medium ${filter === status ? "border-[#7c079f] text-[#7c079f]" : "border-transparent text-slate-400 hover:text-purple-700"}`}
                    >
                      {status === "all" ? "Todas" : statuses[status]}
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] ${filter === status ? "bg-purple-50" : "bg-slate-50"}`}
                      >
                        {status === "all" ? data.length : summary[status]}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:px-5">
                  <label className="relative min-w-0 flex-1 sm:max-w-xs">
                    <span className="sr-only">Buscar solicitudes</span>
                    <Search
                      size={15}
                      className="pointer-events-none absolute left-3 top-3 text-slate-400"
                    />
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => {
                        setSearch(event.target.value);
                        setPage(1);
                      }}
                      placeholder={
                        admin
                          ? "Buscar por número o colaborador…"
                          : "Buscar por número o tipo…"
                      }
                      className="field pl-9 text-xs"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="hidden sm:inline">Tipo</span>
                    <span className="sr-only sm:hidden">Tipo de solicitud</span>
                    <select
                      value={kind}
                      onChange={(event) => {
                        setKind(event.target.value as Kind | "all");
                        setPage(1);
                      }}
                      className="max-w-[180px] rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs"
                    >
                      <option value="all">Todos los tipos</option>
                      {Object.entries(kinds).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </>
            )}
            {leaves.isPending ? (
              <p
                className="flex justify-center gap-3 py-20 text-sm text-slate-500"
                role="status"
              >
                <LoaderCircle size={20} className="animate-spin" />
                Cargando solicitudes…
              </p>
            ) : visible.length ? (
              <div className="overflow-x-auto">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Solicitud</th>
                      {admin && <th>Colaborador</th>}
                      <th>Tipo / motivo</th>
                      <th>Fechas del permiso</th>
                      <th>Duración</th>
                      <th>Estado</th>
                      <th className="text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((leave) => (
                      <tr key={leave.id}>
                        <td>
                          <button
                            className="font-semibold text-[#7c079f] hover:underline"
                            onClick={() =>
                              setDialog({ type: "detail", id: leave.id })
                            }
                          >
                            {folio(leave.id)}
                          </button>
                          <p className="mt-1 text-[10px] text-slate-400">
                            {formatTimestamp(leave.created_at)}
                          </p>
                        </td>
                        {admin && (
                          <td>
                            <p className="max-w-40 truncate font-medium text-slate-700">
                              {leave.employee_name}
                            </p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {leave.department}
                            </p>
                          </td>
                        )}
                        <td>
                          <p className="flex items-center gap-2 font-medium text-slate-700">
                            {leave.kind === "medical" ? (
                              <Stethoscope
                                size={14}
                                className="text-purple-500"
                              />
                            ) : (
                              <CalendarDays
                                size={14}
                                className="text-purple-500"
                              />
                            )}
                            {kinds[leave.kind]}
                          </p>
                          <p
                            className="mt-1 max-w-44 truncate text-[11px] text-slate-400"
                            title={leave.reason}
                          >
                            {leave.reason}
                          </p>
                        </td>
                        <td>
                          <p>{formatDate(leave.start_date)}</p>
                          <p className="mt-1 text-[10px] text-slate-400">
                            hasta {formatDate(leave.end_date)}
                          </p>
                        </td>
                        <td>
                          <span className="rounded-md bg-slate-50 px-2 py-1 text-xs font-medium">
                            {dayLabel(leave.days)}
                          </span>
                          {leave.portion !== "full" && (
                            <p className="mt-1 text-[10px] text-slate-400">
                              {leave.portion === "morning" ? "Mañana" : "Tarde"}
                            </p>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={leave.status} />
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              className="icon-button"
                              title={
                                admin &&
                                leave.user_id !== user.id &&
                                leave.status === "pending"
                                  ? "Revisar solicitud"
                                  : "Ver detalle"
                              }
                              aria-label={`Ver solicitud ${folio(leave.id)}`}
                              onClick={() =>
                                setDialog({ type: "detail", id: leave.id })
                              }
                            >
                              <Eye size={16} />
                            </button>
                            {leave.status === "pending" &&
                              leave.user_id === user.id && (
                                <>
                                  <button
                                    className="icon-button"
                                    title="Modificar solicitud"
                                    aria-label={`Modificar ${folio(leave.id)}`}
                                    onClick={() =>
                                      setDialog({ type: "edit", leave })
                                    }
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    className="icon-button hover:bg-red-50 hover:text-red-600"
                                    title="Cancelar solicitud"
                                    aria-label={`Cancelar ${folio(leave.id)}`}
                                    onClick={() => {
                                      setActionError("");
                                      setDialog({ type: "cancel", leave });
                                    }}
                                  >
                                    <XCircle size={16} />
                                  </button>
                                </>
                              )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              !leaves.isError && (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <span className="mb-4 rounded-2xl border border-purple-100 bg-purple-50 p-4 text-purple-700">
                    <FileText size={27} strokeWidth={1.5} />
                  </span>
                  <h3 className="text-base font-semibold text-slate-800">
                    {data.length
                      ? "No hay solicitudes con estos filtros"
                      : "Tu próximo paso empieza aquí"}
                  </h3>
                  <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">
                    {data.length
                      ? "Cambia el estado, el tipo o la búsqueda para ver otros resultados."
                      : "Crea tu primera solicitud de vacaciones, permiso o descanso médico. Podrás seguir su estado en este espacio."}
                  </p>
                  <button
                    className="mt-5 flex items-center gap-2 text-xs font-semibold text-[#7c079f]"
                    onClick={() => {
                      if (data.length) {
                        setFilter("all");
                        setKind("all");
                        setSearch("");
                        setPage(1);
                      } else setDialog({ type: "new" });
                    }}
                  >
                    {data.length
                      ? "Restablecer filtros"
                      : "Crear mi primera solicitud"}
                    <ArrowRight size={14} />
                  </button>
                </div>
              )
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-[10px] text-slate-400">
              {view === "home" ? (
                <>
                  <span>Las 5 solicitudes más recientes</span>
                  <button
                    className="flex items-center gap-1 text-xs font-medium text-purple-700"
                    onClick={() => setView("requests")}
                  >
                    Ver todas
                    <ArrowRight size={13} />
                  </button>
                </>
              ) : (
                <>
                  <label className="flex items-center gap-2">
                    Mostrar
                    <select
                      aria-label="Solicitudes por página"
                      className="rounded border border-slate-200 bg-white px-2 py-1 text-slate-600"
                      value={pageSize}
                      onChange={(event) => {
                        setPageSize(Number(event.target.value));
                        setPage(1);
                      }}
                    >
                      <option>10</option>
                      <option>25</option>
                      <option>50</option>
                    </select>
                    <span>
                      {selected.length
                        ? `${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, selected.length)} de ${selected.length}`
                        : "0 solicitudes"}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      className="icon-button"
                      disabled={currentPage === 1}
                      aria-label="Página anterior"
                      onClick={() => setPage(currentPage - 1)}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <span className="rounded bg-purple-50 px-2.5 py-1 font-medium text-purple-800">
                      {currentPage}
                    </span>
                    <button
                      className="icon-button"
                      disabled={currentPage === pages}
                      aria-label="Página siguiente"
                      onClick={() => setPage(currentPage + 1)}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
        )}
        {view === "reports" && <Reports leaves={data} />}
        {view === "users" && admin && <UsersPanel currentUser={user} />}
        {view === "settings" && (
          <SettingsPanel user={user} onSession={onSession} />
        )}
        <footer className="mt-8 flex flex-wrap justify-between gap-2 border-t border-slate-200/60 pt-5 text-[10px] text-slate-400">
          <span>Nexo · Un espacio para las personas</span>
          <span className="flex items-center gap-1.5">
            <ShieldCheck size={12} />
            Acceso verificado · {admin ? "Administrador" : "Colaborador"}
          </span>
        </footer>
      </main>

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex max-w-[calc(100%-2.5rem)] items-center gap-3 rounded-xl border border-emerald-100 bg-white px-5 py-4 text-sm text-slate-700 shadow-xl shadow-slate-900/10"
        >
          <span className="rounded-full bg-emerald-50 p-1.5 text-emerald-600">
            <Check size={16} />
          </span>
          {notice}
          <button
            className="icon-button"
            aria-label="Cerrar confirmación"
            onClick={() => setNotice("")}
          >
            <X size={14} />
          </button>
        </div>
      )}
      {dialog && (
        <Modal
          title={
            dialog.type === "new"
              ? "Nueva solicitud"
              : dialog.type === "edit"
                ? "Modificar solicitud"
                : dialog.type === "cancel"
                  ? "Cancelar solicitud"
                  : "Detalle de la solicitud"
          }
          subtitle={
            dialog.type === "new" || dialog.type === "edit"
              ? "Completa los datos y envía tu solicitud para revisión."
              : undefined
          }
          busy={save.isPending || cancel.isPending}
          onClose={() => setDialog(null)}
        >
          {dialog.type === "new" || dialog.type === "edit" ? (
            <LeaveForm
              initial={dialog.type === "edit" ? dialog.leave : undefined}
              onSave={submit}
              onClose={() => setDialog(null)}
            />
          ) : dialog.type === "detail" ? (
            <LeaveDetail id={dialog.id} user={user} onChange={refresh} />
          ) : (
            <>
              <p className="text-sm leading-6 text-slate-600">
                ¿Cancelar <strong>{folio(dialog.leave.id)}</strong>? La
                solicitud dejará de estar en revisión. El registro y su
                historial se conservarán.
              </p>
              {actionError && (
                <p role="alert" className="mt-4 text-sm text-red-700">
                  {actionError}
                </p>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  className="btn-secondary"
                  disabled={cancel.isPending}
                  onClick={() => setDialog(null)}
                >
                  Volver
                </button>
                <button
                  className="btn-danger"
                  disabled={cancel.isPending}
                  onClick={() => {
                    void cancelRequest();
                  }}
                >
                  {cancel.isPending && (
                    <LoaderCircle size={15} className="animate-spin" />
                  )}
                  Confirmar cancelación
                </button>
              </div>
            </>
          )}
        </Modal>
      )}
    </div>
  );
}
