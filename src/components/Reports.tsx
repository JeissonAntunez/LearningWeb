import { Download, FileBarChart } from "lucide-react";
import { dayLabel, exportCsv, kinds, statuses } from "../lib/portal";
import type { Leave } from "../lib/portal";

export function Reports({ leaves }: { leaves: Leave[] }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2 className="font-semibold">Solicitudes por tipo</h2>
            <p className="mt-1 text-xs text-slate-500">
              Distribución del historial disponible.
            </p>
          </div>
          <FileBarChart size={20} className="text-purple-600" />
        </div>
        <div className="space-y-6 p-6">
          {Object.entries(kinds).map(([kind, label]) => {
            const count = leaves.filter((leave) => leave.kind === kind).length;
            return (
              <div key={kind}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-medium">{count}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-purple-50">
                  <div
                    className="h-full rounded-full bg-[#880bb1]"
                    style={{
                      width: `${leaves.length ? (count / leaves.length) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <div className="space-y-6">
        <section className="panel">
          <div className="panel-heading">
            <h2 className="font-semibold">Estado de las solicitudes</h2>
          </div>
          <div className="grid grid-cols-2 gap-4 p-6">
            {Object.entries(statuses).map(([status, label]) => (
              <div
                key={status}
                className="rounded-xl border border-slate-100 p-4"
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-semibold text-slate-800">
                  {leaves.filter((leave) => leave.status === status).length}
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-purple-100 bg-purple-50 p-6">
          <h2 className="font-semibold text-purple-950">
            Un reporte para tu equipo
          </h2>
          <p className="mb-5 mt-2 text-sm leading-6 text-purple-900/65">
            Descarga las solicitudes visibles para tu usuario. Incluye fechas,
            duración y estado; los motivos personales se omiten del archivo.
          </p>
          <button
            type="button"
            className="btn-primary"
            disabled={!leaves.length}
            onClick={() => exportCsv(leaves)}
          >
            <Download size={15} />
            Exportar reporte CSV
          </button>
          <p className="mt-4 text-xs text-purple-700">
            Vacaciones aprobadas:{" "}
            {dayLabel(
              leaves
                .filter(
                  (leave) =>
                    leave.kind === "vacation" && leave.status === "approved",
                )
                .reduce((sum, leave) => sum + leave.days, 0),
            )}{" "}
            calendario.
          </p>
        </section>
      </div>
    </div>
  );
}
