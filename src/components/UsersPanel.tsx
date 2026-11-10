import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  LoaderCircle,
  Search,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { portal } from "../lib/portal";
import type { User } from "../lib/portal";
import { Modal } from "./Modal";

export function UsersPanel({ currentUser }: { currentUser: User }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["users"], queryFn: portal.users });
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<User | null>(null);
  const [notice, setNotice] = useState("");
  const mutation = useMutation({
    mutationFn: ({ id, patch }: { id: number; patch: Partial<User> }) =>
      portal.updateUser(id, patch),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["users"] });
      setTarget(null);
      setNotice("Acceso del usuario actualizado.");
    },
  });
  const users = query.data ?? [];
  const visible = users.filter((user) =>
    `${user.full_name} ${user.email} ${user.department}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function change(id: number, patch: Partial<User>) {
    mutation.mutate({ id, patch });
  }

  return (
    <section className="panel" aria-labelledby="users-heading">
      <div className="panel-heading">
        <div>
          <h2 id="users-heading" className="font-semibold">
            Verificación de usuarios
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Aprueba el acceso y administra los roles de tu equipo.
          </p>
        </div>
        <span className="rounded-full bg-purple-50 px-3 py-1 text-xs font-medium text-purple-800">
          {users.filter((u) => !u.verified).length} pendientes
        </span>
      </div>
      <div className="border-b border-slate-100 p-5">
        <label className="relative block max-w-sm">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <span className="sr-only">Buscar usuarios</span>
          <input
            className="field pl-10"
            placeholder="Nombre, correo o área…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>
      {(query.isError || mutation.isError) && (
        <p
          role="alert"
          className="m-5 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {query.error?.message ?? mutation.error?.message}
          <button
            type="button"
            className="ml-3 underline"
            onClick={() => {
              mutation.reset();
              void query.refetch();
            }}
          >
            Reintentar
          </button>
        </p>
      )}
      {query.isPending ? (
        <p className="p-8 text-sm text-slate-500" role="status">
          Cargando usuarios…
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Colaborador</th>
                <th>Área</th>
                <th>Rol</th>
                <th>Verificación</th>
                <th>Acceso</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-purple-50 text-xs font-semibold text-purple-800">
                        {user.full_name.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-medium text-slate-800">
                          {user.full_name}
                          {user.id === currentUser.id && (
                            <span className="ml-2 text-[10px] text-slate-400">
                              Tú
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {user.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{user.department}</td>
                  <td>
                    <select
                      aria-label={`Rol de ${user.full_name}`}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      disabled={
                        user.id === currentUser.id || mutation.isPending
                      }
                      value={user.role}
                      onChange={(event) =>
                        change(user.id, {
                          role: event.target.value as User["role"],
                        })
                      }
                    >
                      <option value="employee">Colaborador</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs ${user.verified ? "text-emerald-700" : "text-amber-700"}`}
                    >
                      {user.verified ? (
                        <ShieldCheck size={14} />
                      ) : (
                        <UserRound size={14} />
                      )}
                      {user.verified ? "Verificado" : "Pendiente"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-badge ${user.active ? "status-approved" : "status-cancelled"}`}
                    >
                      {user.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-2">
                      {!user.verified && (
                        <button
                          type="button"
                          className="btn-primary py-1.5 text-xs"
                          disabled={mutation.isPending}
                          onClick={() => change(user.id, { verified: true })}
                        >
                          <Check size={13} />
                          Verificar
                        </button>
                      )}
                      {user.id !== currentUser.id && (
                        <button
                          type="button"
                          className="btn-secondary py-1.5 text-xs"
                          disabled={mutation.isPending}
                          onClick={() => {
                            mutation.reset();
                            setTarget(user);
                          }}
                        >
                          {user.active ? "Desactivar" : "Activar"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!visible.length && (
            <p className="p-8 text-center text-sm text-slate-400">
              No hay usuarios que coincidan.
            </p>
          )}
        </div>
      )}
      {notice && (
        <p
          role="status"
          className="border-t border-slate-100 px-5 py-3 text-xs text-emerald-700"
        >
          {notice}
        </p>
      )}
      {target && (
        <Modal
          title={target.active ? "Desactivar acceso" : "Activar acceso"}
          onClose={() => setTarget(null)}
          busy={mutation.isPending}
        >
          <p className="text-sm leading-6 text-slate-600">
            {target.active
              ? "Se cerrarán las sesiones de"
              : "Se habilitará el acceso de"}{" "}
            <strong>{target.full_name}</strong>.{" "}
            {target.active
              ? "Sus solicitudes e historial se conservarán."
              : "La cuenta debe estar verificada para iniciar sesión."}
          </p>
          {mutation.error && (
            <p className="mt-3 text-sm text-red-700" role="alert">
              {mutation.error.message}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              className="btn-secondary"
              disabled={mutation.isPending}
              onClick={() => setTarget(null)}
            >
              Volver
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={mutation.isPending}
              onClick={() => change(target.id, { active: !target.active })}
            >
              {mutation.isPending && (
                <LoaderCircle size={14} className="animate-spin" />
              )}
              {target.active ? "Desactivar usuario" : "Activar usuario"}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
