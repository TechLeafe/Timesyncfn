import { useEffect } from "react";

export const POSTER_URL = `${import.meta.env.BASE_URL}christmas/poster.webp`;

/** Full-screen team poster, shown after "Enjoy the holidays!" */
export default function ChristmasPoster({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="cs-poster"
      role="dialog"
      aria-modal="true"
      aria-label="Christmas wishes from Tech Leafe"
    >
      <img
        src={POSTER_URL}
        alt="Wishing you joy, Tech Leafe Family! With love, Team Tech Leafe"
      />
    </div>
  );
}
