import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  markNewYearVideoSeen,
  shouldShowNewYearVideo,
} from "./newYearTrigger";
import "./NewYearVideoGate.css";

interface StoredUser {
  userId?: string;
  name?: string;
}

function readUser(): StoredUser | null {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser") || "null");
  } catch {
    return null;
  }
}

export default function NewYearVideoGate() {
  const [user] = useState(readUser);
  const userId = user?.userId ?? "";
  const [open, setOpen] = useState(
    () => Boolean(userId) && shouldShowNewYearVideo(userId),
  );
  const [videoUnavailable, setVideoUnavailable] = useState(false);

  const close = useCallback(() => {
    markNewYearVideoSeen(userId);
    setOpen(false);
  }, [userId]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, open]);

  if (!open) return null;

  return createPortal(
    <div className="ny-overlay">
      <section
        className="ny-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ny-title"
      >
        <button
          className="ny-close"
          type="button"
          onClick={close}
          aria-label="Close New Year greeting"
        >
          ×
        </button>
        <p className="ny-eyebrow">A message for our team</p>
        <h2 id="ny-title">
          Happy New Year 2027{user?.name ? `, ${user.name}` : ""}!
        </h2>
        {videoUnavailable ? (
          <p className="ny-error" role="alert">
            The New Year greeting video could not be loaded.
          </p>
        ) : (
          <video
            className="ny-video"
            src="/NewYear_2027.mp4"
            autoPlay
            controls
            muted
            playsInline
            onError={() => setVideoUnavailable(true)}
            aria-label="New Year 2027 greeting video"
          />
        )}
        <button className="ny-continue" type="button" onClick={close}>
          Continue to TimeSync
        </button>
      </section>
    </div>,
    document.body,
  );
}
