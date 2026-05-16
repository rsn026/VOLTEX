import { useState } from "react";
import type { MultiplayerState } from "@/lib/useMultiplayer";
import { MAPS } from "@/lib/maps";
import { formatTime } from "@/lib/trackData";
import AnimeBackground from "@/components/AnimeBackground";
import { audioManager } from "@/lib/audioManager";
import { IconArrowLeft, IconNetwork, IconPlay, IconMedal } from "@/lib/icons";

interface MultiplayerLobbyPageProps {
  state: MultiplayerState;
  selectedMapId: string;
  onConnect: (name: string, action: "create" | "join", mapId: string, code?: string) => void;
  onStartRace: () => void;
  onBack: () => void;
}

const RED   = "#ef5350";
const CYAN  = "#00e5ff";
const NAVY  = "#0d0d1a";
const PANEL = "rgba(13,13,26,0.88)";
const BORDER_DIM = "rgba(239,83,80,0.22)";
const BORDER_CYN = "rgba(0,229,255,0.35)";

const btnRed: React.CSSProperties = {
  background: `linear-gradient(135deg,${RED},#b71c1c)`,
  color: "#fff",
  border: "none",
  fontFamily: "var(--app-font-display)",
  fontWeight: 800,
  fontSize: 13,
  letterSpacing: "0.20em",
  textTransform: "uppercase",
  padding: "14px 0",
  cursor: "pointer",
  clipPath: "polygon(12px 0%,100% 0%,calc(100% - 12px) 100%,0% 100%)",
  boxShadow: `0 0 22px ${RED}55`,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
};

const btnCyan: React.CSSProperties = {
  background: "transparent",
  color: CYAN,
  border: `1px solid ${BORDER_CYN}`,
  fontFamily: "var(--app-font-display)",
  fontWeight: 800,
  fontSize: 13,
  letterSpacing: "0.20em",
  textTransform: "uppercase",
  padding: "14px 0",
  cursor: "pointer",
  clipPath: "polygon(12px 0%,100% 0%,calc(100% - 12px) 100%,0% 100%)",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
};

const inputStyle: React.CSSProperties = {
  background: "rgba(13,13,36,0.90)",
  border: `1px solid ${BORDER_CYN}`,
  color: "#e0e8ff",
  fontFamily: "var(--app-font-mono)",
  fontSize: 14,
  letterSpacing: "0.08em",
  padding: "12px 14px",
  outline: "none",
  width: "100%",
  boxSizing: "border-box",
};

