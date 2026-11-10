import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import App from "./App";
import { portal } from "./lib/portal";
import type { Leave, User } from "./lib/portal";

const admin: User = {
  id: 1,
  full_name: "Administración",
  email: "admin@example.com",
  department: "Personas",
  role: "admin",
  active: true,
  verified: true,
};
const employee: User = {
  ...admin,
  id: 2,
  full_name: "Ana Pérez",
  email: "ana@example.com",
  role: "employee",
};
const leave: Leave = {
  id: 1,
  user_id: 2,
  employee_name: employee.full_name,
  department: "Personas",
  kind: "vacation",
  start_date: "2027-01-10",
  end_date: "2027-01-12",
  portion: "full",
  reason: "Descanso planificado",
  days: 3,
  status: "pending",
  review_note: "",
  reviewer_name: null,
  created_at: "2026-11-03T12:00:00+00:00",
  updated_at: "2026-11-03T12:00:00+00:00",
};

beforeEach(() => {
  // JSDOM no implementa las ventanas nativas: simulamos solo su estado abierto/cerrado.
  Object.defineProperty(HTMLDialogElement.prototype, "showModal", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    },
  });
  Object.defineProperty(HTMLDialogElement.prototype, "close", {
    configurable: true,
    value: function (this: HTMLDialogElement) {
      this.removeAttribute("open");
    },
  });
});

function renderApp(user: User) {
  vi.spyOn(portal, "status").mockResolvedValue({
    setup_required: false,
    user,
    csrf_token: "token",
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}

it("el colaborador puede abrir su solicitud y no recibe controles administrativos", async () => {
  const user = userEvent.setup();
  vi.spyOn(portal, "leaves").mockResolvedValue([leave]);
  vi.spyOn(portal, "detail").mockResolvedValue({ ...leave, events: [] });
  renderApp(employee);
  await user.click(
    await screen.findByRole("button", { name: "Ver solicitud SOL-00001" }),
  );
  expect(await screen.findByRole("dialog")).toHaveAccessibleName(
    "Detalle de la solicitud",
  );
  expect(
    screen.getByText("Descanso planificado", {
      selector: "p.whitespace-pre-wrap",
    }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Aprobar solicitud" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Usuarios" }),
  ).not.toBeInTheDocument();
});

it("el administrador verifica un colaborador desde la pantalla de usuarios", async () => {
  const user = userEvent.setup();
  vi.spyOn(portal, "leaves").mockResolvedValue([]);
  vi.spyOn(portal, "users")
    .mockResolvedValueOnce([{ ...employee, verified: false }])
    .mockResolvedValue([employee]);
  const update = vi.spyOn(portal, "updateUser").mockResolvedValue(employee);
  renderApp(admin);
  await user.click(await screen.findByRole("button", { name: "Usuarios" }));
  await user.click(await screen.findByRole("button", { name: "Verificar" }));
  expect(update).toHaveBeenCalledWith(2, { verified: true });
  await waitFor(() =>
    expect(
      screen.queryByRole("button", { name: "Verificar" }),
    ).not.toBeInTheDocument(),
  );
  expect(
    screen.getByText("Acceso del usuario actualizado."),
  ).toBeInTheDocument();
});

it("el administrador revisa una solicitud y la interfaz muestra la aprobación", async () => {
  const user = userEvent.setup();
  const approved = {
    ...leave,
    status: "approved" as const,
    reviewer_name: admin.full_name,
  };
  vi.spyOn(portal, "leaves")
    .mockResolvedValueOnce([leave])
    .mockResolvedValue([approved]);
  vi.spyOn(portal, "detail")
    .mockResolvedValueOnce({ ...leave, events: [] })
    .mockResolvedValue({ ...approved, events: [] });
  const review = vi.spyOn(portal, "review").mockResolvedValue(approved);
  renderApp(admin);
  await user.click(
    await screen.findByRole("button", { name: "Ver solicitud SOL-00001" }),
  );
  await user.type(
    await screen.findByLabelText(/Observación/),
    "Coordinado con el equipo",
  );
  await user.click(screen.getByRole("button", { name: "Aprobar solicitud" }));
  expect(review).toHaveBeenCalledWith(
    1,
    "approved",
    "Coordinado con el equipo",
  );
  expect(
    await screen.findByText("Revisada por Administración"),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Aprobar solicitud" }),
  ).not.toBeInTheDocument();
});
