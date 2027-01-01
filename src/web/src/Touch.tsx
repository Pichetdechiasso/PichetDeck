import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import "./touch.css";
let requested = false;
export function expandDeck() {
  if (requested || document.fullscreenElement || !document.fullscreenEnabled)
    return;
  requested = true;
  document.documentElement.requestFullscreen().catch(() => {
    requested = false;
  });
}
export function Touch({ motion }: { motion: boolean }) {
  const wave = useRef<HTMLDivElement>(null),
    zoom = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    const ring = wave.current!,
      bubble = zoom.current!;
    let id = -1,
      input: HTMLInputElement | null = null,
      x = 0,
      y = 0;
    function update() {
      if (!input) return;
      const above = y >= 110;
      bubble.style.left = Math.max(56, Math.min(innerWidth - 56, x)) + "px";
      bubble.style.top = (above ? y - 78 : y + 80) + "px";
      bubble.classList.toggle("below", !above);
      bubble.value = input.getAttribute("aria-valuetext") || input.value + " %";
      bubble.hidden = false;
    }
    let raf = 0;
    function move(e: PointerEvent) {
      if (e.pointerId !== id) return;
      x = e.clientX;
      y = e.clientY;
      if (raf) return;
      raf = requestAnimationFrame(render);
    }
    function render() {
      raf = 0;
      const board = ring.parentElement!,
        rect = board.getBoundingClientRect();
      ring.style.transform =
        "translate3d(" +
        (x - rect.left + board.scrollLeft) +
        "px," +
        (y - rect.top + board.scrollTop) +
        "px,0)";
      update();
    }
    function end() {
      cancelAnimationFrame(raf);
      raf = 0;
      id = -1;
      input = null;
      ring.classList.remove("pressed");
      bubble.hidden = true;
    }
    function down(e: PointerEvent) {
      if (
        !e.isPrimary ||
        !(e.target instanceof Element) ||
        !e.target.closest(".remote .board")
      )
        return;
      id = e.pointerId;
      input = e.target.closest('input[type="range"]:enabled');
      x = e.clientX;
      y = e.clientY;
      render();
      if (motion) ring.classList.add("pressed");
    }
    function up(e: PointerEvent) {
      if (e.pointerId === id) end();
    }
    const a = new AbortController(),
      options = { capture: true, signal: a.signal };
    window.addEventListener("pointerdown", down, options);
    window.addEventListener("pointermove", move, options);
    window.addEventListener("pointerup", up, options);
    window.addEventListener("pointercancel", up, options);
    window.addEventListener("input", update, options);
    window.addEventListener("blur", end, options);
    window.addEventListener("click", expandDeck, { ...options, once: true });
    return () => {
      a.abort();
      end();
    };
  }, [motion]);
  return (
    <>
      <div className="wavePlane">
        <div ref={wave} className="rippleDeck" />
      </div>
      {createPortal(
        <output hidden ref={zoom} className="zoomDeck" />,
        document.body,
      )}
    </>
  );
}
