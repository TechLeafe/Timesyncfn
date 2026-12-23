import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import "./ChristmasSplash.css";
import { getChristmasContent } from "./christmasContent";

export interface ChristmasSplashProps {
  /** Employee name – shown in the greeting without initials */
  name: string;
  /** Employee designation, e.g. "Web Developer" – decides message + gifts */
  role: string;
  /** Optional custom text from HR / DB. Falls back to role based text. */
  gift?: string;
  message?: string;
  /** Called when the employee presses "Enjoy the holidays" / Esc */
  onClose?: () => void;
  onEnjoy?: () => void;
}

type Phase = "intro" | "ready" | "opening" | "card";

const INTRO_MS = 5200; // Santa flyby + snowman arrival, then the text becomes clickable
const OPENING_MS = 1500; // snowman opening animation

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const rand = (seed: number) => {
  // deterministic pseudo random so SSR / re-renders don't reshuffle snow
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
};

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** "MARIA FRANCINNA R" -> "Maria Francinna", "R. Arthi" -> "Arthi" */
const displayName = (full: string) => {
  const words = (full || "")
    .trim()
    .split(/[\s.]+/)
    .filter((w) => w.length > 1);
  const nice = words.map((w) =>
    w === w.toUpperCase() || w === w.toLowerCase()
      ? w[0].toUpperCase() + w.slice(1).toLowerCase()
      : w,
  );
  return nice.join(" ") || (full || "").trim() || "Friend";
};

/* ------------------------------------------------------------------ */
/* Artwork                                                             */
/* ------------------------------------------------------------------ */

function Reindeer({
  x,
  y,
  lead = false,
  delay = 0,
}: {
  x: number;
  y: number;
  lead?: boolean;
  delay?: number;
}) {
  const d = { animationDelay: `${delay}s` } as React.CSSProperties;
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* back legs */}
      <g transform="translate(26 58)">
        <g className="cs-leg cs-leg--a" style={d}>
          <path d="M0 0 L-14 20 L-20 30" className="cs-leg__p" />
        </g>
        <g className="cs-leg cs-leg--b" style={d}>
          <path d="M0 0 L-6 22 L-9 32" className="cs-leg__p cs-leg__p--far" />
        </g>
      </g>
      {/* front legs */}
      <g transform="translate(70 58)">
        <g className="cs-leg cs-leg--b" style={d}>
          <path d="M0 0 L14 18 L26 22" className="cs-leg__p" />
        </g>
        <g className="cs-leg cs-leg--a" style={d}>
          <path d="M0 0 L6 20 L16 28" className="cs-leg__p cs-leg__p--far" />
        </g>
      </g>
      {/* tail */}
      <path d="M20 48 Q8 44 10 54 Q16 54 22 54 Z" fill="#f5efe6" />
      {/* body */}
      <ellipse cx="48" cy="52" rx="33" ry="17" fill="#9b6a45" />
      <ellipse cx="48" cy="60" rx="27" ry="8" fill="#c79a6d" opacity=".55" />
      {/* neck + head */}
      <path d="M68 44 L88 20 L100 28 L84 58 Z" fill="#9b6a45" />
      <ellipse
        cx="101"
        cy="25"
        rx="12"
        ry="8.5"
        transform="rotate(25 101 25)"
        fill="#a8744b"
      />
      <ellipse
        cx="108"
        cy="31"
        rx="6"
        ry="4.5"
        transform="rotate(25 108 31)"
        fill="#c79a6d"
      />
      <circle
        cx="112"
        cy="33"
        r={lead ? 4.2 : 2.6}
        fill={lead ? "#ff3b3b" : "#3b2415"}
        className={lead ? "cs-nose" : undefined}
      />
      <circle cx="102" cy="22" r="1.7" fill="#1a0f08" />
      <path d="M93 14 Q86 6 90 2 Q96 8 97 14 Z" fill="#7a4f31" />
      {/* antlers */}
      <g stroke="#e9d9a8" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M97 15 L92 -4 M94 7 L86 3 M93 1 L99 -6" />
        <path d="M102 14 L104 -6 M103 4 L110 0" opacity=".75" />
      </g>
      {/* harness */}
      <path d="M72 42 L88 56" stroke="#e0b84a" strokeWidth="2.4" />
      <circle cx="84" cy="53" r="3.2" fill="#f6c453" />
    </g>
  );
}

