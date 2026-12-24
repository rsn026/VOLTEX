import { useRef, useState, useCallback } from "react";

export interface MultiplayerPlayer {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  lap: number;
  finished: boolean;
  finishPlace?: number;
}

export interface FinishResult {
  id: string;
  name: string;
  color: string;
  time: number;
  place: number;
}

export interface MultiplayerState {
  connected: boolean;
  roomCode: string | null;
  playerId: string | null;
  playerColor: string | null;
  playerName: string | null;
  players: MultiplayerPlayer[];
  isHost: boolean;
  raceStarted: boolean;
  finishResults: FinishResult[];
  error: string | null;
  mapId: string | null;
}

const INITIAL_STATE: MultiplayerState = {
  connected: false,
  roomCode: null,
  playerId: null,
  playerColor: null,
  playerName: null,
  players: [],
  isHost: false,
  raceStarted: false,
  finishResults: [],
  error: null,
  mapId: null,
};

export interface UseMultiplayerReturn {
  state: MultiplayerState;
  connect: (name: string, action: "create" | "join", mapId: string, code?: string) => void;
  disconnect: () => void;
  startRace: () => void;
  sendPlayerState: (x: number, y: number, z: number, rotY: number, lap: number) => void;
  sendFinished: (time: number) => void;
  resetRace: () => void;
}

function buildWsUrl(): string {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/api/ws`;
}

export function useMultiplayer(): UseMultiplayerReturn {
  const [state, setState] = useState<MultiplayerState>(INITIAL_STATE);
  const wsRef = useRef<WebSocket | null>(null);
  const stateRef = useRef<MultiplayerState>(INITIAL_STATE);

  const updateState = useCallback((patch: Partial<MultiplayerState>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      stateRef.current = next;
      return next;
    });
  }, []);

  const send = useCallback((msg: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(
    (name: string, action: "create" | "join", mapId: string, code?: string) => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }

      const ws = new WebSocket(buildWsUrl());
      wsRef.current = ws;

      // Events from a socket we have left must not touch the current room.
      ws.onopen = () => {
        if (wsRef.current !== ws) return;
        updateState({ connected: true, error: null, playerName: name });
        if (action === "create") {
          ws.send(JSON.stringify({ type: "create_room", name, mapId }));
        } else {
          ws.send(JSON.stringify({ type: "join_room", code: code?.toUpperCase(), name }));
        }
      };

      ws.onmessage = (evt) => {
        if (wsRef.current !== ws) return;
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(evt.data as string) as Record<string, unknown>;
        } catch {
          return;
        }

        const cur = stateRef.current;

        switch (msg.type) {
          case "room_created":
            updateState({
              roomCode: msg.code as string,
              playerId: msg.playerId as string,
              playerColor: msg.playerColor as string,
              isHost: true,
              mapId: msg.mapId as string,
              players: (msg.players as MultiplayerPlayer[]) ?? [],
            });
            break;

          case "room_joined":
            updateState({
              roomCode: msg.code as string,
              playerId: msg.playerId as string,
              playerColor: msg.playerColor as string,
              isHost: (msg.hostId as string) === (msg.playerId as string),
              mapId: msg.mapId as string,
              players: (msg.players as MultiplayerPlayer[]) ?? [],
            });
            break;

          case "player_joined": {
            const p = msg.player as MultiplayerPlayer;
            updateState({ players: [...cur.players, p] });
            break;
          }

          case "player_left": {
            const leftId = msg.playerId as string;
            const newHostId = msg.newHostId as string | undefined;
            updateState({
              players: cur.players.filter((p) => p.id !== leftId),
              isHost: newHostId === cur.playerId ? true : cur.isHost,
            });
            break;
          }

          case "player_state": {
            const { playerId, x, y, z, rotY, lap } = msg as {
              playerId: string; x: number; y: number; z: number; rotY: number; lap: number;
            };
            updateState({
              players: cur.players.map((p) =>
                p.id === playerId ? { ...p, x, y, z, rotY, lap } : p
              ),
            });
            break;
          }

          case "race_started":
            updateState({ raceStarted: true });
            break;

          case "player_finished": {
            const { playerId, time, place } = msg as { playerId: string; time: number; place: number };
            const finisher = cur.players.find((p) => p.id === playerId);
            const newResult: FinishResult = {
              id: playerId,
              name: finisher?.name ?? "Unknown",
              color: finisher?.color ?? "#ffffff",
              time,
              place,
            };
            updateState({
              players: cur.players.map((p) =>
                p.id === playerId ? { ...p, finished: true, finishPlace: place } : p
              ),
              finishResults: [...cur.finishResults, newResult].sort((a, b) => a.place - b.place),
            });
            break;
          }

          case "error":
            updateState({ error: (msg.message as string) ?? "Unknown error" });
            break;
        }
      };

      ws.onerror = () => {
        if (wsRef.current !== ws) return;
        updateState({ error: "Connection failed. Is the server running?", connected: false });
      };

      ws.onclose = () => {
        if (wsRef.current !== ws) return;
        updateState({ connected: false });
      };
    },
    [updateState]
  );

  const disconnect = useCallback(() => {
    wsRef.current?.close();
    wsRef.current = null;
    stateRef.current = INITIAL_STATE;
    setState(INITIAL_STATE);
  }, []);

  const startRace = useCallback(() => {
    send({ type: "start_race" });
  }, [send]);

  const sendPlayerState = useCallback(
    (x: number, y: number, z: number, rotY: number, lap: number) => {
      send({ type: "player_state", x, y, z, rotY, lap });
    },
    [send]
  );

  const sendFinished = useCallback(
    (time: number) => {
      send({ type: "player_finished", time });
    },
    [send]
  );

  const resetRace = useCallback(() => {
    updateState({ raceStarted: false, finishResults: [] });
  }, [updateState]);

  return { state, connect, disconnect, startRace, sendPlayerState, sendFinished, resetRace };
}
