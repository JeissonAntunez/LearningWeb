import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Eye,
  EyeOff,
  Fingerprint,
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
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[#59007c] p-12 text-white lg:flex lg:flex-col xl:p-16">
        <div className="absolute -right-40 top-20 size-[550px] rounded-full border border-white/10" />
        <div className="absolute -right-20 top-40 size-[390px] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3 text-2xl font-bold tracking-tight">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15">
            <CalendarDays size={24} />
          </span>
          nexo<span className="-ml-2 text-fuchsia-300">.</span>
          <span className="ml-2 border-l border-white/25 pl-4 text-[10px] font-medium uppercase tracking-[0.25em] text-purple-200">
            Personas
          </span>
        </div>
        <div className="relative my-auto max-w-lg py-16">
          <p className="mb-5 text-xs font-semibold tracking-[0.2em] text-fuchsia-200">
            TU TIEMPO, EN BUENAS MANOS
          </p>
          <h1 className="text-5xl font-semibold leading-[1.15] tracking-tight xl:text-6xl">
            Más claridad.
            <br />
            Mejor equilibrio.
          </h1>
          <p className="mt-6 max-w-sm text-base leading-7 text-purple-100/75">
            Un solo lugar para tus vacaciones, permisos y descansos. Tú haces la
            solicitud; tu equipo se mantiene al día.
          </p>
          <div className="mt-10 space-y-4 text-sm text-purple-100">
            {[
              "Solicitudes con seguimiento en cada paso",
              "Acceso personal y verificación de usuarios",
              "Tu historial, siempre disponible",
            ].map((text) => (
              <p key={text} className="flex items-center gap-3">
                <span className="rounded-full bg-white/10 p-1">
                  <Check size={12} />
                </span>
                {text}
              </p>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-purple-200/60">
          Conectamos personas. Simplificamos procesos.
        </p>
      </section>
      <main className="flex items-center justify-center bg-[#faf9fc] px-6 py-10 sm:px-12">
        <div className="w-full max-w-md">
          <p className="mb-10 text-2xl font-bold tracking-tight text-purple-900 lg:hidden">
            nexo.
          </p>
          <span className="mb-5 inline-flex rounded-2xl border border-purple-100 bg-white p-3 text-[#7c079f]">
            <Fingerprint size={28} strokeWidth={1.5} />
          </span>
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
            {setupRequired
              ? "Configura tu espacio"
              : register
                ? "Únete a tu equipo"
                : "Te damos la bienvenida"}
          </h2>
          <p className="mb-7 mt-3 text-sm leading-6 text-slate-500">
            {setupRequired
              ? "Crea la primera cuenta administradora. Podrás verificar colaboradores y gestionar sus solicitudes."
              : register
                ? "Crea tu cuenta. Un administrador verificará tu acceso antes de que puedas ingresar."
                : "Ingresa a tu portal de permisos y vacaciones."}
          </p>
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
              <div>
                <label htmlFor="auth-password" className="field-label">
                  Contraseña
                </label>
                <div className="relative">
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
          <p className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
            <ShieldCheck size={14} />
            Acceso protegido · Sesión personal
          </p>
        </div>
      </main>
    </div>
  );
}
