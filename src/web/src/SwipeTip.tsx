import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Hand, X } from "lucide-react";
import "./swipe.css";
const key = "pichet.swipe.v1";
let seen = false;
function remember() {
  seen = true;
  try {
    localStorage.setItem(key, "1");
  } catch {
    /* session only */
  }
}
export function SwipeTip({ page, replay }: { page: number; replay: number }) {
  const [visible, set] = useState(() => {
    try {
      return (
        !seen && !localStorage.getItem(key) && navigator.maxTouchPoints > 0
      );
    } catch {
      return !seen;
    }
  });
  useEffect(() => {
    if (replay) set(true);
  }, [replay]);
  useEffect(() => {
    if (!visible) return;
    const dismiss = () => {
      remember();
      set(false);
    };
    const timer = setTimeout(dismiss, 8000);
    return () => clearTimeout(timer);
  }, [visible, replay]);
  const [previous, change] = useState(page);
  useEffect(() => {
    if (page !== previous) {
      change(page);
      set(false);
      remember();
    }
  }, [page, previous]);
  if (!visible) return null;
  return (
    <div className="swipeTip" role="status">
      <div aria-hidden="true">
        <ArrowLeft />
        <Hand />
        <ArrowRight />
      </div>
      <span>
        <b>Changer de page</b>Balayez vers la gauche ou la droite
      </span>
      <button
        aria-label="Fermer le tutoriel"
        onClick={() => {
          remember();
          set(false);
        }}
      >
        <X />
      </button>
    </div>
  );
}
