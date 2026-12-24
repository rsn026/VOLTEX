import { useEffect, useState } from "react";
import type { MultiplayerState } from "@/lib/useMultiplayer";
import { MAPS } from "@/lib/maps";
import { formatTime } from "@/lib/trackData";
import { audioManager } from "@/lib/audioManager";
import { rankColor } from "@/lib/theme";
import { TRACK_SVGS } from "@/components/TrackArt";
import { Button, Dot, Panel, SectionHead, Tag } from "@/components/vx/ui";
import { IconArrowLeft, IconMedal, IconNetwork, IconPlay, IconUsers } from "@/lib/icons";

interface MultiplayerLobbyPageProps {
  state: MultiplayerState;
  selectedMapId: string;
  onConnect: (name: string, action: "create" | "join", mapId: string, code?: string) => void;
  onStartRace: () => void;
  onBack: () => void;
}

function TrackCard({ mapId }: { mapId: string }) {
  const index = Math.max(0, MAPS.findIndex((m) => m.id === mapId));
  const map = MAPS[index];
  const Svg = TRACK_SVGS[index] ?? TRACK_SVGS[0];
  return (
    <div className="flex items-center gap-4">
      <span className="block aspect-[220/100] w-36 shrink-0 overflow-hidden rounded-sm border border-line bg-void">
        <Svg />
      </span>
      <span className="min-w-0">
        <span className="vx-heading block text-[15px]">{map.name}</span>
        <span className="block text-ink-2">{map.difficulty}</span>
      </span>
    </div>
  );
}