function SantaSleigh() {
  return (
    <svg className="cs-santa__svg" viewBox="-10 -14 650 170" aria-hidden="true">
      {/* harness lines between reindeer & sleigh */}
      <path
        d="M296 66 C 270 76, 250 84, 232 92"
        stroke="#e0b84a"
        strokeWidth="2"
        fill="none"
      />
      <path
        d="M400 56 L 332 66 M500 46 L 432 56"
        stroke="#e0b84a"
        strokeWidth="2"
        fill="none"
      />

      <Reindeer x={500} y={4} lead delay={0} />
      <Reindeer x={398} y={16} delay={-0.18} />
      <Reindeer x={296} y={28} delay={-0.36} />

      {/* sleigh */}
      <g transform="translate(6 52)">
        {/* sack of gifts */}
        <g className="cs-sack">
          <path d="M20 34 Q4 6 36 -6 Q70 -8 76 34 Z" fill="#9c5d33" />
          <path
            d="M30 -4 Q44 -14 62 -4"
            stroke="#6f3f20"
            strokeWidth="3"
            fill="none"
          />
          <rect x="52" y="-22" width="22" height="20" rx="2" fill="#2f9e6a" />
          <rect x="60" y="-22" width="6" height="20" fill="#f6c453" />
          <path
            d="M63 -22 Q54 -34 50 -26 Q56 -22 63 -22 Q70 -34 76 -26 Q70 -22 63 -22"
            fill="#f6c453"
          />
        </g>
        {/* santa */}
        <g className="cs-santa-body">
          <path d="M82 30 Q80 -2 112 -2 Q138 0 138 32 Z" fill="#d4313f" />
          <circle cx="112" cy="-14" r="15" fill="#f6d2b0" />
          <path
            d="M97 -8 Q112 22 127 -8 Q122 12 112 16 Q102 12 97 -8 Z"
            fill="#fff"
          />
          <circle cx="112" cy="-13" r="2" fill="#e8a98a" />
          <circle cx="106" cy="-18" r="1.6" fill="#222" />
          <circle cx="118" cy="-18" r="1.6" fill="#222" />
          <path d="M96 -20 Q112 -46 134 -22 Q118 -26 96 -20 Z" fill="#d4313f" />
          <rect x="94" y="-24" width="42" height="8" rx="4" fill="#fff" />
          <circle cx="139" cy="-22" r="6" fill="#fff" />
          {/* waving arm */}
          <g className="cs-wave">
            <path
              d="M130 14 L152 -6"
              stroke="#d4313f"
              strokeWidth="9"
              strokeLinecap="round"
            />
            <circle cx="154" cy="-8" r="5.5" fill="#fff" />
          </g>
        </g>
        {/* sleigh body */}
        <path
          d="M0 22 Q-6 -2 14 -4 L28 20 L214 20 Q226 18 232 4 Q248 6 240 30 Q232 52 200 52 L36 52 Q6 52 0 22 Z"
          fill="#c62839"
        />
        <path d="M6 30 L228 30" stroke="#f6c453" strokeWidth="4" />
        <path
          d="M-6 60 Q-14 54 0 54 L238 54 Q252 50 250 38 Q262 46 246 64 L-4 66 Q-14 66 -6 60Z"
          fill="#e0b84a"
        />
        <path
          d="M30 54 L28 66 M110 54 L108 66 M190 54 L188 66"
          stroke="#e0b84a"
          strokeWidth="4"
        />
      </g>
    </svg>
  );
}

