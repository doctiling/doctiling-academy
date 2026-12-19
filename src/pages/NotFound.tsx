import { Link } from "react-router";

export function NotFound() {
  return (
    <section className="mx-auto max-w-2xl px-5 py-28 text-center">
      <p className="font-display text-6xl text-primary">404</p>
      <h1 className="mt-4 font-display text-3xl font-semibold">Esta página no está en ninguna ruta</h1>
      <p className="mt-3 text-muted-ink">Puede que la lección haya cambiado de nombre.</p>
      <Link to="/#rutas" className="mt-8 inline-block rounded-full bg-primary px-6 py-3 font-medium text-primary-ink">Ver las rutas</Link>
    </section>
  );
}
