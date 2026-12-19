import { useState } from "react";
import type { Quiz } from "../content";

export function QuizCard({ quiz }: { quiz: Quiz }) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === quiz.answer;
  return (
    <section className="rounded-2xl border border-line bg-card p-6" aria-labelledby="repaso">
      <h2 id="repaso" className="text-xs font-medium uppercase tracking-wider text-primary">Repaso</h2>
      <p className="mt-2 font-display text-xl">{quiz.question}</p>
      <div className="mt-4 grid gap-2" role="group" aria-label="Opciones">
        {quiz.options.map((o, i) => {
          const isAnswer = i === quiz.answer;
          const mark = answered && (isAnswer ? "border-primary bg-primary/15" : i === picked ? "border-alert bg-alert/15" : "opacity-60");
          return (
            <button
              key={i}
              type="button"
              disabled={answered}
              onClick={() => setPicked(i)}
              className={`rounded-xl border border-line px-4 py-3 text-left text-sm transition hover:border-primary disabled:cursor-default ${mark || ""}`}
            >
              {o}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-4 text-sm" role="status">
          <p className={`font-semibold ${right ? "text-primary" : "text-alert"}`}>{right ? "¡Correcto!" : "No exactamente."}</p>
          <p className="mt-1 text-muted-ink">{quiz.explanation}</p>
          <button type="button" className="mt-3 text-xs text-muted-ink underline hover:text-ink" onClick={() => setPicked(null)}>Intentar de nuevo</button>
        </div>
      )}
    </section>
  );
}
