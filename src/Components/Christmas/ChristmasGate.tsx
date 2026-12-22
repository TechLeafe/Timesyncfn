import { useState } from "react";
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

  if (!open) return null;

  const handleClose = () => {
    markChristmasSplashSeen(userId);
    setOpen(false);
    // "Enjoy the holidays" action can be added here later.
  };

  // Rendered on <body>, so the sidebar / header can never cover it.
  return createPortal(
    <ChristmasSplash
      name={name}
      role={user?.designation || user?.jobTitle || ""}
      onClose={handleClose}
    />,
    document.body,
  );
}
