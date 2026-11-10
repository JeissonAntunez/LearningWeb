import { useState } from "react";
import type { FormEvent } from "react";
import { CalendarDays, Info, LoaderCircle, Send } from "lucide-react";
import { dayLabel, errorMessage, kinds, portions } from "../lib/portal";
import type { Kind, LeaveDraft, Portion } from "../lib/portal";

function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function LeaveForm({
  initial,
  onSave,
  onClose,
}: {
  initial?: LeaveDraft;
  onSave: (draft: LeaveDraft) => Promise<void>;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<Kind>(initial?.kind ?? "vacation");
  const [start, setStart] = useState(initial?.start_date ?? today());
  const [end, setEnd] = useState(initial?.end_date ?? today());
  const [portion, setPortion] = useState<Portion>(initial?.portion ?? "full");
  const [reason, setReason] = useState(initial?.reason ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const days =
    portion !== "full"
      ? 0.5
      : Math.max(0, (Date.parse(end) - Date.parse(start)) / 86400000 + 1);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (reason.trim().length < 5) {
      setError("Describe el motivo con al menos 5 caracteres.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSave({
        kind,
        start_date: start,
        end_date: end,
        portion,
        reason: reason.trim(),
      });
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      aria-label={initial ? "Modificar solicitud" : "Nueva solicitud"}
    >
      <fieldset disabled={busy} className="space-y-5">
        <div>
          <label htmlFor="leave-kind" className="field-label">
            Tipo de solicitud
          </label>
          <select
            id="leave-kind"
            className="field"
            value={kind}
            onChange={(event) => setKind(event.target.value as Kind)}
          >
            {Object.entries(kinds).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="leave-portion" className="field-label">
            Jornada
          </label>
          <select
            id="leave-portion"
            className="field"
            value={portion}
            onChange={(event) => {
              const next = event.target.value as Portion;
              setPortion(next);
              if (next !== "full") setEnd(start);
            }}
          >
            {Object.entries(portions).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="leave-start" className="field-label">
              Fecha de inicio
            </label>
            <input
              id="leave-start"
              type="date"
              required
              min="1900-01-01"
              max="9999-12-31"
              className="field"
              value={start}
              onChange={(event) => {
                const value = event.target.value;
                setStart(value);
                if (portion !== "full" || end < value) setEnd(value);
              }}
            />
          </div>
          <div>
            <label htmlFor="leave-end" className="field-label">
              Fecha de fin
            </label>
            <input
              id="leave-end"
              type="date"
              required
              min={start || "1900-01-01"}
              max="9999-12-31"
              disabled={portion !== "full"}
              className="field disabled:bg-slate-50"
              value={end}
              onChange={(event) => setEnd(event.target.value)}
            />
          </div>
        </div>
        <div className="flex items-center justify-between rounded-xl border border-purple-100 bg-purple-50 px-4 py-3">
          <span className="flex items-center gap-2 text-sm text-purple-800">
            <CalendarDays size={17} />
            Duración de la solicitud
          </span>
          <strong className="text-sm text-purple-900">
            {Number.isFinite(days) ? dayLabel(days) : "—"}
          </strong>
        </div>
        <p className="-mt-2 flex gap-2 text-xs leading-5 text-slate-500">
          <Info size={14} className="mt-0.5 shrink-0" />
          Se cuentan días calendario, incluidas las fechas de inicio y fin. Un
          medio día equivale a 0,5 días.
        </p>
        <div>
          <label htmlFor="leave-reason" className="field-label">
            Motivo de la solicitud
          </label>
          <textarea
            id="leave-reason"
            required
            minLength={5}
            maxLength={1500}
            rows={4}
            className="field resize-y"
            placeholder="Describe brevemente el motivo…"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
          <p className="mt-1 text-right text-[10px] text-slate-400">
            {reason.length}/1500
          </p>
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Volver
          </button>
          <button type="submit" className="btn-primary">
            {busy ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Send size={15} />
            )}
            {busy
              ? "Guardando…"
              : initial
                ? "Guardar cambios"
                : "Enviar solicitud"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
