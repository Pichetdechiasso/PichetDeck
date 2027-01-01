import { useState, useRef, useEffect, useLayoutEffect } from "react";

type Message = { id: string; user: string; name: string; text: string };
export function Twitch({ channel }: { channel: string }) {
  const [messages, set] = useState<Message[]>([]);
  const [status, show] = useState("Connexion…");
  const feed = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  useLayoutEffect(() => {
    const el = feed.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [messages]);
  useEffect(() => {
    let stopped = false,
      attempt = 0,
      retry = 0,
      timeout = 0,
      socket: WebSocket | undefined,
      serial = 0;
    function reconnect() {
      clearTimeout(timeout);
      if (stopped) return;
      show("Twitch indisponible · Reconnexion…");
      retry = window.setTimeout(
        connect,
        Math.min(30000, 2000 * 2 ** attempt++),
      );
    }
    function connect() {
      show("Connexion…");
      let ws: WebSocket;
      try {
        ws = socket = new WebSocket("wss://irc-ws.chat.twitch.tv");
      } catch {
        return reconnect();
      }
      timeout = window.setTimeout(() => ws.close(), 12000);
      ws.onopen = () => {
        ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands");
        ws.send(
          "NICK justinfan" + Math.floor(100000 + Math.random() * 90000000),
        );
        ws.send("JOIN #" + channel);
      };
      ws.onclose = reconnect;
      ws.onmessage = ({ data }) => {
        if (stopped || typeof data !== "string") return;
        for (const line of data.split(/\r?\n/)) {
          if (line.startsWith("PING ")) {
            ws.send("PONG " + line.slice(5));
            continue;
          }
          const m = line.match(
            /^(?:@(\S+) )?:(\S+) (\w+)(?: #(\w+))?(?: :(.*))?/,
          );
          if (!m) continue;
          const [, raw, prefix, op, room, text] = m;
          if (op === "RECONNECT") {
            ws.close();
            return;
          }
          if (room !== channel) continue;
          const tags = new URLSearchParams((raw ?? "").replaceAll(";", "&"));
          if (op === "ROOMSTATE" || op === "JOIN" || op === "PRIVMSG") {
            clearTimeout(timeout);
            attempt = 0;
            show("");
          }
          if (op === "PRIVMSG" && text) {
            const user = prefix.split("!")[0];
            const msg = {
              id: tags.get("id") || String(++serial),
              user,
              name: tags.get("display-name") || user,
              text,
            };
            set((old) => [...old.slice(-79), msg]);
          }
          if (op === "CLEARMSG")
            set((old) => old.filter((x) => x.id !== tags.get("target-msg-id")));
          if (op === "CLEARCHAT")
            set((old) => (text ? old.filter((x) => x.user !== text) : []));
        }
      };
    }
    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearTimeout(timeout);
      socket?.close();
    };
  }, [channel]);
  return (
    <div className="chatDark">
      <div role="status">
        {status ||
          "#" +
            channel +
            (messages.length ? " · Connecté" : " · En attente de messages")}
      </div>
      <div
        role="log"
        ref={feed}
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 30;
        }}
      >
        {messages.map((m) => (
          <div key={m.id}>
            <b>{m.name}</b> {m.text}
          </div>
        ))}
      </div>
    </div>
  );
}
