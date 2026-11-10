import { useState } from "react";
import type { FormEvent } from "react";
import { KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { errorMessage, portal } from "../lib/portal";
import type { AuthStatus, User } from "../lib/portal";

export function SettingsPanel({
  user,
  onSession,
}: {
  user: User;
  onSession: (session: AuthStatus) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    if (data.get("new") !== data.get("confirm")) {
      setError("Las nuevas contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess(false);
    try {
      onSession(
        await portal.changePassword({
          current_password: data.get("current"),
          new_password: data.get("new"),
        }),
      );
      form.reset();
      setSuccess(true);
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
      <section className="panel h-fit">
        <div className="panel-heading">
          <h2 className="font-semibold">Mi perfil</h2>
          <ShieldCheck size={18} className="text-emerald-600" />
        </div>
        <dl className="space-y-6 p-6">
          {[
            ["Nombre", user.full_name],
            ["Correo", user.email],
            ["Área", user.department],
            ["Rol", user.role === "admin" ? "Administrador" : "Colaborador"],
            ["Verificación", "Cuenta verificada por un administrador"],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-700">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2 className="font-semibold">Cambiar contraseña</h2>
            <p className="mt-1 text-xs text-slate-500">
              Al cambiarla, se cerrarán tus otras sesiones.
            </p>
          </div>
          <KeyRound size={18} className="text-purple-700" />
        </div>
        <form onSubmit={submit} className="p-6">
          <fieldset disabled={busy} className="space-y-5">
            <div>
              <label htmlFor="pass-current" className="field-label">
                Contraseña actual
              </label>
              <input
                id="pass-current"
                name="current"
                type="password"
                autoComplete="current-password"
                required
                className="field"
                maxLength={128}
              />
            </div>
            <div>
              <label htmlFor="pass-new" className="field-label">
                Nueva contraseña
              </label>
              <input
                id="pass-new"
                name="new"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                className="field"
                placeholder="Mínimo 12 caracteres"
              />
            </div>
            <div>
              <label htmlFor="pass-confirm" className="field-label">
                Confirmar nueva contraseña
              </label>
              <input
                id="pass-confirm"
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={128}
                className="field"
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="text-sm text-emerald-700">
                Contraseña actualizada correctamente.
              </p>
            )}
            <button type="submit" className="btn-primary">
              {busy ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <KeyRound size={15} />
              )}
              Actualizar contraseña
            </button>
          </fieldset>
        </form>
      </section>
    </div>
  );
}
