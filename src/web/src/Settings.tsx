import { Diagnostics } from "./Diagnostics";
import { Activity } from "lucide-react";
import { ObsSettings } from "./Obs";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  Circle,
  X,
  SlidersHorizontal,
  Mic,
  AudioLines,
  Download,
  ListChecks,
  Volume2,
  RefreshCw,
  QrCode,
} from "lucide-react";
import { post, warn, type Preferences, type State } from "./model";
import type { Endpoint } from "./Studio";

type Release = {
  current: string;
  latest: string;
  digest: string;
  available: boolean;
  notes: string;
};
const pages = [
  "Vérifications",
  "Général",
  "Audio",
  "Micro virtuel",
  "Mises à jour",
  "Avancé",
];
const glyphs = [
  ListChecks,
  SlidersHorizontal,
  AudioLines,
  Mic,
  Download,
  Activity,
];
type Change = (patch: Partial<Preferences>) => Promise<boolean>;
function Toggle({
  title,
  checked,
  change,
}: {
  title: string;
  checked: boolean;
  change: (v: boolean) => void;
}) {
  return (
    <label className="pref-switch">
      {title}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.target.checked)}
      />
    </label>
  );
}
function Device({
  label,
  devices,
  value,
  change,
  empty,
  disabled,
}: {
  label: string;
  devices: Endpoint[];
  value: string;
  change: (v: string) => void;
  empty?: string;
  disabled?: boolean;
}) {
  return (
    <label>
      {label}
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option disabled={!empty} value="">
          {empty ?? "Choisir…"}
        </option>
        {value && !devices.some((d) => d.id === value) && (
          <option value={value} disabled>
            Périphérique déconnecté
          </option>
        )}
        {devices.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name}
          </option>
        ))}
      </select>
    </label>
  );
}
function Audio({ s, outputs }: { s: State; outputs: string[] }) {
  const devices = s.audio?.devices ?? [],
    physical = devices.filter((d) => !d.pichet);
  const [mic, pick] = useState(s.settings?.source || s.route?.mic || ""),
    [out, sink] = useState("");
  const [busy, wait] = useState(false);
  async function monitor() {
    if (
      !s.monitor &&
      !confirm(
        "Écouter le micro à 15 % ? Utilisez un casque pour éviter le larsen.",
      )
    )
      return;
    wait(true);
    try {
      await post("/admin/monitor", {
        mic: s.monitor ? "" : mic,
        destination: s.monitor ? "" : out,
        local: false,
      });
    } catch {
      warn("Vérifiez les périphériques et les autorisations du micro.");
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <p>
        Les choix Windows modifient les périphériques par défaut du PC et des
        communications.
      </p>
      {[true, false].map((input) => (
        <Device
          key={String(input)}
          label={input ? "Entrée Windows" : "Sortie Windows"}
          devices={devices.filter((d) => d.input === input)}
          value={devices.find((d) => d.input === input && d.selected)?.id ?? ""}
          change={(id) =>
            post(
              "/admin/devices?input=" + input + "&id=" + encodeURIComponent(id),
            ).catch(() => warn("Périphérique inaccessible"))
          }
        />
      ))}
      <label>
        Sortie de la soundboard
        <select
          value={s.output}
          onChange={(e) =>
            post("/admin/output?id=" + e.target.value).catch(() =>
              warn("Sortie indisponible"),
            )
          }
        >
          <option value="-1">Par défaut</option>
          {outputs.map((n, i) => (
            <option key={i} value={i}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <h3>Retour micro · {s.monitor ? "actif" : "arrêté"}</h3>
      {s.monitor ? (
        <label>
          Volume du retour · {s.monitor.volume} %
          <input
            type="range"
            min="0"
            max="100"
            defaultValue={s.monitor.volume}
            onChange={(e) =>
              post("/admin/feedback?value=" + e.target.value).catch(() =>
                warn("Retour indisponible"),
              )
            }
          />
        </label>
      ) : (
        <>
          <Device
            label="Micro à écouter"
            value={mic}
            devices={physical.filter((d) => d.input)}
            change={pick}
          />
          <Device
            label="Casque"
            value={out}
            devices={physical.filter((d) => !d.input)}
            change={sink}
          />
        </>
      )}
      <button
        className={s.monitor ? "danger" : "orange"}
        disabled={busy || (!s.monitor && (!mic || !out))}
        onClick={monitor}
      >
        {s.monitor ? "Arrêter le retour" : "Activer le retour"}
      </button>
      <p>
        Le retour reste local. Il s’arrête à la fermeture du dernier éditeur.
      </p>
    </>
  );
}
function Virtual({
  s,
  prefs,
  save,
}: {
  s: State;
  prefs: Preferences;
  save: Change;
}) {
  const devices = s.audio?.devices ?? [],
    render = devices.find((d) => d.pichet && !d.input),
    capture = devices.find((d) => d.pichet && d.input);
  return (
    <>
      <Toggle
        title="Activer le micro virtuel automatiquement"
        checked={prefs.virtualMic}
        change={(v) => save({ virtualMic: v })}
      />
      <div className="driver-status" data-on={!!s.route}>
        {[
          render?.name ?? "Sortie vers le mix",
          capture?.name ?? "Micro virtuel",
        ].map((n, i) => (
          <div className="row" key={n}>
            <AudioLines />
            {n}
            <span className="push" />
            <small>{(i ? capture : render) ? "Détecté" : "Absent"}</small>
          </div>
        ))}
      </div>
      <p className="routingInfo">
        {!render || !capture ? (
          <>
            Installez{" "}
            <a
              href="https://vb-audio.com/Cable/"
              target="_blank"
              rel="noreferrer"
            >
              VB-CABLE de VB-Audio
            </a>{" "}
            séparément, puis redémarrez Windows. Gardez votre casque comme
            sortie Windows.
          </>
        ) : s.route ? (
          `Mix actif · Dans Discord, sélectionnez ${capture.name} comme entrée. ${prefs.source ? "Voix et sons" : "Sons seuls · Choisissez votre micro ci-dessous pour ajouter votre voix."}`
        ) : (
          "Mix arrêté"
        )}
      </p>
      {s.route && (
        <div className="routeMeter">
          <b>{s.route.mic ? "Voix + sons" : "Sons seuls"}</b>
          <span>→</span>
          <strong>{capture?.name || "Micro virtuel"}</strong>
        </div>
      )}
      <Device
        label="Voix ajoutée au mix"
        value={prefs.source}
        empty="Pads seuls"
        devices={devices.filter((d) => d.input && !d.pichet)}
        change={(source) => {
          if (
            !source ||
            confirm(
              "Mémoriser ce micro et transmettre votre voix au périphérique virtuel quand le mix est activé, y compris au démarrage ?",
            )
          )
            save({ source });
        }}
      />
      <Toggle
        title="Retour des sons sur la sortie locale"
        checked={prefs.localPads}
        change={(localPads) => save({ localPads })}
      />
      {prefs.localPads && (
        <>
          <label>
            Volume du retour · {prefs.padReturn}%
            <input
              type="range"
              aria-label="Volume du retour des sons"
              key={prefs.padReturn}
              defaultValue={prefs.padReturn}
              onPointerUp={(e) => save({ padReturn: +e.currentTarget.value })}
              onKeyUp={(e) => save({ padReturn: +e.currentTarget.value })}
            />
          </label>
          <Toggle
            title="Couper le retour des sons"
            checked={prefs.padMuted}
            change={(padMuted) => save({ padMuted })}
          />
        </>
      )}
      {render && capture && prefs.virtualMic && !s.route && (
        <button
          onClick={() =>
            post("/admin/route", {
              destination: render.id,
              mic: prefs.source,
              local: prefs.localPads,
            }).catch(() => warn("Mix indisponible"))
          }
        >
          Réessayer
        </button>
      )}
      <p>
        Le mode Pads seuls n’ouvre pas le micro physique. Fermer le dernier
        éditeur arrête le mix.
      </p>
    </>
  );
}
export function SettingsHost({ s, pair }: { s: State; pair: () => void }) {
  const [page, go] = useState(""),
    [info, setInfo] = useState<{
      urls: string[];
      outputs: string[];
      tls?: boolean;
      expires?: string;
    }>({
      urls: [],
      outputs: [],
    });
  const [pending, offer] = useState<Release>(),
    [message, say] = useState(""),
    [busy, wait] = useState(false);
  const [tone, test] = useState(""),
    [heard, hear] = useState(false),
    [saving, lock] = useState(false);
  const initialized = useRef(false),
    prefs = s.settings;
  async function check(startup = false) {
    wait(true);
    say("Vérification sur GitHub…");
    try {
      const r: Release = await post("/admin/version");
      if (r.available) {
        offer(r);
        say("Version " + r.latest + " disponible");
      } else say("À jour · " + r.current);
    } catch {
      say(
        startup
          ? "Vérification automatique indisponible"
          : "GitHub indisponible. Vérifiez la connexion puis réessayez.",
      );
    } finally {
      wait(false);
    }
  }
  async function install(r: Release) {
    wait(true);
    say("Téléchargement et vérification de l’installateur…");
    try {
      await post(
        "/admin/update?version=" +
          encodeURIComponent(r.latest) +
          "&digest=" +
          encodeURIComponent(r.digest),
      );
      say("Ouverture de l’installateur…");
    } catch {
      wait(false);
      say("Installation interrompue. Vérifiez à nouveau la version.");
      offer(undefined);
      go("Mises à jour");
    }
  }
  useEffect(() => {
    const listener = (e: Event) => go((e as CustomEvent).detail);
    window.addEventListener("settings", listener);
    return () => window.removeEventListener("settings", listener);
  }, []);
  useEffect(() => {
    if (!prefs || initialized.current) return;
    initialized.current = true;
    if (!prefs.configured) go(pages[0]);
    if (prefs.checkUpdates) check(true);
  }, [prefs]);
  useEffect(() => {
    if (page)
      fetch("/admin/info")
        .then((r) => r.json())
        .then(setInfo)
        .catch(() => warn("Serveur indisponible"));
  }, [page]);
  if (!prefs) return null;
  const save: Change = async (patch) => {
    if (saving) return false;
    lock(true);
    try {
      await post("/admin/preferences", patch);
      return true;
    } catch {
      warn("Réglage non enregistré");
      return false;
    } finally {
      lock(false);
    }
  };
  const devices = s.audio?.devices ?? [];
  const checks: [string, boolean, string][] = [
    ["Serveur local", true, "Connecté"],
    ["Configuration enregistrée", !!s.deck, "Enregistrement…"],
    [
      "Réseau Wi-Fi / Ethernet",
      !!info.urls.length,
      info.urls.length
        ? "Adresse locale détectée"
        : info.tls
          ? "Certificat incompatible avec l’adresse"
          : "Aucune IPv4 privée",
    ],
    [
      "Sortie audio",
      devices.some((d) => !d.input && d.selected),
      s.audio ? "Aucune sortie par défaut" : "Détection…",
    ],
    [
      "Entrée micro",
      devices.some((d) => d.input && d.selected && !d.pichet),
      s.audio ? "Vérifier l’entrée par défaut" : "Détection…",
    ],
    [
      "Micro virtuel",
      !!s.route,
      !prefs.virtualMic
        ? "Désactivé"
        : s.route
          ? "Mix actif"
          : "Pilote ou source absent",
    ],
    ["Téléphone", s.devices.some((d) => d.online), "À associer"],
    ["Son de test", heard, tone || "À tester"],
    ["Retour casque", !!s.monitor, "Facultatif · Audio"],
    ["Lecture multimédia", !!s.track, "Lancer un média"],
  ];
  async function play() {
    hear(false);
    test("Lecture…");
    try {
      await post("/admin/test-sound");
      test("Son entendu ?");
    } catch {
      test("Sortie indisponible");
    }
  }
  const first = !prefs.configured;
  return createPortal(
    <>
      {page && (
        <div className="shade preferences">
          <section
            className={
              "modal panel06 " + (page === "Micro virtuel" ? "routing" : "")
            }
            role="dialog"
            aria-label="Paramètres"
          >
            <div className="pref-nav">
              <small>PICHET DECK / 0.7.0</small>
              {pages.map((name, i) => {
                const Icon = glyphs[i];
                return (
                  <button
                    key={name}
                    onClick={() => go(name)}
                    className={page === name ? "active" : ""}
                  >
                    <Icon />
                    {name}
                  </button>
                );
              })}
            </div>
            <div className="pref-body">
              <button
                className="close"
                title="Fermer les paramètres"
                onClick={() => go("")}
              >
                <X />
              </button>
              <h2>
                {first && page === pages[0]
                  ? "Bienvenue sur PICHET DECK"
                  : page}
              </h2>
              {page === pages[0] && (
                <>
                  <p>
                    {first
                      ? "Vérifiez votre installation. Les éléments facultatifs peuvent être configurés plus tard."
                      : "Diagnostic local · vérifications en direct"}
                  </p>
                  <div className="checkRack" aria-hidden="true">
                    {checks.map(([name, ok]) => (
                      <i key={name} data-ready={ok} />
                    ))}
                  </div>
                  {checks.map(([name, ok, description]) => (
                    <div className="checkline" data-ready={ok} key={name}>
                      {ok ? (
                        <Check color="#52e6a1" />
                      ) : (
                        <Circle color="#9298a3" />
                      )}
                      <b>{name}</b>
                      <span>{ok ? "OK" : description}</span>
                    </div>
                  ))}
                  <div className="row">
                    <button onClick={() => go("Micro virtuel")}>
                      Configurer Discord
                    </button>
                    <button onClick={play}>
                      <Volume2 />
                      Tester le son
                    </button>
                    {tone === "Son entendu ?" && !heard && (
                      <button onClick={() => hear(true)}>Oui, entendu</button>
                    )}
                    <button onClick={pair}>
                      <QrCode />
                      Associer
                    </button>
                  </div>
                  {first && (
                    <button
                      className="orange"
                      disabled={saving}
                      onClick={async () => {
                        if (await save({ configured: true })) go("");
                      }}
                    >
                      Terminer la configuration
                    </button>
                  )}
                </>
              )}
              {page === pages[1] && (
                <>
                  <Toggle
                    title="Touches larges en portrait (2 colonnes)"
                    checked={prefs.largePortrait}
                    change={(largePortrait) => save({ largePortrait })}
                  />
                  <Toggle
                    title="Animations du deck"
                    checked={prefs.animations}
                    change={(animations) => save({ animations })}
                  />
                  <Toggle
                    title="Vibrations tactiles si disponibles"
                    checked={prefs.haptics}
                    change={(haptics) => save({ haptics })}
                  />
                  <Toggle
                    title="Vérifier les mises à jour au démarrage"
                    checked={prefs.checkUpdates}
                    change={(checkUpdates) => save({ checkUpdates })}
                  />
                  <ObsSettings ready={s.videoReady} obs={s.obs} />
                  <p>
                    {info.tls
                      ? "HTTPS local · Certificat valable jusqu’au " +
                        new Date(info.expires!).toLocaleDateString("fr-FR")
                      : "HTTP local · Utilisez uniquement un réseau privé de confiance. Pour HTTPS, configurez le certificat Windows décrit dans le guide."}
                  </p>
                  <button onClick={pair}>
                    <QrCode />
                    Gérer les appareils
                  </button>
                </>
              )}
              {page === pages[2] && <Audio s={s} outputs={info.outputs} />}
              {page === pages[3] && <Virtual s={s} prefs={prefs} save={save} />}
              {page === pages[5] && <Diagnostics s={s} />}
              {page === pages[4] && (
                <div className="update">
                  <p>Version installée · 0.7.0</p>
                  <p>
                    La vérification consulte les versions stables de GitHub.
                    L’installation nécessite votre confirmation.
                  </p>
                  <button disabled={busy} onClick={() => check()}>
                    <RefreshCw />
                    Vérifier la version
                  </button>
                  <p role="status">{message}</p>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
      {pending && (
        <div className="shade upgrade">
          <section
            className="modal"
            role="dialog"
            aria-label="Mise à jour disponible"
          >
            <small>PICHET DECK · {pending.current}</small>
            <h2>Version {pending.latest} disponible</h2>
            <pre>{pending.notes || "Aucune note de version publiée."}</pre>
            <p>
              {busy
                ? message
                : "Le logiciel se fermera après vérification du téléchargement pour ouvrir l’installateur Windows."}
            </p>
            <div className="row">
              <button disabled={busy} onClick={() => offer(undefined)}>
                Plus tard
              </button>
              <button
                className="orange"
                disabled={busy}
                onClick={() => install(pending)}
              >
                <Download />
                Installer la mise à jour
              </button>
            </div>
          </section>
        </div>
      )}
    </>,
    document.body,
  );
}
