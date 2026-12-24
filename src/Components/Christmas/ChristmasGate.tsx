import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import ChristmasSplash from "./ChristmasSplash";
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

  // ends everything and goes back to the dashboard
  const handleClose = useCallback(() => {
    markChristmasSplashSeen(userId);
    setLeaving(true);
    window.setTimeout(() => setOpen(false), 400);
  }, [userId]);

  if (!open) return null;

  // Rendered on <body>, so the sidebar / header can never cover it.
  return createPortal(
    <div className={`cs-all${leaving ? " cs-all--leaving" : ""}`}>
      <ChristmasSplash
        name={name}
        role={user?.designation || user?.jobTitle || ""}
        onEnjoy={handleClose}
        onClose={handleClose}
      />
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
