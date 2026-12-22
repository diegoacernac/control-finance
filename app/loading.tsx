import estilos from "./loading.module.css";

// Se muestra al instante al cambiar de sección mientras el servidor trae los
// datos; el menú vive en el layout y no desaparece.
export default function Cargando() {
  return (
    <div className={estilos.contenedor} role="status" aria-live="polite">
      <p className={estilos.texto}>Cargando…</p>
      <div className={estilos.barra} aria-hidden="true" />
    </div>
  );
}
