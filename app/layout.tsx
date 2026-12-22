import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { leerTema } from "@/lib/tema.ts";
import { MenuAjustes } from "./_componentes/MenuAjustes.tsx";
import { Navegacion } from "./_componentes/Navegacion.tsx";
import "./globals.css";

// opsz: a tamaño de cartel las cifras usan el corte de alto contraste de la letra.
const fuenteTitulo = Fraunces({
  variable: "--fuente-titulo",
  subsets: ["latin"],
  axes: ["opsz"],
});

const fuenteTexto = IBM_Plex_Sans({
  variable: "--fuente-texto",
  subsets: ["latin"],
});

const fuenteDatos = IBM_Plex_Mono({
  variable: "--fuente-datos",
  weight: ["400", "500"],
  subsets: ["latin"],
});

// Todas las páginas dependen de la sesión y de datos al momento: no hay nada
// que prerenderizar, así que se permite que rendericen bloqueando en el servidor.
export const instant = false;

export const metadata: Metadata = {
  title: "Finanzas",
  description: "Control de finanzas personales",
  robots: { index: false, follow: false },
};

// Sin esto env(safe-area-inset-bottom) vale 0 y el menú taparía la barra del iPhone.
export const viewport: Viewport = { viewportFit: "cover" };

// El tema se lee en el servidor y va en el HTML: así no hay parpadeo al cargar.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const tema = await leerTema();

  return (
    <html
      lang="es"
      data-tema={tema === "auto" ? undefined : tema}
      className={`${fuenteTitulo.variable} ${fuenteTexto.variable} ${fuenteDatos.variable}`}
    >
      <body>
        <Navegacion ajustes={<MenuAjustes tema={tema} />} />
        {children}
      </body>
    </html>
  );
}
