// Choisir le point d'intérêt d'une photo : on clique sur le visage, le site cadre autour.
// Aperçu des trois formats utilisés sur le site (carte d'étape 16:8, liste 16:9, fiche 3:2).
import { useRef } from "react";

interface Props {
  src: string;
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
}

export function FocusPicker({ src, x, y, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const pick = (e: React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const nx = Math.round(((e.clientX - r.left) / r.width) * 100);
    const ny = Math.round(((e.clientY - r.top) / r.height) * 100);
    onChange(Math.min(100, Math.max(0, nx)), Math.min(100, Math.max(0, ny)));
  };
  const pos = `${x}% ${y}%`;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Cliquez sur le visage : le site gardera ce point dans le cadre, quel que soit le format.</p>
      <div ref={ref} onClick={pick} className="relative cursor-crosshair overflow-hidden rounded-md border">
        <img src={src} alt="" className="block w-full select-none" draggable={false} />
        <span
          className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_2px_rgba(122,60,240,.9)]"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Carte d'étape", "16 / 8"],
          ["Liste", "16 / 9"],
          ["Fiche", "3 / 2"],
        ].map(([label, ratio]) => (
          <figure key={label} className="space-y-1">
            <img src={src} alt="" className="w-full rounded object-cover" style={{ aspectRatio: ratio, objectPosition: pos }} />
            <figcaption className="text-xs text-muted-foreground">{label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
