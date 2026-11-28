import Link from "next/link";

export default function NotFound() {
  return (
    <section className="w-full min-h-[70vh] px-margin-mobile md:px-margin flex flex-col items-center justify-center text-center gap-space-md">
      <span className="font-label-caps uppercase tracking-[0.28em] text-secondary">
        ERROR 404 · ARCHIVO NO ENCONTRADO
      </span>
      <h1 className="font-display-editorial uppercase text-on-surface">
        SERIE NO DISPONIBLE
      </h1>
      <p className="font-body-lg text-on-surface-variant max-w-md">
        El álbum o recurso solicitado no existe o se encuentra archivado fuera
        de circulación pública.
      </p>
      <Link
        href="/"
        className="mt-2 bg-primary text-on-primary hover:bg-secondary hover:text-on-secondary transition-colors px-space-md py-4 font-label-caps uppercase tracking-widest"
      >
        Volver al Portfolio Oficial
      </Link>
    </section>
  );
}
