import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  KeyRound,
  Eye,
  EyeOff,
  UserRound,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { errorMessage, portal } from "../lib/portal";
import type { AuthStatus } from "../lib/portal";

export function AuthScreen({
  setupRequired,
  setupTokenRequired = false,
  onAuthenticated,
}: {
  setupRequired: boolean;
  setupTokenRequired?: boolean;
  onAuthenticated: (data: AuthStatus) => void;
}) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const extended = setupRequired || register;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const password = String(values.get("password"));
    if (extended && password !== values.get("confirm")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setBusy(true);
    setError("");
    setSuccess("");
    const data = { email: String(values.get("email")).trim(), password };
    try {
      if (extended) {
        const profile = {
          ...data,
          full_name: String(values.get("name")).trim(),
          department: String(values.get("department")).trim(),
        };
        if (setupRequired)
          onAuthenticated(
            await portal.setup({
              ...profile,
              ...(setupTokenRequired
                ? { setup_token: String(values.get("setup_token")) }
                : {}),
            }),
          );
        else {
          const result = await portal.register(profile);
          form.reset();
          setSuccess(result.message);
          setRegister(false);
        }
      } else onAuthenticated(await portal.login(data));
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="access-layout">
      <main className="access-card">
        <div className="access-brand" aria-label="Nexo">
          nexo<span>.</span>
        </div>
        <div>
          <h1>
            {setupRequired
              ? "Configura tu espacio"
              : register
                ? "Solicita tu acceso"
                : "Inicia sesión"}
          </h1>
          {extended && (
            <p className="access-intro">
              {setupRequired
                ? "Crea la primera cuenta administradora."
                : "Tu administrador revisará la solicitud."}
            </p>
          )}
          <form onSubmit={submit}>
            <fieldset disabled={busy} className="space-y-4">
              {extended && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="field-label">
                      Nombre completo
                    </label>
                    <input
                      id="auth-name"
                      name="name"
                      className="field"
                      autoComplete="name"
                      required
                      minLength={2}
                      maxLength={120}
                      placeholder="Tu nombre y apellidos"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-department" className="field-label">
                      Área o departamento
                    </label>
                    <input
                      id="auth-department"
                      name="department"
                      className="field"
                      required
                      minLength={2}
                      maxLength={100}
                      placeholder="Ej. Operaciones"
                    />
                  </div>
                </>
              )}
              <div>
                <label htmlFor="auth-email" className="field-label">
                  Correo electrónico
                </label>
                <div className="access-input">
                  <UserRound size={18} />
                  <input
                    id="auth-email"
                    type="email"
                    name="email"
                    autoComplete="username"
                    required
                    maxLength={254}
                    className="field"
                    placeholder="nombre@empresa.com"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="auth-password" className="field-label">
                  Contraseña
                </label>
                <div className="access-input relative">
                  <KeyRound size={18} />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete={
                      extended ? "new-password" : "current-password"
                    }
                    required
                    minLength={extended ? 12 : 1}
                    maxLength={128}
                    className="field pr-12"
                    placeholder={
                      extended
                        ? "Mínimo 12 caracteres"
                        : "Ingresa tu contraseña"
                    }
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2 top-2 rounded p-1 text-slate-400"
                    aria-label={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>
              {extended && (
                <div>
                  <label htmlFor="auth-confirm" className="field-label">
                    Confirmar contraseña
                  </label>
                  <input
                    id="auth-confirm"
                    type="password"
                    name="confirm"
                    autoComplete="new-password"
                    required
                    minLength={12}
                    maxLength={128}
                    className="field"
                  />
                </div>
              )}
              {setupRequired && setupTokenRequired && (
                <div>
                  <label htmlFor="auth-setup-token" className="field-label">
                    Clave de configuración inicial
                  </label>
                  <input
                    id="auth-setup-token"
                    name="setup_token"
                    type="password"
                    autoComplete="off"
                    required
                    maxLength={256}
                    className="field"
                  />
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Usa la clave privada configurada para el propietario del
                    portal.
                  </p>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}
              {success && (
                <p
                  role="status"
                  className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800"
                >
                  {success}
                </p>
              )}
              <button type="submit" className="btn-primary mt-2 w-full py-3">
                {busy ? (
                  <LoaderCircle size={17} className="animate-spin" />
                ) : null}
                {busy
                  ? "Un momento…"
                  : setupRequired
                    ? "Crear cuenta administradora"
                    : register
                      ? "Solicitar acceso"
                      : "Iniciar sesión"}
                {!busy && <ArrowRight size={16} />}
              </button>
            </fieldset>
          </form>
          {!setupRequired && (
            <p className="mt-6 text-center text-sm text-slate-500">
              {register ? "¿Ya tienes una cuenta?" : "¿Aún no tienes acceso?"}{" "}
              <button
                type="button"
                disabled={busy}
                className="font-semibold text-[#7c079f] hover:underline"
                onClick={() => {
                  setRegister(!register);
                  setError("");
                  setSuccess("");
                }}
              >
                {register ? "Inicia sesión" : "Regístrate"}
              </button>
            </p>
          )}
          {!extended && (
            <details className="access-help">
              <summary>Olvidé mi contraseña</summary>
              <p>
                Solicita el restablecimiento al administrador de tu portal.
                Verificará tu identidad antes de recuperar el acceso.
              </p>
            </details>
          )}
          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={14} />
            Acceso protegido · Sesión personal
          </p>
        </div>
      </main>
      <aside className="access-banner" aria-label="Portal de personas">
        <div className="access-country">
          <span aria-hidden="true">🇵🇪</span> Perú
        </div>
        <h2>
          Tu tiempo,
          <br />
          <em>en tus manos.</em>
        </h2>
        <div className="access-art" aria-hidden="true">
          <div className="calendar-face">
            <CalendarDays size={78} strokeWidth={1.2} />
          </div>
          <div className="verified-mark">
            <ShieldCheck size={34} />
          </div>
        </div>
        <div className="banner-footer">
          <strong>Permisos y vacaciones</strong>
          <p>Solicita días libres y consulta el estado de tus solicitudes.</p>
        </div>
      </aside>
    </div>
  );
}