function Snowman({
  open,
  bellyRef,
}: {
  open: boolean;
  bellyRef: React.RefObject<SVGEllipseElement | null>;
}) {
  return (
    <svg
      className={`cs-snowman__svg${open ? " is-open" : ""}`}
      viewBox="0 0 260 340"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="cs-ball" cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#e8f1f7" />
          <stop offset="100%" stopColor="#bcd0de" />
        </radialGradient>
        <radialGradient id="cs-glow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#fff6c8" />
          <stop offset="55%" stopColor="#ffd466" />
          <stop offset="100%" stopColor="#ff9f2e" />
        </radialGradient>
      </defs>

      <ellipse cx="130" cy="326" rx="100" ry="10" fill="#000" opacity=".25" />

      {/* arms */}
      <g className="cs-arm cs-arm--l">
        <path
          d="M82 150 L36 128 M52 136 L40 116 M48 133 L30 134"
          stroke="#6b4423"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
      <g className="cs-arm cs-arm--r">
        <path
          d="M178 150 L224 122 M208 130 L216 108 M212 128 L232 128"
          stroke="#6b4423"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
        />
      </g>

      {/* body balls */}
      <circle cx="130" cy="246" r="82" fill="url(#cs-ball)" />
      <circle cx="130" cy="152" r="58" fill="url(#cs-ball)" />

      {/* belly glow + doors (this is what opens) */}
      <ellipse
        ref={bellyRef}
        className="cs-belly-glow"
        cx="130"
        cy="250"
        rx="48"
        ry="58"
        fill="url(#cs-glow)"
      />
      <path
        className="cs-door cs-door--l"
        d="M130 192 A48 58 0 0 0 130 308 Z"
        fill="url(#cs-ball)"
        stroke="#a9c0d1"
        strokeWidth="1.6"
      />
      <path
        className="cs-door cs-door--r"
        d="M130 192 A48 58 0 0 1 130 308 Z"
        fill="url(#cs-ball)"
        stroke="#a9c0d1"
        strokeWidth="1.6"
      />
      <circle className="cs-door-knob" cx="122" cy="250" r="3" fill="#d4313f" />
      <circle className="cs-door-knob" cx="138" cy="250" r="3" fill="#d4313f" />

      {/* buttons */}
      <circle cx="130" cy="136" r="5" fill="#2b2b2b" />
      <circle cx="130" cy="158" r="5" fill="#2b2b2b" />
      <circle cx="130" cy="180" r="5" fill="#2b2b2b" />

      {/* head */}
      <circle cx="130" cy="74" r="42" fill="url(#cs-ball)" />
      <circle cx="116" cy="66" r="4.5" fill="#1c1c1c" />
      <circle cx="144" cy="66" r="4.5" fill="#1c1c1c" />
      <circle cx="117.5" cy="64.5" r="1.4" fill="#fff" />
      <circle cx="145.5" cy="64.5" r="1.4" fill="#fff" />
      <path d="M128 76 L168 84 L128 90 Z" fill="#ff8a2b" />
      <path d="M128 76 L168 84 L128 90 Z" fill="#ffb067" opacity=".35" />
      <g fill="#2b2b2b">
        <circle cx="108" cy="92" r="2.4" />
        <circle cx="115" cy="98" r="2.4" />
        <circle cx="125" cy="101" r="2.4" />
        <circle cx="136" cy="100" r="2.4" />
        <circle cx="146" cy="96" r="2.4" />
      </g>
      <circle cx="104" cy="82" r="7" fill="#ff9aa8" opacity=".35" />
      <circle cx="154" cy="78" r="7" fill="#ff9aa8" opacity=".35" />

      {/* scarf */}
      <g>
        <path
          d="M82 112 Q130 134 178 112 L180 128 Q130 150 80 128 Z"
          fill="#c62839"
        />
        <path
          d="M82 118 Q130 140 178 118"
          stroke="#f6c453"
          strokeWidth="3"
          fill="none"
          strokeDasharray="6 8"
        />
        <path d="M150 134 L160 176 L180 170 L170 130 Z" fill="#b01f30" />
        <path d="M156 160 L174 156" stroke="#f6c453" strokeWidth="3" />
      </g>

      {/* hat */}
      <g className="cs-hat">
        <ellipse cx="130" cy="38" rx="50" ry="9" fill="#1a1a1f" />
        <path d="M96 38 L100 -2 Q130 -12 160 -2 L164 38 Z" fill="#26262e" />
        <path d="M97 28 L163 28 L164 38 L96 38 Z" fill="#c62839" />
        <rect
          x="120"
          y="26"
          width="20"
          height="14"
          rx="2"
          fill="none"
          stroke="#f6c453"
          strokeWidth="3"
        />
        <path
          d="M110 6 Q112 -2 130 -4"
          stroke="#fff"
          strokeWidth="2"
          opacity=".15"
          fill="none"
        />
      </g>
    </svg>
  );
}

function Hills() {
  return (
    <svg
      className="cs-hills"
      viewBox="0 0 1440 300"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cs-hill-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfe3f1" />
          <stop offset="100%" stopColor="#8fb2cb" />
        </linearGradient>
        <linearGradient id="cs-hill-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cfe0ec" />
        </linearGradient>
      </defs>
      <path
        d="M0 150 Q220 60 480 130 T960 110 T1440 130 L1440 300 L0 300 Z"
        fill="url(#cs-hill-back)"
      />
      <path
        d="M0 210 Q260 130 560 190 T1100 170 T1440 200 L1440 300 L0 300 Z"
        fill="url(#cs-hill-front)"
      />
    </svg>
  );
}

