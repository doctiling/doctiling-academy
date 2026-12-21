import { getLesson } from "../content";
import { useProgress } from "../progress";

/** A save that failed is said out loud: the screen already went back to what is stored; the person can retry. */
export function SaveErrorToast() {
  const { saveError, retry, dismissError } = useProgress();
  if (!saveError) return null;
  const title = getLesson(saveError.id)?.title ?? saveError.id;
  return (
    <div role="alert" className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-2xl border border-alert bg-card px-5 py-3 text-sm shadow-xl">
      <span>No se pudo guardar tu avance en «{title}».</span>
      <button type="button" onClick={retry} className="rounded-full bg-primary px-3 py-1 font-medium text-primary-ink">Reintentar</button>
      <button type="button" onClick={dismissError} aria-label="Cerrar aviso" className="text-muted-ink hover:text-ink">✕</button>
    </div>
  );
}