export default function MultiplayerLobbyPage({ state, selectedMapId, onConnect, onStartRace, onBack }: MultiplayerLobbyPageProps) {
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [view, setView] = useState<"choose" | "create" | "join">("choose");

  // Esc on the form steps back to Create / Join, like the form's own Back button.
  const onForm = view !== "choose" && !state.roomCode;
  useEffect(() => {
    if (!onForm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.target instanceof HTMLInputElement || document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setView("choose");
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onForm]);

  const canSubmit = !!name.trim() && (view === "create" || code.length === 4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    audioManager.unlock();
    if (view === "create") onConnect(name.trim(), "create", selectedMapId);
    else onConnect(name.trim(), "join", selectedMapId, code);
  };

  if (state.roomCode) {
    return (
      <>
        <Lobby state={state} selectedMapId={selectedMapId} onStartRace={onStartRace} onBack={onBack} />
        {state.finishResults.length > 0 && <Results state={state} onBack={onBack} />}
      </>
    );
  }

  if (view === "choose") {
    return (
      <div className="vx-page mx-auto flex max-w-[860px] flex-col justify-center gap-5">
        <div className="grid gap-4 sm:grid-cols-[1.25fr_1fr]">
          <button type="button" className="vx-panel flex min-h-[220px] flex-col p-6" data-selected onClick={() => setView("create")} data-testid="button-create-room">
            <IconNetwork size={38} color="var(--vx-cyan)" strokeWidth={1.5} />
            <span className="vx-heading mt-auto pt-6 text-xl">Create room</span>
            <span className="mt-1.5 text-[17px] text-ink-2">Host a race and get a code to share with friends.</span>
          </button>
          <button type="button" className="vx-panel flex min-h-[220px] flex-col p-6" onClick={() => setView("join")} data-testid="button-join-room">
            <IconUsers size={38} color="var(--vx-ink-2)" strokeWidth={1.5} />
            <span className="vx-heading mt-auto pt-6 text-xl">Join room</span>
            <span className="mt-1.5 text-[17px] text-ink-2">Enter a friend's 4-character code.</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="vx-page mx-auto flex max-w-[500px] flex-col justify-center">
      <Panel>
        <form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
          <h2 className="vx-heading text-xl">{view === "create" ? "Create room" : "Join room"}</h2>

          <label className="flex flex-col gap-1.5">
            <span className="vx-label">Your name</span>
            <input
              type="text"
              className="vx-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              maxLength={20}
              autoFocus
              data-testid="input-name"
            />
          </label>

          {view === "join" && (
            <label className="flex flex-col gap-1.5">
              <span className="vx-label">Room code</span>
              <input
                type="text"
                className="vx-input !font-mono !text-[28px] text-center uppercase !text-cy"
                style={{ letterSpacing: "0.4em", textIndent: "0.4em" }}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
                placeholder="XXXX"
                maxLength={4}
                autoComplete="off"
                data-testid="input-room-code"
              />
            </label>
          )}

          {view === "create" && (
            <div className="flex flex-col gap-2">
              <span className="vx-label">Track, as chosen in Free race</span>
              <TrackCard mapId={selectedMapId} />
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <Button variant="ghost" onClick={() => setView("choose")} data-testid="button-form-back">
              <IconArrowLeft size={16} />
              Back
            </Button>
            <Button type="submit" variant="primary" className="flex-1" disabled={!canSubmit} data-testid="button-submit-room">
              {view === "create" ? "Create room" : "Join room"}
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

function Lobby({ state, selectedMapId, onStartRace, onBack }: Omit<MultiplayerLobbyPageProps, "onConnect">) {
  return (
    <div className="vx-page mx-auto grid max-w-[1000px] content-center gap-6 md:grid-cols-[1fr_1fr]">
      <div className="flex flex-col gap-4">
        <Panel className="flex flex-col gap-2 p-6" style={{ "--edge": "color-mix(in srgb, var(--vx-cyan) 55%, transparent)" } as React.CSSProperties}>
          <span className="vx-label">Room code</span>
          <span className="select-text font-mono text-[clamp(52px,8vw,76px)] leading-none tracking-[0.12em] text-cy" data-testid="text-room-code">
            {state.roomCode}
          </span>
          <span className="text-ink-2">Share it with friends so they can join.</span>
        </Panel>
        <Panel className="p-4">
          <TrackCard mapId={state.mapId ?? selectedMapId} />
        </Panel>
      </div>

      <div className="flex flex-col gap-4">
        <SectionHead title="Racers" note={`${state.players.length} in the room`} />
        <Panel>
          <ul>
            {state.players.map((player, i) => {
              const isMe = player.id === state.playerId;
              const isHost = state.isHost ? isMe : i === 0;
              return (
                <li key={player.id} className="flex items-center gap-3 border-line/60 px-4 py-3 [&+&]:border-t" data-testid={`row-player-${player.id}`}>
                  <Dot color={player.color} />
                  <span className="min-w-0 flex-1 truncate text-[17px] font-semibold">{player.name}</span>
                  {isMe && <Tag color="var(--vx-cyan)">You</Tag>}
                  {isHost ? <Tag color="var(--vx-magenta)">Host</Tag> : !isMe && <Tag>Guest</Tag>}
                </li>
              );
            })}
          </ul>
        </Panel>

        {state.isHost ? (
          <Button
            variant="primary"
            size="lg"
            disabled={state.players.length < 1}
            onClick={() => {
              audioManager.unlock();
              onStartRace();
            }}
            data-testid="button-start-race"
          >
            <IconPlay size={18} />
            Start race
          </Button>
        ) : (
          <p className="border-l-[3px] border-cy py-1.5 pl-4 text-[17px] text-ink-2" role="status">
            Waiting for the host to start the race.
          </p>
        )}
        <Button variant="ghost" onClick={onBack} data-testid="button-leave-room">
          <IconArrowLeft size={16} />
          Leave room
        </Button>
      </div>
    </div>
  );
}

function Results({ state, onBack }: { state: MultiplayerState; onBack: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-void/90 p-4">
      <Panel className="flex w-full max-w-md flex-col gap-4 p-6">
        <h2 className="vx-heading text-2xl">Results</h2>
        <ol>
          {state.finishResults.map((r) => (
            <li key={r.id} className="flex items-center gap-3 border-line/60 py-3 [&+&]:border-t">
              <span className="vx-num grid w-8 place-items-center" style={{ color: rankColor(r.place) }}>
                {r.place <= 3 ? <IconMedal size={24} color={rankColor(r.place)} /> : r.place}
              </span>
              <Dot color={r.color} />
              <span className="min-w-0 flex-1 truncate font-semibold">{r.name}</span>
              {r.id === state.playerId && <Tag color="var(--vx-cyan)">You</Tag>}
              <span className="font-mono text-lg text-cy">{formatTime(r.time)}</span>
            </li>
          ))}
        </ol>
        <Button onClick={onBack} data-testid="button-results-menu">
          <IconArrowLeft size={16} />
          Back
        </Button>
      </Panel>
    </div>
  );
}