function Pines() {
  const tree = (x: number, s: number, o = 1) => (
    <g transform={`translate(${x} ${292 - 240 * s}) scale(${s})`} opacity={o}>
      <rect x="-8" y="200" width="16" height="40" fill="#4a2f1a" />
      <path
        d="M0 0 L50 80 H20 L64 150 H26 L78 215 H-78 L-26 150 H-64 L-20 80 H-50 Z"
        fill="#063a22"
      />
      <path
        d="M0 0 L50 80 H20 L64 150 H26 L78 215 H-78 L-26 150 H-64 L-20 80 H-50 Z"
        fill="#1b8a54"
        opacity=".55"
        transform="translate(-6 0) scale(.9 1)"
      />
      <path
        d="M-40 92 Q0 108 40 92 L50 80 H-50 Z M-52 160 Q0 180 52 160 L64 150 H-64 Z M-66 222 Q0 244 66 222 L78 215 H-78 Z"
        fill="#fff"
        opacity=".85"
        transform="scale(1 .96)"
      />
    </g>
  );
  return (
    <svg
      className="cs-pines"
      viewBox="0 0 1440 300"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      {tree(90, 0.9)}
      {tree(230, 0.6, 0.9)}
      {tree(1350, 0.95)}
      {tree(1210, 0.62, 0.9)}
      {tree(330, 0.42, 0.8)}
      {tree(1110, 0.42, 0.8)}
    </svg>
  );
}

