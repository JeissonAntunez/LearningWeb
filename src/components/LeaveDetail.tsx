import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Clock3, LoaderCircle, X } from "lucide-react";
import {
  dayLabel,
  errorMessage,
  folio,
  formatDate,
  formatTimestamp,
  kinds,
  portal,
  portions,
  statuses,
} from "../lib/portal";
import type { User } from "../lib/portal";

const actions: Record<string, string> = {
  created: "Solicitud enviada",
  edited: "Solicitud modificada",
  approved: "Solicitud aprobada",
  rejected: "Solicitud rechazada",
  cancelled: "Solicitud cancelada",
};
export function StatusBadge({ status }: { status: keyof typeof statuses }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {statuses[status]}
    </span>
  );
}

export function LeaveDetail({
  id,
  user,
  onChange,
}: {
  id: number;
  user: User;
  onChange: (message: string) => Promise<void>;
}) {
  const query = useQuery({
    queryKey: ["leave", user.id, id],
    queryFn: () => portal.detail(id),
  });
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (query.isPending)
    return (
      <p
        role="status"
        className="flex items-center gap-2 py-12 text-sm text-slate-500"
      >
        <LoaderCircle size={18} className="animate-spin" />
        Cargando solicitud…
      </p>
    );
  if (query.isError)
    return (
      <div role="alert">
        <p className="text-sm text-red-700">{query.error.message}</p>
        <button
          type="button"
          className="btn-secondary mt-3"
          onClick={() => {
            void query.refetch();
          }}
        >
          Reintentar
        </button>
      </div>
    );
  const leave = query.data;
  async function review(decision: "approved" | "rejected") {
    if (decision === "rejected" && note.trim().length < 5) {
      setError("Explica el motivo del rechazo con al menos 5 caracteres.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await portal.review(id, decision, note);
      await onChange(
        decision === "approved"
          ? "Solicitud aprobada correctamente."
          : "Solicitud rechazada.",
      );
      await query.refetch();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <span className="text-sm font-semibold text-[#7c079f]">
          {folio(leave.id)}
        </span>
        <StatusBadge status={leave.status} />
      </div>
      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {[
          ["Colaborador", leave.employee_name],
          ["Área", leave.department],
          ["Tipo", kinds[leave.kind]],
          ["Jornada", portions[leave.portion]],
          ["Inicio", formatDate(leave.start_date)],
          ["Fin", formatDate(leave.end_date)],
          ["Duración", `${dayLabel(leave.days)} calendario`],
          ["Registrada", formatTimestamp(leave.created_at)],
        ].map(([label, value]) => (
          <div key={label}>
            <p className="mb-1 text-[11px] text-slate-400">{label}</p>
            <p className="break-words text-sm font-medium text-slate-700">
              {value}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-6 rounded-xl bg-slate-50 p-4">
        <p className="mb-2 text-xs font-semibold text-slate-600">Motivo</p>
        <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-600">
          {leave.reason}
        </p>
      </div>
      {leave.reviewer_name && (
        <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/50 p-4">
          <p className="text-xs font-medium text-purple-800">
            Revisada por {leave.reviewer_name}
          </p>
          {leave.review_note && (
            <p className="mt-2 whitespace-pre-wrap break-words text-sm text-slate-600">
              {leave.review_note}
            </p>
          )}
        </div>
      )}
      {user.role === "admin" &&
        leave.status === "pending" &&
        leave.user_id !== user.id && (
          <section
            className="mt-6 border-t border-slate-100 pt-5"
            aria-label="Revisar solicitud"
          >
            <h3 className="mb-3 text-sm font-semibold">
              Revisión del administrador
            </h3>
            <label htmlFor="review-note" className="field-label">
              Observación{" "}
              <span className="font-normal text-slate-400">
                · obligatoria al rechazar
              </span>
            </label>
            <textarea
              id="review-note"
              disabled={busy}
              rows={3}
              maxLength={1500}
              className="field"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            {error && (
              <p role="alert" className="mt-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                className="btn-danger"
                disabled={busy}
                onClick={() => {
                  void review("rejected");
                }}
              >
                <X size={15} />
                Rechazar
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={busy}
                onClick={() => {
                  void review("approved");
                }}
              >
                {busy ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Check size={15} />
                )}
                Aprobar solicitud
              </button>
            </div>
          </section>
        )}
      {user.role === "admin" &&
        leave.status === "pending" &&
        leave.user_id === user.id && (
          <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
            Otro administrador debe revisar tus propias solicitudes.
          </p>
        )}
      <section className="mt-6 border-t border-slate-100 pt-5">
        <h3 className="mb-4 text-sm font-semibold">
          Historial de la solicitud
        </h3>
        <ol className="space-y-4">
          {leave.events.map((event) => (
            <li key={event.id} className="flex gap-3">
              <span className="mt-0.5 rounded-full bg-purple-50 p-1.5 text-purple-700">
                <Clock3 size={13} />
              </span>
              <div>
                <p className="text-xs font-medium text-slate-700">
                  {actions[event.action] ?? event.action}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {event.actor_name} · {formatTimestamp(event.created_at)}
                </p>
                {event.note && (
                  <p className="mt-1 whitespace-pre-wrap break-words text-xs text-slate-500">
                    {event.note}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
