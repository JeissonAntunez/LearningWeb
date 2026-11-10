import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AuthScreen } from "./AuthScreen";
import { LeaveForm } from "./LeaveForm";
import { portal } from "../lib/portal";

const identity = {
  setup_required: false,
  csrf_token: "token",
  user: {
    id: 1,
    full_name: "Ana Pérez",
    email: "ana@example.com",
    department: "Operaciones",
    role: "employee" as const,
    verified: true,
    active: true,
  },
};

describe("Acceso y verificación", () => {
  it("envía la clave privada únicamente al configurar el primer administrador", async () => {
    const user = userEvent.setup();
    const setup = vi.spyOn(portal, "setup").mockResolvedValue(identity);
    render(
      <AuthScreen setupRequired setupTokenRequired onAuthenticated={vi.fn()} />,
    );
    fireEvent.change(screen.getByLabelText("Nombre completo"), {
      target: { value: "Propietario Test" },
    });
    fireEvent.change(screen.getByLabelText("Área o departamento"), {
      target: { value: "Personas" },
    });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "owner@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña", { exact: true }), {
      target: { value: "PasswordDePrueba2026!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
      target: { value: "PasswordDePrueba2026!" },
    });
    fireEvent.change(screen.getByLabelText("Clave de configuración inicial"), {
      target: { value: "private-test-key" },
    });
    await user.click(
      screen.getByRole("button", { name: "Crear cuenta administradora" }),
    );
    expect(setup).toHaveBeenCalledWith(
      expect.objectContaining({
        setup_token: "private-test-key",
        email: "owner@example.com",
      }),
    );
  });

  it("inicia sesión con las credenciales e informa la sesión recibida", async () => {
    const user = userEvent.setup();
    const login = vi.spyOn(portal, "login").mockResolvedValue(identity);
    const success = vi.fn();
    render(<AuthScreen setupRequired={false} onAuthenticated={success} />);
    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "ana@example.com",
    );
    await user.type(
      screen.getByLabelText("Contraseña", { exact: true }),
      "UnaClaveDePrueba2026!",
    );
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(login).toHaveBeenCalledWith({
      email: "ana@example.com",
      password: "UnaClaveDePrueba2026!",
    });
    await waitFor(() => expect(success).toHaveBeenCalledWith(identity));
  });

  it("muestra el bloqueo de una cuenta no verificada sin fingir acceso", async () => {
    const user = userEvent.setup();
    vi.spyOn(portal, "login").mockRejectedValue(
      new Error("Tu cuenta está pendiente de verificación."),
    );
    const success = vi.fn();
    render(<AuthScreen setupRequired={false} onAuthenticated={success} />);
    await user.type(
      screen.getByLabelText("Correo electrónico"),
      "ana@example.com",
    );
    await user.type(
      screen.getByLabelText("Contraseña", { exact: true }),
      "UnaClaveDePrueba2026!",
    );
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "pendiente de verificación",
    );
    expect(success).not.toHaveBeenCalled();
  });

  it("permite solicitar acceso y espera la aprobación administrativa", async () => {
    const user = userEvent.setup();
    const register = vi.spyOn(portal, "register").mockResolvedValue({
      message: "Cuenta registrada. Pendiente del administrador.",
    });
    const success = vi.fn();
    render(<AuthScreen setupRequired={false} onAuthenticated={success} />);
    await user.click(screen.getByRole("button", { name: "Regístrate" }));
    fireEvent.change(screen.getByLabelText("Nombre completo"), {
      target: { value: "Ana Pérez" },
    });
    fireEvent.change(screen.getByLabelText("Área o departamento"), {
      target: { value: "Operaciones" },
    });
    fireEvent.change(screen.getByLabelText("Correo electrónico"), {
      target: { value: "ana@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Contraseña", { exact: true }), {
      target: { value: "UnaClaveDePrueba2026!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
      target: { value: "UnaClaveDePrueba2026!" },
    });
    await user.click(screen.getByRole("button", { name: "Solicitar acceso" }));
    expect(register).toHaveBeenCalled();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Pendiente del administrador",
    );
    expect(success).not.toHaveBeenCalled();
  });
});

describe("Formulario de permisos", () => {
  const initial = {
    kind: "vacation" as const,
    start_date: "2027-01-10",
    end_date: "2027-01-12",
    portion: "full" as const,
    reason: "Planificación de vacaciones",
  };
  it("calcula días inclusivos y envía una solicitud completa", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue(undefined);
    render(<LeaveForm initial={initial} onSave={save} onClose={vi.fn()} />);
    expect(screen.getByText("3 días")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(save).toHaveBeenCalledWith(initial);
  });
  it("sincroniza las fechas para medio día y envía 0,5 días", async () => {
    const user = userEvent.setup();
    const save = vi.fn().mockResolvedValue(undefined);
    render(<LeaveForm initial={initial} onSave={save} onClose={vi.fn()} />);
    await user.selectOptions(screen.getByLabelText("Jornada"), "morning");
    expect(screen.getByText("0,5 días")).toBeInTheDocument();
    expect(screen.getByLabelText("Fecha de fin")).toHaveValue("2027-01-10");
    expect(screen.getByLabelText("Fecha de fin")).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(save).toHaveBeenCalledWith({
      ...initial,
      end_date: "2027-01-10",
      portion: "morning",
    });
  });
  it("conserva los campos al fallar el servidor y permite reintentar", async () => {
    const user = userEvent.setup();
    const save = vi
      .fn()
      .mockRejectedValueOnce(new Error("Fechas superpuestas"))
      .mockResolvedValue(undefined);
    render(<LeaveForm initial={initial} onSave={save} onClose={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Fechas superpuestas",
    );
    expect(screen.getByLabelText("Motivo de la solicitud")).toHaveValue(
      initial.reason,
    );
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(save).toHaveBeenCalledTimes(2);
  });
  it("rechaza un motivo de espacios y no llama al servidor", async () => {
    const user = userEvent.setup();
    const save = vi.fn();
    render(<LeaveForm initial={initial} onSave={save} onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Motivo de la solicitud"), {
      target: { value: "     " },
    });
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "al menos 5 caracteres",
    );
    expect(save).not.toHaveBeenCalled();
  });
});
