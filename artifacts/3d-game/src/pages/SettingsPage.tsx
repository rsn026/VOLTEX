import { useEffect, useRef, useState } from "react";
import { AnimatedNeonBackground } from "@/components/AnimatedNeonBackground";
import { IconArrowLeft, IconGear } from "@/lib/icons";
import {
  DEFAULT_KEYS,
  loadSettings,
  prettyKeyLabel,
  rebindKey,
  resetKeys,
  updateSettings,
  type ControlAction,
  type GameSettings,
} from "@/lib/settings";
import { audioManager } from "@/lib/audioManager";

interface SettingsPageProps {
  onBack: () => void;
}

const C = {
  bg: "#08090b",
  border: "#22252d",
  borderLit: "#30353f",
  text: "#e6ecf2",
  textMid: "#9aa3ad",
  textDim: "#6a7280",
  cyan: "#00e6ff",
  pink: "#ff3df0",
  red: "#d42214",
  green: "#22cc55",
  amber: "#ffb84a",
};

const ACTION_LABELS: Record<ControlAction, string> = {
  left: "STEER LEFT",
  right: "STEER RIGHT",
  forward: "ACCELERATE",
  back: "BRAKE",
  boost: "NITROUS / BOOST",
};

const ACTION_ORDER: ControlAction[] = ["left", "right", "forward", "back", "boost"];

const sectionStyle: React.CSSProperties = {
  border: `1px solid ${C.borderLit}`,
  background: "linear-gradient(180deg, rgba(20,22,26,0.9) 0%, rgba(8,10,14,0.9) 100%)",
  padding: "18px 18px 20px",
  clipPath: "polygon(12px 0%,100% 0%,100% calc(100% - 12px),calc(100% - 12px) 100%,0% 100%,0% 12px)",
};
const sectionTitle: React.CSSProperties = {
  fontSize: 11,
  letterSpacing: "0.32em",
  color: C.cyan,
  textShadow: `0 0 8px ${C.cyan}66`,
  marginBottom: 14,
  fontWeight: 800,
};

