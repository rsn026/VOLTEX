import { useState } from "react";
import type { MultiplayerState } from "@/lib/useMultiplayer";
import { MAPS } from "@/lib/maps";
import { formatTime } from "@/lib/trackData";

interface MultiplayerLobbyPageProps {
  state: MultiplayerState;
  selectedMapId: string;
  onConnect: (name: string, action: "create" | "join", mapId: string, code?: string) => void;
  onStartRace: () => void;
  onBack: () => void;
}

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

  const accentColor = "hsl(185 90% 55%)";
  const map = MAPS.find((m) => m.id === selectedMapId) ?? MAPS[0];

  const handleCreate = () => {
    if (!name.trim()) return;
    onConnect(name.trim(), "create", selectedMapId);
  };

  const handleJoin = () => {
    if (!name.trim() || code.length < 4) return;
    onConnect(name.trim(), "join", selectedMapId, code);
  };

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-background">
      {/* Grid background */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(hsl(270 80% 60% / 0.4) 1px, transparent 1px), linear-gradient(90deg, hsl(270 80% 60% / 0.4) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          transform: "perspective(400px) rotateX(60deg) translateY(-30%)",
          transformOrigin: "center bottom",
        }}
      />
      <div
        className="absolute w-96 h-96 rounded-full opacity-10 blur-3xl"
        style={{ background: "hsl(270 80% 60%)" }}
      />

      <div className="relative z-10 flex flex-col items-center gap-6 w-full max-w-md px-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-2">
          <p className="font-mono text-xs tracking-[0.4em] uppercase" style={{ color: "hsl(270 80% 70%)" }}>
            Multiplayer
          </p>
          <h1
            className="font-black font-mono text-4xl tracking-tight"
            style={{
              color: "hsl(270 80% 75%)",
              textShadow: "0 0 20px hsl(270 80% 60%), 0 0 60px hsl(270 80% 60% / 0.4)",
            }}
          >
            HYPER DRIVE
          </h1>
        </div>

        {/* Error */}
        {state.error && (
          <div
            className="w-full px-4 py-3 font-mono text-sm text-center"
            style={{ background: "hsl(0 70% 15%)", border: "1px solid hsl(0 70% 40%)", color: "hsl(0 80% 70%)" }}
          >
            {state.error}
          </div>
        )}

        {/* In lobby after connecting */}
        {state.roomCode ? (
          <div className="flex flex-col items-center gap-5 w-full">
            {/* Room code */}
            <div
              className="flex flex-col items-center gap-2 w-full py-4"
              style={{ background: "hsl(234 25% 10%)", border: "1px solid hsl(270 80% 60% / 0.4)" }}
            >
              <span className="font-mono text-xs tracking-widest uppercase" style={{ color: "hsl(220 15% 45%)" }}>
                Room Code — Share with friends
              </span>
              <span
                className="font-mono font-black text-5xl tracking-[0.3em]"
                style={{ color: "hsl(270 80% 75%)", textShadow: "0 0 20px hsl(270 80% 60%)" }}
              >
                {state.roomCode}
              </span>
              <span className="font-mono text-xs" style={{ color: "hsl(220 15% 35%)" }}>
                Map: {map.name} · {map.difficulty}
              </span>
            </div>

            {/* Players list */}
            <div className="flex flex-col gap-2 w-full">
              <p className="font-mono text-xs tracking-widest uppercase" style={{ color: "hsl(220 15% 45%)" }}>
                Players ({state.players.length})
              </p>
              {state.players.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center gap-3 px-4 py-3"
                  style={{
                    background: "hsl(234 25% 11%)",
                    border: `1px solid ${player.color}44`,
                  }}
                >
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ background: player.color, boxShadow: `0 0 8px ${player.color}` }}
                  />
                  <span className="font-mono text-sm flex-1" style={{ color: "hsl(210 20% 85%)" }}>
                    {player.name}
                  </span>
                  {player.id === state.playerId && (
                    <span className="font-mono text-xs" style={{ color: "hsl(220 15% 40%)" }}>
                      YOU
                    </span>
                  )}
                  {player.id !== state.playerId &&
                    !state.isHost &&
                    state.players[0]?.id === player.id && (
                      <span className="font-mono text-xs" style={{ color: "hsl(270 80% 70%)" }}>
                        HOST
                      </span>
                    )}
                  {state.isHost && player.id !== state.playerId && (
                    <span className="font-mono text-xs" style={{ color: "hsl(220 15% 40%)" }}>
                      GUEST
                    </span>
                  )}
                  {state.isHost && player.id === state.playerId && (
                    <span className="font-mono text-xs" style={{ color: "hsl(270 80% 70%)" }}>
                      HOST
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Start or waiting */}
            {state.isHost ? (
              <button
                onClick={onStartRace}
                disabled={state.players.length < 1}
                className="w-full py-4 font-mono font-bold text-lg tracking-widest uppercase transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: "hsl(270 80% 60%)",
                  color: "hsl(210 20% 95%)",
                  clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
                  boxShadow: "0 0 30px hsl(270 80% 60% / 0.5)",
                }}
              >
                Start Race
              </button>
            ) : (
              <div
                className="w-full py-4 font-mono text-center text-sm tracking-widest"
                style={{ color: "hsl(220 15% 45%)", border: "1px solid hsl(230 25% 20%)" }}
              >
                Waiting for host to start...
              </div>
            )}

            <button
              onClick={onBack}
              className="font-mono text-sm tracking-widest transition-all hover:opacity-70"
              style={{ color: "hsl(220 15% 40%)" }}
            >
              ← Leave Room
            </button>
          </div>
        ) : view === "choose" ? (
          <div className="flex flex-col gap-4 w-full">
            <button
              onClick={() => setView("create")}
              className="w-full py-4 font-mono font-bold text-base tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
              style={{
                background: "hsl(270 80% 60%)",
                color: "hsl(210 20% 95%)",
                clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
                boxShadow: "0 0 20px hsl(270 80% 60% / 0.4)",
              }}
            >
              Create Room
            </button>
            <button
              onClick={() => setView("join")}
              className="w-full py-4 font-mono font-bold text-base tracking-widest uppercase transition-all hover:scale-105 active:scale-95"
              style={{
                background: "transparent",
                color: accentColor,
                border: "1px solid hsl(185 90% 55% / 0.5)",
                clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              }}
            >
              Join Room
            </button>
            <button
              onClick={onBack}
              className="font-mono text-sm tracking-widest transition-all hover:opacity-70 pt-2"
              style={{ color: "hsl(220 15% 40%)" }}
            >
              ← Back to Menu
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-4 w-full">
            <div className="flex flex-col gap-2">
              <label className="font-mono text-xs tracking-widest uppercase" style={{ color: "hsl(220 15% 45%)" }}>
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                maxLength={20}
                className="w-full px-4 py-3 font-mono text-base outline-none"
                style={{
                  background: "hsl(234 25% 12%)",
                  border: "1px solid hsl(270 80% 60% / 0.4)",
                  color: "hsl(210 20% 90%)",
                }}
                autoFocus
              />
            </div>

            {view === "join" && (
              <div className="flex flex-col gap-2">
                <label className="font-mono text-xs tracking-widest uppercase" style={{ color: "hsl(220 15% 45%)" }}>
                  Room Code
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
                  onKeyDown={(e) => e.key === "Enter" && handleJoin()}
                  placeholder="XXXX"
                  maxLength={4}
                  className="w-full px-4 py-3 font-mono text-2xl text-center tracking-[0.5em] outline-none uppercase"
                  style={{
                    background: "hsl(234 25% 12%)",
                    border: "1px solid hsl(270 80% 60% / 0.4)",
                    color: "hsl(270 80% 80%)",
                  }}
                />
              </div>
            )}

            {view === "create" && (
              <div
                className="flex items-center gap-3 px-3 py-2"
                style={{ background: "hsl(234 25% 10%)", border: "1px solid hsl(230 25% 20%)" }}
              >
                <div className="w-4 h-4 flex-shrink-0" style={{ background: map.trackColor, border: `1px solid ${map.accentColor}` }} />
                <span className="font-mono text-xs" style={{ color: "hsl(220 15% 50%)" }}>
                  Map: {map.name} · {map.difficulty}
                </span>
              </div>
            )}

            <button
              onClick={view === "create" ? handleCreate : handleJoin}
              disabled={!name.trim() || (view === "join" && code.length < 4)}
              className="w-full py-4 font-mono font-bold text-base tracking-widest uppercase transition-all hover:scale-105 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: "hsl(270 80% 60%)",
                color: "hsl(210 20% 95%)",
                clipPath: "polygon(12px 0%, 100% 0%, calc(100% - 12px) 100%, 0% 100%)",
              }}
            >
              {view === "create" ? "Create Room" : "Join Room"}
            </button>

            <button
              onClick={() => setView("choose")}
              className="font-mono text-sm tracking-widest transition-all hover:opacity-70"
              style={{ color: "hsl(220 15% 40%)" }}
            >
              ← Back
            </button>
          </div>
        )}

        {/* Finish results overlay (shown after race ends in multiplayer) */}
        {state.finishResults.length > 0 && state.roomCode && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center"
            style={{ background: "hsl(234 25% 5% / 0.9)", backdropFilter: "blur(6px)" }}
          >
            <div className="flex flex-col items-center gap-5 max-w-sm w-full px-6">
              <h2
                className="font-black font-mono text-4xl"
                style={{ color: "hsl(45 100% 55%)", textShadow: "0 0 30px hsl(45 100% 55%)" }}
              >
                RESULTS
              </h2>
              {state.finishResults.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-4 w-full px-4 py-3"
                  style={{ background: "hsl(234 25% 10%)", border: `1px solid ${r.color}44` }}
                >
                  <span
                    className="font-mono font-black text-2xl w-8 text-center"
                    style={{ color: r.place === 1 ? "hsl(45 100% 55%)" : "hsl(220 15% 50%)" }}
                  >
                    #{r.place}
                  </span>
                  <div className="w-3 h-3 rounded-full" style={{ background: r.color }} />
                  <span className="font-mono text-sm flex-1" style={{ color: "hsl(210 20% 85%)" }}>
                    {r.name}
                    {r.id === state.playerId ? " (you)" : ""}
                  </span>
                  <span className="font-mono text-sm tabular-nums" style={{ color: r.color }}>
                    {formatTime(r.time)}
                  </span>
                </div>
              ))}
              <button
                onClick={onBack}
                className="w-full py-3 font-mono font-bold tracking-widest uppercase transition-all hover:scale-105"
                style={{
                  background: "transparent",
                  color: accentColor,
                  border: "1px solid hsl(185 90% 55% / 0.5)",
                  clipPath: "polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%)",
                }}
              >
                Back to Menu
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
