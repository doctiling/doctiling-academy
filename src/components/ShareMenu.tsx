import { useEffect, useRef, useState } from "react";

/** «Compartir»: native share sheet when the device has one, plus direct links (they only open the network's own
 *  share page; nothing is sent from here) and copy link. */
export function ShareMenu({ url, title, text, compact }: { url: string; title: string; text: string; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const canNative = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const u = encodeURIComponent(url);
  const t = encodeURIComponent(`${title} — ${text}`);
  const links: [string, string][] = [
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["X", `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${u}`],
    ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["Correo", `mailto:?subject=${encodeURIComponent(title)}&body=${t}%0A%0A${u}`],
  ];
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ }
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2 rounded-full border border-line text-sm transition hover:border-primary hover:text-ink ${compact ? "px-3 py-1.5" : "px-4 py-2"}`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
        </svg>
        Compartir
      </button>
      {open && (
        <div role="menu" aria-label="Compartir" className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-card py-1 shadow-xl">
          {canNative && (
            <button role="menuitem" type="button" className="block w-full px-4 py-2 text-left text-sm hover:bg-muted" onClick={() => { setOpen(false); navigator.share({ title, text, url }).catch(() => {}); }}>
              Compartir desde el dispositivo…
            </button>
          )}
          <button role="menuitem" type="button" className="block w-full px-4 py-2 text-left text-sm hover:bg-muted" onClick={copy}>
            {copied ? "✓ Enlace copiado" : "Copiar enlace"}
          </button>
          <div className="my-1 border-t border-line" />
          {links.map(([name, href]) => (
            <a key={name} role="menuitem" href={href} target="_blank" rel="noopener noreferrer" className="block px-4 py-2 text-sm hover:bg-muted" onClick={() => setOpen(false)}>
              {name}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