export default function SettingsPage({ onBack }: SettingsPageProps) {
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [listening, setListening] = useState<ControlAction | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const listeningRef = useRef<ControlAction | null>(null);
  listeningRef.current = listening;

  // Capture key for rebinding
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const action = listeningRef.current;
      if (!action) return;
      e.preventDefault();
      e.stopPropagation();

      if (e.code === "Escape") {
        setListening(null);
        return;
      }

      const newCode = e.code;
      // duplicate check
      const dup = (Object.entries(settings.keys) as Array<[ControlAction, string]>).find(
        ([a, k]) => a !== action && k === newCode,
      );
      if (dup) {
        setWarning(`"${prettyKeyLabel(newCode)}" is already used by ${ACTION_LABELS[dup[0]]}.`);
        setListening(null);
        return;
      }

      setWarning(null);
      const next = rebindKey(action, newCode);
      setSettings(next);
      setListening(null);
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [settings.keys]);

  // Auto-clear warning
  useEffect(() => {
    if (!warning) return;
    const t = setTimeout(() => setWarning(null), 4000);
    return () => clearTimeout(t);
  }, [warning]);

  const toggleMute = () => {
    const next = updateSettings({ muted: !settings.muted });
    audioManager.setMuted(next.muted);
    setSettings(next);
  };

  const setPlatform = (p: "desktop" | "mobile") => {
    setSettings(updateSettings({ platform: p }));
  };

  const handleReset = () => {
    setWarning(null);
    setSettings(resetKeys());
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: C.bg,
        color: C.text,
        overflow: "auto",
        fontFamily: "system-ui, -apple-system, sans-serif",
      }}
    >
      <AnimatedNeonBackground />

      <div
        style={{
          position: "relative",
          maxWidth: 760,
          margin: "0 auto",
          padding: "28px 20px 64px",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
          <button
            onClick={onBack}
            className="font-display"
            style={{
              background: "linear-gradient(180deg,#141619,#0c0e12)",
              border: `1px solid ${C.borderLit}`,
              padding: "8px 16px",
              color: C.text,
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: "0.22em",
              cursor: "pointer",
              clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <IconArrowLeft size={12} color={C.text} /> BACK
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 200 }}>
            <IconGear size={22} color={C.cyan} glow={C.cyan} />
            <span
              className="font-display"
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.18em",
                color: C.text,
                textShadow: `0 0 12px ${C.cyan}66`,
              }}
            >
              SETTINGS
            </span>
          </div>
        </div>

        {warning && (
          <div
            style={{
              padding: "10px 14px",
              border: `1px solid ${C.amber}`,
              background: "rgba(255,184,74,0.12)",
              color: C.amber,
              fontSize: 12,
              borderRadius: 4,
            }}
          >
            ⚠ {warning}
          </div>
        )}

        {/* SOUND */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>SOUND</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.text }}>
                {settings.muted ? "Audio Muted" : "Audio On"}
              </div>
              <div style={{ fontSize: 11, color: C.textMid, marginTop: 2 }}>
                Mutes engine, boost, music — everything.
              </div>
            </div>
            <button
              onClick={toggleMute}
              className="font-display"
              style={{
                padding: "10px 18px",
                background: settings.muted
                  ? "linear-gradient(180deg, rgba(212,34,20,0.9), rgba(120,20,12,0.9))"
                  : "linear-gradient(180deg, rgba(34,204,85,0.9), rgba(20,120,50,0.9))",
                color: "#fff",
                border: `1px solid ${settings.muted ? C.red : C.green}`,
                fontWeight: 800,
                fontSize: 13,
                letterSpacing: "0.18em",
                cursor: "pointer",
                clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                minWidth: 130,
              }}
            >
              {settings.muted ? "🔇 MUTED" : "🔊 SOUND ON"}
            </button>
          </div>
        </div>

        {/* PLATFORM */}
        <div style={sectionStyle}>
          <div style={sectionTitle}>PLATFORM</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 12 }}>
            {(
              [
                { id: "desktop" as const, label: "DESKTOP", emoji: "🖥️", desc: "Keyboard controls" },
                { id: "mobile" as const, label: "MOBILE", emoji: "📱", desc: "On-screen touch buttons" },
              ]
            ).map((opt) => {
              const active = settings.platform === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setPlatform(opt.id)}
                  className="font-display"
                  style={{
                    padding: "16px 12px",
                    background: active
                      ? `linear-gradient(180deg, rgba(0,230,255,0.18), rgba(0,80,120,0.25))`
                      : "linear-gradient(180deg,#141619,#0c0e12)",
                    color: active ? C.cyan : C.text,
                    border: `1px solid ${active ? C.cyan : C.borderLit}`,
                    boxShadow: active ? `0 0 18px ${C.cyan}55, inset 0 0 12px rgba(0,230,255,0.1)` : "none",
                    fontWeight: 800,
                    cursor: "pointer",
                    textAlign: "center",
                    clipPath: "polygon(10px 0%,100% 0%,calc(100% - 10px) 100%,0% 100%)",
                  }}
                >
                  <div style={{ fontSize: 28, marginBottom: 4 }}>{opt.emoji}</div>
                  <div style={{ fontSize: 13, letterSpacing: "0.22em" }}>{opt.label}</div>
                  <div style={{ fontSize: 10, color: C.textMid, marginTop: 4, letterSpacing: "0.04em", fontWeight: 500 }}>
                    {opt.desc}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CONTROLS */}
        <div style={sectionStyle}>
          <div style={{ ...sectionTitle, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span>CONTROLS</span>
            <button
              onClick={handleReset}
              className="font-display"
              style={{
                padding: "5px 12px",
                background: "transparent",
                color: C.textMid,
                border: `1px solid ${C.borderLit}`,
                fontWeight: 700,
                fontSize: 9,
                letterSpacing: "0.2em",
                cursor: "pointer",
                clipPath: "polygon(6px 0%,100% 0%,calc(100% - 6px) 100%,0% 100%)",
              }}
            >
              RESET TO DEFAULT
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {ACTION_ORDER.map((action) => {
              const isListening = listening === action;
              const cur = settings.keys[action];
              const isDefault = cur === DEFAULT_KEYS[action];
              return (
                <div
                  key={action}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    alignItems: "center",
                    gap: 12,
                    padding: "10px 14px",
                    background: "rgba(0,0,0,0.35)",
                    border: `1px solid ${C.border}`,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.16em", color: C.text }}>
                      {ACTION_LABELS[action]}
                    </div>
                    <div style={{ fontSize: 10, color: C.textDim, marginTop: 2 }}>
                      Default: {prettyKeyLabel(DEFAULT_KEYS[action])}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setWarning(null);
                      setListening(action);
                    }}
                    className="font-display"
                    style={{
                      padding: "8px 14px",
                      minWidth: 140,
                      background: isListening
                        ? `linear-gradient(180deg, ${C.pink}, #8a1a90)`
                        : "linear-gradient(180deg,#1a1d22,#0c0e12)",
                      color: isListening ? "#fff" : isDefault ? C.text : C.cyan,
                      border: `1px solid ${isListening ? C.pink : isDefault ? C.borderLit : C.cyan}`,
                      boxShadow: isListening ? `0 0 16px ${C.pink}88` : isDefault ? "none" : `0 0 8px ${C.cyan}44`,
                      fontWeight: 800,
                      fontSize: 12,
                      letterSpacing: "0.18em",
                      cursor: "pointer",
                      textAlign: "center",
                      clipPath: "polygon(8px 0%,100% 0%,calc(100% - 8px) 100%,0% 100%)",
                    }}
                  >
                    {isListening ? "PRESS ANY KEY…" : prettyKeyLabel(cur)}
                  </button>
                </div>
              );
            })}
          </div>

          <p style={{ fontSize: 10, color: C.textDim, marginTop: 10, letterSpacing: "0.06em" }}>
            Click a key, then press the new key. Press ESC to cancel.
          </p>
        </div>
      </div>
    </div>
  );
}
