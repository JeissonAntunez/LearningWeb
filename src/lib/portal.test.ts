import { afterEach, expect, it, vi } from "vitest";
import { dayLabel, folio, portal } from "./portal";

afterEach(() => vi.unstubAllGlobals());

it("recupera el token de sesión y lo envía al crear una solicitud", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          setup_required: false,
          user: { id: 1 },
          csrf_token: "csrf-de-prueba",
        }),
      ),
    )
    .mockResolvedValueOnce(new Response('{"id":1}'));
  vi.stubGlobal("fetch", fetch);
  await portal.status();
  await portal.create({
    kind: "medical",
    start_date: "2027-01-10",
    end_date: "2027-01-10",
    portion: "full",
    reason: "Descanso indicado",
  });
  expect(fetch).toHaveBeenLastCalledWith(
    "/api/leaves",
    expect.objectContaining({
      method: "POST",
      credentials: "same-origin",
      headers: expect.objectContaining({ "X-CSRF-Token": "csrf-de-prueba" }),
    }),
  );
});
it("no acepta como éxito una operación rechazada por permisos", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response('{"detail":"Solo el solicitante puede cancelar."}', {
        status: 403,
      }),
    ),
  );
  await expect(portal.cancel(4)).rejects.toThrow("Solo el solicitante");
});
it("avisa a la aplicación cuando una sesión protegida termina", async () => {
  const listener = vi.fn();
  window.addEventListener("session-expired", listener);
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue(
        new Response('{"detail":"Sesión vencida"}', { status: 401 }),
      ),
  );
  await expect(portal.leaves()).rejects.toThrow("Sesión vencida");
  expect(listener).toHaveBeenCalledTimes(1);
  window.removeEventListener("session-expired", listener);
});
it("formatea folios y duraciones sin redondear medios días", () => {
  expect(folio(13)).toBe("SOL-00013");
  expect(dayLabel(0.5)).toBe("0,5 días");
  expect(dayLabel(1)).toBe("1 día");
});
