import { useState } from "react";
import type { FormEvent } from "react";
import {
  Menu,
  House,
  FileText,
  DoorOpen,
  Search,
  ChevronRight,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  CirclePlus,
  UserRound,
  Settings,
  Bell,
  StickyNote,
  LogOut,
} from "lucide-react";
import "./licencias.css";

type Solicitud = { id: string; tipo: string; fecha: string; motivo: string };

function Vacio({ texto }: { texto: string }) {
  return (
    <div className="vacio">
      <svg viewBox="0 0 300 270" aria-hidden="true">
        <g fill="#e5e9f1">
          <rect x="0" y="25" width="270" height="88" rx="44" />
          <rect x="48" y="85" width="172" height="84" rx="40" />
          <rect x="8" y="150" width="264" height="48" rx="24" />
          <rect x="90" y="220" width="195" height="47" rx="24" />
        </g>
        <g fill="none" stroke="#303b55" strokeWidth="3.5" strokeLinecap="round">
          <path
            strokeDasharray="8 9"
            d="M68 232V86l36-39h118q20 0 20 20v163q0 19-20 19H88q-20 0-20-17Z"
          />
          <path d="M68 31V5M57 36 38 17M52 48H25" />
        </g>
        <path
          fill="none"
          stroke="white"
          strokeWidth="2.5"
          d="M120 110c78 9 77 98 5 99-37 0-40-30-5-37 39-8 99 5 141 25"
        />
        <circle cx="229" cy="46" r="39" fill="white" stroke="#edf0f5" />
        <text
          x="229"
          y="66"
          textAnchor="middle"
          fill="#e5e9f1"
          fontSize="56"
          fontWeight="700"
        >
          0
        </text>
      </svg>
      <strong>{texto}</strong>
    </div>
  );
}

