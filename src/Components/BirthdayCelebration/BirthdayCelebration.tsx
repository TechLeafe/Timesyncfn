import { useEffect, useState } from "react";
import "./BirthdayCelebration.css";

interface BirthdayCelebrationProps {
  active: boolean;
  birthdayName: string;
  birthdayPhoto?: string;
}

const BirthdayCelebration = ({
  active,
  birthdayName,
  birthdayPhoto,
}: BirthdayCelebrationProps) => {
  const [view, setView] = useState<"hidden" | "full" | "mini">("hidden");
  const [imageFailed, setImageFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    if (!active || !birthdayName) {
      setView("hidden");
      return;
    }

    setVideoFailed(false);
    setView("full");
  }, [active, birthdayName]);

  useEffect(() => {
    setImageFailed(false);
  }, [birthdayPhoto]);

  if (!active || !birthdayName || view === "hidden") {
    return null;
  }

  const minimize = () => setView("mini");

  const close = () => {
    setView("hidden");
  };

  const expand = () => setView("full");

  const initials = birthdayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return (
    <>
      {view === "full" && (
        <div className="birthday-celebration-overlay">
          <div className="birthday-celebration-backdrop" />

          <section
            className="birthday-celebration-modal"
            role="dialog"
            aria-modal="true"
            aria-label={`Birthday celebration for ${birthdayName}`}
          >
            <button
              className="birthday-minimize"
              onClick={minimize}
              aria-label="Minimize birthday celebration"
              type="button"
            >
              −
            </button>

            <div className="birthday-celebration-content">
              <div className="birthday-eyebrow">
                ✦ A SPECIAL DAY AT TECHLEAF ✦
              </div>
              <h1 className="birthday-video-heading">
                Happy Birthday, <span>{birthdayName}!</span>
              </h1>
              {videoFailed ? (
                <p className="birthday-video-error" role="alert">
                  The birthday video could not be loaded.
                </p>
              ) : (
                <video
                  className="birthday-video"
                  src={`${import.meta.env.BASE_URL}Raja_Birthday.mp4`}
                  autoPlay
                  controls
                  playsInline
                  preload="auto"
                  aria-label={`Birthday video for ${birthdayName}`}
                  onEnded={() => setView("mini")}
                  onError={() => setVideoFailed(true)}
                />
              )}
            </div>

            <button
              className="birthday-close-full"
              onClick={close}
              type="button"
              aria-label="Close birthday celebration"
            >
              ×
            </button>
          </section>
        </div>
      )}

      {view === "mini" && (
        <aside className="birthday-mini-widget">
          <div className="birthday-mini-avatar">
            {birthdayPhoto && !imageFailed ? (
              <img
                src={birthdayPhoto}
                alt=""
                onError={() => setImageFailed(true)}
              />
            ) : (
              initials
            )}
          </div>

          <div className="birthday-mini-info">
            <strong>Happy Birthday!</strong>
            <span>{birthdayName}</span>
          </div>

          <button
            onClick={expand}
            type="button"
            title="Expand birthday celebration"
            aria-label="Expand birthday celebration"
          >
            <span>⛶</span>
          </button>

          <button
            onClick={close}
            type="button"
            title="Close birthday celebration"
            aria-label="Close birthday celebration"
          >
            ×
          </button>
        </aside>
      )}
    </>
  );
};

export default BirthdayCelebration;
