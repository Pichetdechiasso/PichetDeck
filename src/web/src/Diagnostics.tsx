import { useEffect, useState } from "react";
import type { State } from "./model";
export function Diagnostics({ s }: { s: State }) {
  const [lines, set] = useState<string[]>([]);
  useEffect(() => {
    let last = performance.now(),
      cpu = -1,
      frames = 0,
      raf = 0,
      done = false,
      busy = false;
    function count() {
      frames++;
      raf = requestAnimationFrame(count);
    }
    count();
    async function sample() {
      if (busy || document.hidden) return;
      busy = true;
      try {
        const start = performance.now(),
          r = await fetch("/admin/metrics"),
          m = await r.json(),
          now = performance.now(),
          dt = now - last;
        if (!done)
          set([
            "Aller-retour HTTP local · " + (now - start).toFixed(1) + " ms",
            "Éditeur · " + ((frames * 1000) / dt).toFixed(0) + " FPS",
            "Mémoire du serveur · " + (m.memory / 1048576).toFixed(1) + " Mio",
            "CPU du serveur · " +
              (cpu < 0
                ? "…"
                : (((m.cpu - cpu) * 100) / dt / m.cores).toFixed(2) + " %"),
            "Appareils · " + m.clients,
          ]);
        frames = 0;
        last = now;
        cpu = m.cpu;
      } catch {
        if (!done) set(["Serveur indisponible"]);
      } finally {
        busy = false;
      }
    }
    const timer = setInterval(sample, 1000);
    return () => {
      done = true;
      cancelAnimationFrame(raf);
      clearInterval(timer);
    };
  }, []);
  return (
    <section>
      <h3>Diagnostic local</h3>
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      <p>Mix virtuel · {s.route ? "Actif" : "Inactif"}</p>
      <p>Retour audio · {s.route?.local ? "Activé" : "Désactivé"}</p>
      <p>
        OBS · {s.obs?.status ?? "Hors ligne"} {s.obs?.scene}
      </p>
      <small>
        Mesures sur le PC pendant l’ouverture de ce panneau. Utilisez le widget
        Ping pour mesurer la liaison du téléphone.
      </small>
    </section>
  );
}