function Snow({ count = 70 }: { count?: number }) {
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: rand(i + 1) * 100,
        size: 3 + rand(i + 7) * 6,
        dur: 7 + rand(i + 13) * 9,
        delay: -rand(i + 29) * 16,
        drift: (rand(i + 41) - 0.5) * 120,
        op: 0.45 + rand(i + 53) * 0.5,
      })),
    [count],
  );
  return (
    <div className="cs-snow" aria-hidden="true">
      {flakes.map((f, i) => (
        <span
          key={i}
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              opacity: f.op,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              "--drift": `${f.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

function Stars() {
  const stars = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => ({
        left: rand(i + 101) * 100,
        top: rand(i + 131) * 55,
        size: 1 + rand(i + 151) * 2.2,
        delay: rand(i + 171) * 4,
      })),
    [],
  );
  return (
    <div className="cs-stars" aria-hidden="true">
      {stars.map((s, i) => (
        <span
          key={i}
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
      <i className="cs-moon" />
    </div>
  );
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        x: (rand(i + 201) - 0.5) * 360,
        y: -(80 + rand(i + 231) * 160),
        r: rand(i + 261) * 720 - 360,
        c: ["#f6c453", "#d4313f", "#2f9e6a", "#ffffff", "#6cc3ff"][i % 5],
        d: rand(i + 291) * 0.15,
      })),
    [],
  );
  return (
    <div className="cs-confetti" aria-hidden="true">
      {bits.map((b, i) => (
        <i
          key={i}
          style={
            {
              background: b.c,
              animationDelay: `${b.d}s`,
              "--x": `${b.x}px`,
              "--y": `${b.y}px`,
              "--r": `${b.r}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main component                                                      */
/* ------------------------------------------------------------------ */

export default function ChristmasSplash({
  name,
  role,
  gift,
  message,
  onClose,
  onEnjoy,
}: ChristmasSplashProps) {
  const reduced = useMemo(prefersReducedMotion, []);
  const [phase, setPhase] = useState<Phase>(reduced ? "ready" : "intro");
  const [giftOpen, setGiftOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [origin, setOrigin] = useState({ x: 0, y: 0 });

  const bellyRef = useRef<SVGEllipseElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const unwrapBtnRef = useRef<HTMLButtonElement | null>(null);
  const titleBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const greetingName = displayName(name);
  const content = useMemo(
    () => getChristmasContent(name, role, { gift, message }),
    [name, role, gift, message],
  );

  // intro -> ready
  useEffect(() => {
    if (phase !== "intro") return;
    const t = window.setTimeout(() => setPhase("ready"), INTRO_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  // opening -> card
  useEffect(() => {
    if (phase !== "opening") return;
    const t = window.setTimeout(() => setPhase("card"), OPENING_MS);
    return () => window.clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "ready") titleBtnRef.current?.focus({ preventScroll: true });
    // focus the gift first, so a second Enter press doesn't close the card by accident
    if (phase === "card")
      (giftOpen ? closeBtnRef : unwrapBtnRef).current?.focus({
        preventScroll: true,
      });
  }, [phase, giftOpen]);

  const close = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => onClose?.(), 450);
  }, [leaving, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;
      // keep keyboard focus inside the splash, not in the dashboard behind it
      const btns = Array.from(
        rootRef.current?.querySelectorAll<HTMLButtonElement>(
          "button:not(:disabled)",
        ) ?? [],
      );
      if (!btns.length) return;
      e.preventDefault();
      const at = btns.indexOf(document.activeElement as HTMLButtonElement);
      const next = e.shiftKey
        ? at <= 0
          ? btns.length - 1
          : at - 1
        : (at + 1) % btns.length;
      btns[next].focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  // lock page scroll while the splash is up
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const openSnowman = () => {
    if (phase !== "ready") return;
    const r = bellyRef.current?.getBoundingClientRect();
    if (r) {
      setOrigin({
        x: r.left + r.width / 2 - window.innerWidth / 2,
        y: r.top + r.height / 2 - window.innerHeight / 2,
      });
    }
    setPhase("opening");
  };

  const skipIntro = () => {
    if (phase !== "intro") return;
    setSkipped(true);
    setPhase("ready");
  };

  const cls = [
    "cs",
    `cs--${phase}`,
    skipped ? "cs--skipped" : "",
    leaving ? "cs--leaving" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      ref={rootRef}
      className={cls}
      role="dialog"
      aria-modal="true"
      aria-label={`Merry Christmas ${greetingName}`}
    >
      <div className="cs-sky" />
      <Stars />
      <Snow />

      {/* ---------- scene (Santa + snowman) ---------- */}
      <div className="cs-scene">
        <Hills />
        <Pines />

        <div className="cs-santa" aria-hidden="true">
          <div className="cs-santa__trail" />
          <div className="cs-santa__bob">
            <SantaSleigh />
          </div>
        </div>

        <div className="cs-snowman">
          <Snowman
            open={phase === "opening" || phase === "card"}
            bellyRef={bellyRef}
          />
          <div className="cs-snowman__burst" />
        </div>

        <div className="cs-title">
          <span className="cs-title__merry">Merry</span>
          <button
            ref={titleBtnRef}
            type="button"
            className="cs-title__btn"
            onClick={openSnowman}
            disabled={phase !== "ready"}
            aria-label="Christmas – tap to open your surprise"
          >
            Christmas
          </button>
          <span className="cs-title__hint">
            <b>✦</b> Tap “Christmas” to open your surprise <b>✦</b>
          </span>
        </div>
      </div>

      {phase === "intro" && (
        <button type="button" className="cs-skip" onClick={skipIntro}>
          Skip
        </button>
      )}

      {/* ---------- personalised card ---------- */}
      {phase === "card" && (
        <div className="cs-stage">
          <div
            className="cs-card"
            style={
              {
                "--from-x": `${origin.x}px`,
                "--from-y": `${origin.y}px`,
              } as React.CSSProperties
            }
          >
            <div className="cs-card__lights" aria-hidden="true">
              {Array.from({ length: 18 }, (_, i) => (
                <i key={i} style={{ animationDelay: `${(i % 6) * 0.25}s` }} />
              ))}
            </div>

            <span className="cs-card__badge">🎄 Christmas 2026</span>
            <h2 className="cs-card__h">
              Merry Christmas
              <em>{greetingName}</em>
            </h2>
            <p className="cs-card__role">{role || "Team Member"}</p>
            <p className="cs-card__msg">{content.message}</p>

            <div className="cs-card__delivery">
              <h3>Santa’s delivery · for {content.audience}</h3>
              <ul>
                {content.delivery.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            {!giftOpen ? (
              <button
                ref={unwrapBtnRef}
                type="button"
                className="cs-card__unwrap"
                onClick={() => setGiftOpen(true)}
              >
                <span className="cs-gift-ico" aria-hidden="true">
                  <i className="cs-gift-ico__lid" />
                  <i className="cs-gift-ico__box" />
                </span>
                Tap to unwrap your gift
              </button>
            ) : (
              <div className="cs-card__gift" role="status">
                <Confetti />
                <small>Your gift this Christmas</small>
                <strong>{content.gift}</strong>
              </div>
            )}

            <button
              ref={closeBtnRef}
              type="button"
              className="cs-card__close"
              onClick={onEnjoy ?? close}
            >
              Enjoy the holidays!
            </button>
            <p className="cs-card__foot">
              With warm regards · Management &amp; HR Team
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
