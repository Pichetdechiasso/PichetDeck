import { Pages, LiveStats, swipeStart } from "./Pages";
import { Activity } from "lucide-react";
import { meters } from "./Meters";
import { useAdaptiveMotion } from "./Video";
import { SwipeTip } from "./SwipeTip";
import { expandDeck } from "./Touch";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "./style.css";
import "./free.css";
import "./studio.css";
import "./settings.css";
import "./console.css";
import "./industrial.css";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Hand, Maximize, Sun, RefreshCw, X, Smartphone } from "lucide-react";
import { post, warn, type State } from "./model";

import { Editor } from "./Editor";
export function Logo() {
  return (
    <div className="logo">
      <svg width="32" height="32" viewBox="0 0 32 32">
        <path
          fill="#ff6321"
          d="M1 3H23Q34 3 30 14L27 20Q25 23 19 23H12L9 30H1L8 15H20L22 11H1Z"
        />
        <path fill="#fff" d="M16 26H25L23 30H14Z" />
      </svg>
      PICHET <em>DECK</em>
    </div>
  );
}
function Pair({ s, close }: { s: State; close: () => void }) {
  const [info, set] = useState<{ urls: string[]; outputs: string[] }>({
    urls: [],
    outputs: [],
  });
  const [qr, show] = useState<{ link: string; image: string; until: string }>();
  function code(url: string) {
    post("/admin/code?url=" + encodeURIComponent(url))
      .then(show)
      .catch(() => warn("Adresse indisponible"));
  }
  useEffect(() => {
    fetch("/admin/info")
      .then((r) => r.json())
      .then((x) => {
        set(x);
        if (x.urls.length) code(x.urls[0]);
      });
  }, []);
  return (
    <div className="shade">
      <section className="modal">
        <button className="close" onClick={close}>
          <X />
        </button>
        <Logo />
        <h2>Connecter un appareil</h2>
        {s.pending ? (
          <>
            <p>Autoriser « {s.pending.name} » à contrôler le PC ?</p>
            {[true, false].map((allow) => (
              <button
                key={String(allow)}
                className={allow ? "orange" : ""}
                onClick={() =>
                  post("/admin/decide", { id: s.pending?.id, allow })
                    .then(() => {
                      if (allow) close();
                      else if (info.urls[0]) code(info.urls[0]);
                    })
                    .catch(() => warn("Demande expirée"))
                }
              >
                {allow ? "Autoriser" : "Refuser"}
              </button>
            ))}
          </>
        ) : qr ? (
          <>
            <div className="row">
              <select
                aria-label="Adresse locale"
                value={qr.link.split("/#")[0]}
                onChange={(e) => code(e.target.value)}
              >
                {info.urls.map((u) => (
                  <option key={u}>{u}</option>
                ))}
              </select>
              <button
                title="Nouveau code"
                onClick={() => code(qr.link.split("/#")[0])}
              >
                <RefreshCw />
              </button>
            </div>
            <img width="184" src={qr.image} />
            <p>
              Scannez sur le même réseau avant{" "}
              {new Date(qr.until).toLocaleTimeString("fr")}.{" "}
              {qr.link.startsWith("https:")
                ? "HTTPS local."
                : "Connexion HTTP non chiffrée. Utilisez un réseau de confiance."}
            </p>
            <input
              aria-label="Lien manuel"
              readOnly
              value={qr.link}
              onFocus={(e) => e.target.select()}
            />
          </>
        ) : (
          <p>Recherche du réseau local… Vérifiez votre connexion.</p>
        )}
        <h3>Appareils autorisés</h3>
        {s.devices.map((d) => (
          <div key={d.id} className="row">
            <Smartphone />
            {d.name} · {d.online ? "En ligne" : "Absent"}
            <button
              onClick={() =>
                confirm("Révoquer cet appareil ?") &&
                post("/admin/revoke?id=" + d.id)
              }
            >
              Révoquer
            </button>
          </div>
        ))}
      </section>
    </div>
  );
}
function Guest({ waiting }: { waiting: boolean }) {
  const [name, set] = useState("Mon téléphone");
  const code = location.hash.slice(1);
  return (
    <div className="shade">
      <section className="modal pairing">
        <Logo />
        <h2>
          {waiting
            ? "Autorisez sur le PC"
            : code
              ? "Associer cet appareil"
              : "Scannez le QR code du PC"}
        </h2>
        {!waiting && code && (
          <>
            <label>
              Nom affiché sur le PC
              <input
                value={name}
                onChange={(e) => set(e.target.value)}
                maxLength={48}
              />
            </label>
            <button
              disabled={!name.trim()}
              className="orange"
              onClick={() =>
                (expandDeck(), post("/pair", { name, code }))
                  .then(() => {
                    history.replaceState(null, "", "/");
                    window.dispatchEvent(new Event("paired"));
                  })
                  .catch(() =>
                    warn("Code invalide ou expiré. Régénérez-le sur le PC."),
                  )
              }
            >
              Demander l’accès
            </button>
          </>
        )}
      </section>
    </div>
  );
}
function Remote({ s }: { s: State }) {
  useAdaptiveMotion();
  const d = s.deck!,
    pages = d.profiles[d.active].pages;
  const [index, set] = useState(d.page),
    [awake, change] = useState(false);
  const page = pages[index] ?? pages[d.page];
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    if (awake)
      navigator.wakeLock
        .request("screen")
        .then((x) => {
          lock = x;
          x.onrelease = () => change(false);
        })
        .catch(() => change(false));
    return () => {
      lock?.release();
    };
  }, [awake]);
  const origin = useRef<React.Touch | null>(null),
    block = useRef(0);
  const [replay, tutorial] = useState(0);
  const [tools, show] = useState(false);
  const [stats, diagnose] = useState(false);
  function checkSwipe(e: React.TouchEvent) {
    const a = origin.current,
      b = e.changedTouches[0];
    if (!a || !b || e.touches.length > 1 || pages.length < 2) return;
    const x = b.clientX - a.clientX,
      y = b.clientY - a.clientY;
    if (
      Math.abs(x) > Math.min(150, Math.max(68, innerWidth * 0.18)) &&
      Math.abs(x) > 1.7 * Math.abs(y)
    ) {
      origin.current = null;
      block.current = Date.now() + 140;
      turn(x < 0 ? 1 : -1);
    }
  }
  function turn(delta: number) {
    swipeStart();
    set((pages.indexOf(page) + delta + pages.length) % pages.length);
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input,select"))
        return;
      if (e.key === "ArrowLeft") turn(-1);
      if (e.key === "ArrowRight") turn(1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div
      className="remote"
      onTouchStartCapture={(e) => {
        origin.current =
          e.touches.length === 1 &&
          !(e.target as HTMLElement).closest(
            'input,select,.ring,.upright,[data-hold="true"]',
          )
            ? e.touches[0]
            : null;
      }}
      onTouchMoveCapture={checkSwipe}
      onTouchCancelCapture={() => {
        origin.current = null;
      }}
      onTouchEndCapture={(e) => {
        checkSwipe(e);
        origin.current = null;
      }}
      onClickCapture={(e) => {
        if (
          Date.now() < block.current &&
          (e.nativeEvent as MouseEvent).detail > 0
        ) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      {stats && <LiveStats />}
      {pages.length > 1 && (
        <SwipeTip page={pages.indexOf(page)} replay={replay} />
      )}
      {
        <div className="quick">
          <button aria-label="Options d’affichage" onClick={() => show(!tools)}>
            <span className="led" />
          </button>
          {tools && (
            <>
              <button
                aria-label="Mesures en direct"
                aria-pressed={stats}
                onClick={() => diagnose(!stats)}
              >
                <Activity />
              </button>
              {pages.length > 1 && (
                <button
                  aria-label="Revoir le tutoriel"
                  onClick={() => {
                    tutorial((x) => x + 1);
                    show(false);
                  }}
                >
                  <Hand />
                </button>
              )}
              {navigator.wakeLock && (
                <button
                  aria-label="Garder allumé"
                  className={awake ? "active" : ""}
                  onClick={() => change(!awake)}
                >
                  <Sun />
                </button>
              )}
              {document.fullscreenEnabled && (
                <button
                  aria-label="Plein écran"
                  onClick={() =>
                    document.fullscreenElement
                      ? document.exitFullscreen()
                      : document.documentElement.requestFullscreen()
                  }
                >
                  <Maximize />
                </button>
              )}
            </>
          )}
        </div>
      }
      <Pages
        pages={pages}
        index={pages.indexOf(page)}
        s={s}
        go={(target) => {
          if (pages[target] && target !== pages.indexOf(page)) {
            swipeStart();
            set(target);
          }
        }}
      />
    </div>
  );
}
function App() {
  const [s, set] = useState<State>({
    role: "",
    deck: undefined,
    clips: [],
    devices: [],
    progress: {},
    mix: 80,
    output: -1,
  });
  const [online, status] = useState(false),
    [modal, show] = useState(false),
    [message, notify] = useState("");
  useEffect(() => {
    let t = 0;
    window.addEventListener("notice", (e) => {
      notify((e as CustomEvent).detail);
      clearTimeout(t);
      t = window.setTimeout(() => notify(""), 3600);
    });
    let pending: Partial<State> = {},
      frame = 0,
      retry = 250;
    function flush() {
      frame = 0;
      const patch = pending;
      pending = {};
      set((old) => ({ ...old, ...patch }));
    }
    let active: WebSocket;
    window.addEventListener("paired", () => active?.close());
    function connect() {
      const ws = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/live",
      );
      active = ws;
      ws.onmessage = (e) => {
        const data = JSON.parse(e.data);
        if (data.meters) {
          meters(data.meters);
          return;
        }
        if (data.serverTime) data.offset = data.serverTime - Date.now();
        if (data.pending) show(true);
        Object.assign(pending, data);
        if (!frame) frame = requestAnimationFrame(flush);
        retry = 250;
        status(true);
      };
      ws.onclose = () => {
        set((old) => ({
          ...old,
          listening: false,
          banners: [],
          sharing: null,
        }));
        status(false);
        cancelAnimationFrame(frame);
        frame = 0;
        pending = {};
        setTimeout(connect, retry);
        retry = Math.min(2500, retry * 2);
      };
    }
    connect();
  }, []);
  return (
    <>
      {s.role === "editor" && s.deck !== undefined ? (
        <>
          <Editor s={s} open={() => show(true)} />
          {modal && <Pair s={s} close={() => show(false)} />}
        </>
      ) : s.role === "remote" && s.deck ? (
        <>
          <Remote s={s} key={s.deck.active + "-" + s.deck.page} />
        </>
      ) : s.role === "guest" || s.role === "waiting" ? (
        <Guest waiting={s.role === "waiting"} />
      ) : (
        <Logo />
      )}
      {!online && <div className="shade">Connexion au PC…</div>}
      {message && <div className="toast">{message}</div>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
