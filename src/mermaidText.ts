/**
 * A mermaid diagram as readable lines («Bloque muy grande — 10 páginas → el vector promedia → Se diluye»):
 * what the page shows before the drawing is ready, if it cannot be drawn, and what search engines read.
 * Handles the two kinds the lessons use: flowchart and sequenceDiagram.
 */
const clean = (s: string) =>
  s.replace(/<br\s*\/?>/gi, " — ").replace(/^["']|["']$/g, "").replace(/\s+/g, " ").trim();

const SHAPE = /^([A-Za-z_][\w-]*)\s*(\(\[|\[\(|\[\[|\(\(|\{\{|\[\/|\[\\|\[|\(|\{|>)\s*"?([\s\S]*?)"?\s*(\]\)|\)\]|\]\]|\)\)|\}\}|\/\]|\\\]|\]|\)|\})\s*$/;
const ARROW = /\s*(?:<?-->|<?==>|<?-\.->|---|-\.-|===|--o|--x)\s*(?:\|\s*"?([^|]*?)"?\s*\|)?\s*/;

function flowchart(lines: string[]): string[] {
  const label = new Map<string, string>();
  const nodeText = (raw: string) =>
    raw.split(/\s*&\s*/).map((part) => {
      const p = part.trim().replace(/:::\w+$/, "");
      const m = SHAPE.exec(p);
      if (m) { const t = clean(m[3]); label.set(m[1], t); return t; }
      return label.get(p) ?? clean(p);
    }).join(" y ");
  // First pass: every node's label, wherever it is defined.
  for (const l of lines) for (const part of l.split(ARROW)) if (part) for (const p of part.split(/\s*&\s*/)) {
    const m = SHAPE.exec(p.trim().replace(/:::\w+$/, ""));
    if (m) label.set(m[1], clean(m[3]));
  }
  const out: string[] = [];
  const alone: string[] = []; // nodes declared on their own line
  for (const l of lines) {
    if (/^(flowchart|graph|classDef|class |style |linkStyle|click |direction )/.test(l)) continue;
    const sub = /^subgraph\s+(?:\w+\s*)?\[?"?([^"\]]*)"?\]?/.exec(l);
    if (sub) { out.push(`${clean(sub[1])}:`); continue; }
    if (l === "end") continue;
    const parts = l.split(ARROW); // node, edge label, node, edge label, node…
    let text = nodeText(parts[0]);
    for (let i = 1; i < parts.length; i += 2) {
      const edge = parts[i] ? ` → ${clean(parts[i])} →` : " →";
      text += `${edge} ${nodeText(parts[i + 1] ?? "")}`;
    }
    if (parts.length === 1) alone.push(text);
    if (text) out.push(text);
  }
  // A node declared alone and then used in an arrow is said once, in the arrow.
  const inArrows = out.filter((t) => t.includes(" → "));
  return out.filter((t) => !alone.includes(t) || !inArrows.some((a) => a.includes(t)));
}

function sequence(lines: string[]): string[] {
  const who = new Map<string, string>();
  for (const l of lines) {
    const m = /^(?:participant|actor)\s+(\S+)(?:\s+as\s+(.+))?$/.exec(l);
    if (m) who.set(m[1], clean(m[2] ?? m[1]));
  }
  const name = (id: string) => who.get(id.trim()) ?? clean(id);
  const out: string[] = [];
  for (const l of lines) {
    if (/^(sequenceDiagram|participant|actor|autonumber|activate|deactivate|end$|box|rect)/.test(l)) continue;
    let m = /^([^-\s>]+)\s*(?:-{1,2}>>|-{1,2}>|-{1,2}x|-{1,2}\))[+-]?\s*([^:]+?)\s*:\s*(.*)$/.exec(l);
    if (m) { out.push(`${name(m[1])} → ${name(m[2])}: ${clean(m[3])}`); continue; }
    m = /^Note\s+(?:over|left of|right of)\s+[^:]+:\s*(.*)$/i.exec(l);
    if (m) { out.push(`Nota: ${clean(m[1])}`); continue; }
    m = /^(loop|alt|else|opt|par|and|critical|break)\b\s*(.*)$/.exec(l);
    if (m) {
      const k = { loop: "Repite", alt: "Si", else: "Si no", opt: "Opcional", par: "En paralelo", and: "Y", critical: "Crítico", break: "Corta" }[m[1]]!;
      out.push(m[2] ? `${k}: ${clean(m[2])}` : `${k}:`);
    }
  }
  return out;
}

export function mermaidToText(code: string): string[] {
  const lines = code.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("%%"));
  return /^sequenceDiagram/.test(lines[0] ?? "") ? sequence(lines) : flowchart(lines);
}
