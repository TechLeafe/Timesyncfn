import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ChristmasSplash from "./ChristmasSplash";
import ChristmasPoster, { POSTER_URL } from "./ChristmasPoster";
import {
  markChristmasSplashSeen,
  shouldShowChristmasSplash,
} from "./christmasTrigger";

interface StoredUser {
  userId?: string;
  name?: string;
  designation?: string;
  jobTitle?: string;
}

/** Reads the user that Login.tsx saves as "loggedInUser". */
const readUser = (): StoredUser | null => {
  try {
    return JSON.parse(localStorage.getItem("loggedInUser") || "null");
  } catch {
    return null;
  }
};

/** Put <ChristmasGate /> once in each dashboard. It needs no props. */
export default function ChristmasGate() {
  const [user] = useState(readUser);
  const userId = user?.userId ?? "";
  const name = user?.name ?? "";
  const [open, setOpen] = useState(
    () => Boolean(userId && name) && shouldShowChristmasSplash(userId),
  );
  const [leaving, setLeaving] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [showPoster, setShowPoster] = useState(false);

  // load the poster early, so it opens without waiting
  useEffect(() => {
    if (open) new Image().src = POSTER_URL;
  }, [open]);

  // ends everything and goes back to the dashboard
  const handleClose = useCallback(() => {
    markChristmasSplashSeen(userId);
    setLeaving(true);
    window.setTimeout(() => setOpen(false), 400);
  }, [userId]);

  // "Enjoy the holidays!" -> team poster
  const handleEnjoy = () => {
    setShowPoster(true);
    window.setTimeout(() => setShowSplash(false), 900);
  };

  if (!open) return null;

  // Rendered on <body>, so the sidebar / header can never cover it.
  return createPortal(
    <div className={`cs-all${leaving ? " cs-all--leaving" : ""}`}>
      {showSplash && (
        <ChristmasSplash
          name={name}
          role={user?.designation || user?.jobTitle || ""}
          onEnjoy={handleEnjoy}
          onClose={handleClose}
        />
      )}
      {showPoster && <ChristmasPoster onClose={handleClose} />}
      <button
        type="button"
        className="cs-exit"
        onClick={handleClose}
        aria-label="Close"
        title="Close"
      >
        ×
      </button>
    </div>,
    document.body,
  );
}