export default function Licencias() {
  const [compacto, compactar] = useState(false);
  const [menuMovil, abrirMenuMovil] = useState(false);
  const [grupo, abrirGrupo] = useState(false);
  const [buscar, filtrar] = useState("");
  const [vista, ir] = useState("Licencias");
  const [tab, elegir] = useState("Solicitudes en proceso");
  const [panel, mostrar] = useState("");
  const [nombre, nombrar] = useState("JOHN JEISSON");
  const [nota, anotar] = useState("");
  const [solicitudes, guardar] = useState<Solicitud[]>([]);
  const [dentro, entrar] = useState(true);
  const inicio = () => {
    ir("Licencias");
    elegir("Solicitudes en proceso");
  };
  function agregar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    guardar([
      ...solicitudes,
      {
        id: crypto.randomUUID(),
        tipo: String(datos.get("tipo")),
        fecha: String(datos.get("fecha")),
        motivo: String(datos.get("motivo")),
      },
    ]);
    mostrar("");
    inicio();
  }
  const fecha = new Intl.DateTimeFormat("es-PE", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  if (!dentro)
    return (
      <main className="entrada">
        <h1>Portal de licencias</h1>
        <button onClick={() => entrar(true)}>Entrar a la práctica</button>
      </main>
    );
  return (
    <div className={"portal" + (compacto ? " compacto" : "")}>
      <div className="marca" aria-hidden="true" />
      <header>
        <div>
          <b>Hola, {nombre}</b>
          <small>Hoy es {fecha}</small>
        </div>
        <nav aria-label="Cuenta">
          {[
            [UserRound, "COLABORADOR"],
            [Settings, "Configuración"],
            [Bell, "Notificaciones"],
            [StickyNote, "Notas"],
            [LogOut, "Salir"],
          ].map(([icon, label]) => {
            const Icon = icon as typeof House;
            const texto = String(label);
            return (
              <button
                title={texto}
                aria-label={texto}
                key={texto}
                onClick={() => mostrar(texto)}
              >
                <Icon size={22} />
                <span>
                  {texto}
                  {texto === "COLABORADOR" && <ChevronDown size={14} />}
                </span>
              </button>
            );
          })}
        </nav>
      </header>
      <aside className={menuMovil ? "menu-abierto" : ""}>
        <button
          className="menu-movil"
          aria-expanded={menuMovil}
          onClick={() => abrirMenuMovil(!menuMovil)}
        >
          <Menu size={20} />
          Menú
          <ChevronDown size={16} />
        </button>
        <button
          className="plegar"
          aria-label={compacto ? "Expandir menú" : "Contraer menú"}
          onClick={() => compactar(!compacto)}
        >
          {compacto ? <ChevronsRight /> : <ChevronsLeft />}
        </button>
        {(!compacto || menuMovil) && (
          <>
            <div className="perfil">
              <span className="monograma">P</span>
              <div>
                {nombre} GONZALES ANTUNEZ<small>OP Customer Expert I_ES</small>
              </div>
            </div>
            <div className="atajos">
              {[
                [House, "Inicio"],
                [FileText, "Reportes"],
                [DoorOpen, "Permisos"],
              ].map(([icon, label]) => {
                const Icon = icon as typeof House;
                return (
                  <button
                    key={String(label)}
                    onClick={() =>
                      label === "Reportes" ? ir("Reportes") : inicio()
                    }
                  >
                    <Icon size={20} />
                    {String(label)}
                  </button>
                );
              })}
            </div>
            <label className="buscar">
              <Search size={18} />
              <input
                placeholder="Buscar"
                aria-label="Buscar en el menú"
                value={buscar}
                onChange={(e) => filtrar(e.target.value)}
              />
            </label>
            {["Cambio de clave", "Mis solicitudes", "Mis reportes"]
              .filter((x) => x.toLowerCase().includes(buscar.toLowerCase()))
              .map((x) => (
                <div key={x}>
                  <button
                    className="fila"
                    onClick={() =>
                      x === "Mis solicitudes"
                        ? abrirGrupo(!grupo)
                        : x === "Mis reportes"
                          ? ir("Reportes")
                          : mostrar(x)
                    }
                  >
                    <ChevronRight size={18} />
                    {x}
                    {x === "Mis solicitudes" && <ChevronDown size={16} />}
                  </button>
                  {x === "Mis solicitudes" && grupo && (
                    <button className="sub" onClick={inicio}>
                      Licencias
                    </button>
                  )}
                </div>
              ))}
          </>
        )}
      </aside>
      <main>
        <h1>{vista}</h1>
        <section>
          <div className="acciones">
            <button onClick={inicio}>
              <House />
              Inicio
            </button>
            <button onClick={() => mostrar("Agregar solicitud")}>
              <CirclePlus />
              Agregar
            </button>
          </div>
          <div className="contenido">
            {vista === "Licencias" && (
              <div className="tabs">
                {["Solicitudes en proceso", "Mis permisos"].map((x) => (
                  <button
                    aria-pressed={tab === x}
                    key={x}
                    onClick={() => elegir(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
            )}
            {solicitudes.length > 0 &&
            (vista === "Reportes" || tab === "Solicitudes en proceso") ? (
              <div className="listado">
                {solicitudes.map((s) => (
                  <article key={s.id}>
                    <b>{s.tipo}</b>
                    <span>{s.fecha}</span>
                    <span>{s.motivo}</span>
                    <small>En revisión</small>
                  </article>
                ))}
              </div>
            ) : (
              <Vacio
                texto={
                  vista === "Reportes"
                    ? "No hay solicitudes para reportar"
                    : tab === "Mis permisos"
                      ? "No se encontraron permisos aprobados"
                      : "No se encontraron solicitudes en proceso"
                }
              />
            )}
          </div>
        </section>
      </main>
      {panel && (
        <dialog
          open
          onKeyDown={(e) => {
            if (e.key === "Escape") mostrar("");
          }}
          aria-label={panel}
        >
          <div className="modal">
            <h2>{panel}</h2>
            {panel === "Agregar solicitud" ? (
              <form onSubmit={agregar}>
                <label>
                  Tipo
                  <select name="tipo">
                    <option>Permiso personal</option>
                    <option>Vacaciones</option>
                    <option>Descanso médico</option>
                  </select>
                </label>
                <label>
                  Fecha
                  <input name="fecha" type="date" required />
                </label>
                <label>
                  Motivo
                  <textarea name="motivo" required />
                </label>
                <button className="primario">Guardar solicitud</button>
              </form>
            ) : panel === "Configuración" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  nombrar(
                    String(
                      new FormData(e.currentTarget).get("nombre"),
                    ).trim() || nombre,
                  );
                  mostrar("");
                }}
              >
                <label>
                  Nombre visible
                  <input name="nombre" defaultValue={nombre} required />
                </label>
                <button className="primario">Guardar</button>
              </form>
            ) : panel === "Notas" ? (
              <label>
                Nota de esta sesión
                <textarea
                  value={nota}
                  onChange={(e) => anotar(e.target.value)}
                />
              </label>
            ) : panel === "Salir" ? (
              <button
                className="primario"
                onClick={() => {
                  mostrar("");
                  entrar(false);
                }}
              >
                Salir del portal
              </button>
            ) : (
              <p>
                {panel === "Cambio de clave"
                  ? "El cambio de clave estará disponible cuando conectes tu backend."
                  : panel === "Notificaciones"
                    ? "No tienes notificaciones."
                    : nombre + " · Colaborador"}
              </p>
            )}
            <button autoFocus onClick={() => mostrar("")}>
              Cerrar
            </button>
          </div>
        </dialog>
      )}
    </div>
  );
}