export default function MultiplayerLobbyPage({
  state,
  selectedMapId,
  onConnect,
  onStartRace,
  onBack,
}: MultiplayerLobbyPageProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [view, setView] = useState<"choose" | "create" | "join">("choose");

  const map = MAPS.find((m) => m.id === selectedMapId) ?? MAPS[0];

  const handleCreate = () => { if (!name.trim()) return; audioManager.unlock(); onConnect(name.trim(), "create", selectedMapId); };
  const handleJoin   = () => { if (!name.trim() || code.length < 4) return; audioManager.unlock(); onConnect(name.trim(), "join", selectedMapId, code); };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden"
      style={{ background: NAVY, fontFamily: "var(--app-font-sans)" }}>

      {/* Anime background */}
      <AnimeBackground/>

      {/* Content panel */}
      <div className="relative z-10 flex flex-col items-center gap-5 w-full max-w-md px-6">

        {/* Header */}
        <div className="flex flex-col items-center gap-1">
          <span style={{ color: "#666", fontSize: 9, letterSpacing: "0.45em" }}>FUTURISTIC RACING CHAMPIONSHIP</span>
          <h1 className="font-display" style={{ color: RED, fontSize: 30, fontWeight: 900, letterSpacing: "0.18em", textShadow: `0 0 18px ${RED}88`, margin: 0, display: "inline-flex", alignItems: "center", gap: 12 }}>
            <IconNetwork size={26} color={RED} glow={RED} />
            MULTIPLAYER
          </h1>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 2 }}>
            <div style={{ height: 1, width: 50, background: `linear-gradient(90deg,transparent,${BORDER_DIM})` }}/>
            <div style={{ width: 6, height: 6, transform: "rotate(45deg)", background: RED, opacity: 0.7 }}/>
            <div style={{ height: 1, width: 50, background: `linear-gradient(90deg,${BORDER_DIM},transparent)` }}/>
          </div>
        </div>

        {/* Error */}
        {state.error && (
          <div style={{ background: "rgba(80,0,0,0.7)", border: `1px solid ${RED}55`, color: "#ff8a80",
            padding: "10px 16px", fontSize: 12, letterSpacing: "0.08em", width: "100%", textAlign: "center" }}>
            {state.error}
          </div>
        )}

        {/* ── IN LOBBY (after connecting) ── */}
        {state.roomCode ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>

            {/* Room code box */}
            <div style={{ background: PANEL, border: `1px solid ${BORDER_DIM}`, width: "100%", padding: "18px 0", textAlign: "center" }}>
              <div style={{ color: "#666", fontSize: 9, letterSpacing: "0.38em", marginBottom: 8 }}>ROOM CODE — SHARE WITH FRIENDS</div>
              <div style={{ color: CYAN, fontSize: 48, fontWeight: 900, letterSpacing: "0.35em", textShadow: `0 0 18px ${CYAN}88` }}>
                {state.roomCode}
              </div>
              <div style={{ color: "#555", fontSize: 10, letterSpacing: "0.18em", marginTop: 6 }}>
                MAP: {map.name.toUpperCase()} · {map.difficulty.toUpperCase()}
              </div>
            </div>

            {/* Players */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ color: "#555", fontSize: 9, letterSpacing: "0.35em" }}>PLAYERS ({state.players.length})</span>
              {state.players.map((player) => (
                <div key={player.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px",
                  background: PANEL, border: `1px solid ${player.color}33` }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: player.color, boxShadow: `0 0 8px ${player.color}` }}/>
                  <span style={{ flex: 1, color: "#c8d4e8", fontSize: 13, letterSpacing: "0.08em" }}>{player.name}</span>
                  {player.id === state.playerId && (
                    <span style={{ color: CYAN, fontSize: 9, letterSpacing: "0.22em" }}>YOU</span>
                  )}
                  {player.id !== state.playerId && !state.isHost && state.players[0]?.id === player.id && (
                    <span style={{ color: RED, fontSize: 9, letterSpacing: "0.22em" }}>HOST</span>
                  )}
                  {state.isHost && player.id !== state.playerId && (
                    <span style={{ color: "#555", fontSize: 9, letterSpacing: "0.22em" }}>GUEST</span>
                  )}
                  {state.isHost && player.id === state.playerId && (
                    <span style={{ color: RED, fontSize: 9, letterSpacing: "0.22em" }}>HOST</span>
                  )}
                </div>
              ))}
            </div>

            {/* Start or waiting */}
            {state.isHost ? (
              <button onClick={() => { audioManager.unlock(); onStartRace(); }} disabled={state.players.length < 1}
                style={{ ...btnRed, width: "100%", opacity: state.players.length < 1 ? 0.4 : 1 }}
                className="btn-glow">
                <IconPlay size={14} color="#fff" glow="#ffd2d2" className="icon-shine" />
                START RACE
              </button>
            ) : (
              <div style={{ background: PANEL, border: `1px solid ${BORDER_DIM}`, width: "100%",
                padding: "14px", textAlign: "center", color: "#555", fontSize: 11, letterSpacing: "0.22em" }}>
                WAITING FOR HOST TO START...
              </div>
            )}

            <button onClick={onBack} style={{ background: "none", border: "none", color: "#888",
              fontFamily: "var(--app-font-display)", fontSize: 11, letterSpacing: "0.18em", cursor: "pointer",
              display: "inline-flex", alignItems: "center", gap: 8 }}
              className="hover:text-white transition-colors">
              <IconArrowLeft size={12} color="#888" />
              LEAVE ROOM
            </button>
          </div>

        ) : view === "choose" ? (
          /* ── CHOOSE VIEW ── */
          <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%" }}>
            <button onClick={() => setView("create")} style={{ ...btnRed, width: "100%" }}
              className="btn-glow">
              <IconNetwork size={16} color="#fff" glow="#ffd2d2" className="icon-shine" />
              CREATE ROOM
            </button>
            <button onClick={() => setView("join")} style={{ ...btnCyan, width: "100%" }}
              className="btn-glow">
              <IconNetwork size={16} color={CYAN} glow={CYAN} className="icon-shine" />
              JOIN ROOM
            </button>
            <button onClick={onBack} style={{ background: "none", border: "none", color: "#888",
              fontFamily: "var(--app-font-display)", fontSize: 11, letterSpacing: "0.18em", cursor: "pointer",
              textTransform: "uppercase", marginTop: 4, display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              className="hover:text-white transition-colors">
              <IconArrowLeft size={12} color="#888" />
              BACK TO MENU
            </button>
          </div>

        ) : (
          /* ── CREATE / JOIN FORM ── */
          <div style={{ display: "flex", flexDirection: "column", gap: 12, width: "100%",
            background: PANEL, border: `1px solid ${BORDER_DIM}`, padding: "20px 18px" }}>

            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <label style={{ color: "#666", fontSize: 9, letterSpacing: "0.35em" }}>YOUR NAME</label>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name" maxLength={20} style={inputStyle} autoFocus/>
            </div>

            {view === "join" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <label style={{ color: "#666", fontSize: 9, letterSpacing: "0.35em" }}>ROOM CODE</label>
                <input type="text" value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
                  onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                  placeholder="XXXX" maxLength={4}
                  style={{ ...inputStyle, fontSize: 24, textAlign: "center", letterSpacing: "0.5em", color: CYAN }}/>
              </div>
            )}

            {view === "create" && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
                background: "rgba(0,0,0,0.4)", border: `1px solid rgba(255,255,255,0.08)` }}>
                <div style={{ width: 14, height: 14, background: map.trackColor, border: `1px solid ${map.accentColor}` }}/>
                <span style={{ color: "#555", fontSize: 10, letterSpacing: "0.15em" }}>
                  MAP: {map.name.toUpperCase()} · {map.difficulty.toUpperCase()}
                </span>
              </div>
            )}

            <button onClick={view === "create" ? handleCreate : handleJoin}
              disabled={!name.trim() || (view === "join" && code.length < 4)}
              style={{ ...btnRed, width: "100%", opacity: (!name.trim() || (view === "join" && code.length < 4)) ? 0.4 : 1 }}
              className="btn-glow">
              <IconNetwork size={16} color="#fff" glow="#ffd2d2" className="icon-shine" />
              {view === "create" ? "CREATE ROOM" : "JOIN ROOM"}
            </button>

            <button onClick={() => setView("choose")}
              style={{ background: "none", border: "none", color: "#888",
                fontFamily: "var(--app-font-display)", fontSize: 11, letterSpacing: "0.18em",
                cursor: "pointer", textTransform: "uppercase",
                display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              className="hover:text-white transition-colors">
              <IconArrowLeft size={12} color="#888" />
              BACK
            </button>
          </div>
        )}

        {/* ── Post-race results overlay ── */}
        {state.finishResults.length > 0 && state.roomCode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "rgba(5,5,14,0.92)", backdropFilter: "blur(8px)" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14,
              maxWidth: 380, width: "100%", padding: "32px 28px",
              background: PANEL, border: `1px solid ${BORDER_DIM}` }}>

              <h2 className="font-display" style={{ color: RED, fontSize: 36, fontWeight: 900, letterSpacing: "0.18em",
                textShadow: `0 0 24px ${RED}88`, margin: 0, display: "inline-flex", alignItems: "center", gap: 12 }}>
                <IconMedal size={28} color={RED} glow={RED} />
                RESULTS
              </h2>

              {state.finishResults.map((r) => (
                <div key={r.id} style={{ display: "flex", alignItems: "center", gap: 14, width: "100%",
                  padding: "10px 14px", background: "rgba(0,0,0,0.4)", border: `1px solid ${r.color}33` }}>
                  <span style={{ fontWeight: 900, fontSize: 20, width: 28, textAlign: "center",
                    color: r.place === 1 ? "#ffa726" : "#555" }}>
                    #{r.place}
                  </span>
                  <div style={{ width: 10, height: 10, borderRadius: "50%", background: r.color }}/>
                  <span style={{ flex: 1, color: "#c8d4e8", fontSize: 13 }}>
                    {r.name}{r.id === state.playerId ? " (you)" : ""}
                  </span>
                  <span style={{ color: r.place === 1 ? "#ffa726" : CYAN, fontSize: 13, fontWeight: 700 }}>
                    {formatTime(r.time)}
                  </span>
                </div>
              ))}

              <button onClick={onBack} style={{ ...btnCyan, width: "100%", marginTop: 8 }}
                className="btn-glow">
                <IconArrowLeft size={14} color={CYAN} glow={CYAN} className="icon-shine" />
                BACK TO MENU
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
