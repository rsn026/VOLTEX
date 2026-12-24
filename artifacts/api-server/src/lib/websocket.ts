import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage } from "http";
import {
  createRoom,
  joinRoom,
  removePlayer,
  getRoom,
  getPlayerInfo,
  broadcast,
  broadcastAll,
  updatePlayerState,
  markPlayerFinished,
  startRace,
} from "./rooms.js";
import { logger } from "./logger.js";

interface WsMeta {
  roomCode: string | null;
  playerId: string | null;
}

type ClientMessage =
  | { type: "create_room"; name: string; mapId: string }
  | { type: "join_room"; code: string; name: string }
  | { type: "player_state"; x: number; y: number; z: number; rotY: number; lap: number }
  | { type: "start_race" }
  | { type: "player_finished"; time: number };

const ROOM_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{4}$/;
const MAP_IDS = new Set(["neon-oval", "desert-storm", "night-city", "glacier-run"]);
const MAX_POSITION = 10_000;
const MAX_ROTATION = 1_000;
const MAX_LAP = 100;
const MAX_RACE_TIME = 24 * 60 * 60 * 1_000;

const wsMeta = new WeakMap<WebSocket, WsMeta>();

function send(ws: WebSocket, msg: object): void {
  if (ws.readyState === WebSocket.OPEN) {
    try {
      ws.send(JSON.stringify(msg), (err) => {
        if (err) logger.warn({ err }, "Failed to send WebSocket message");
      });
    } catch (err) {
      logger.warn({ err }, "Failed to send WebSocket message");
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(message: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(message).every((key) => keys.includes(key));
}

function parsePlayerName(value: unknown): string | null {
  if (value === undefined) return "Player";
  if (typeof value !== "string") return null;
  const name = value.trim();
  if (name.length > 20 || /[\u0000-\u001f\u007f]/.test(name)) return null;
  return name || "Player";
}

function isFiniteInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function parseClientMessage(value: unknown): ClientMessage | null {
  if (!isRecord(value) || typeof value.type !== "string") return null;

  switch (value.type) {
    case "create_room": {
      if (!hasOnlyKeys(value, ["type", "name", "mapId"])) return null;
      const name = parsePlayerName(value.name);
      const mapId = value.mapId === undefined ? "neon-oval" : value.mapId;
      if (name === null || typeof mapId !== "string" || !MAP_IDS.has(mapId)) return null;
      return { type: "create_room", name, mapId };
    }

    case "join_room": {
      if (!hasOnlyKeys(value, ["type", "code", "name"])) return null;
      const name = parsePlayerName(value.name);
      if (name === null || typeof value.code !== "string") return null;
      const code = value.code.toUpperCase();
      if (!ROOM_CODE_PATTERN.test(code)) return null;
      return { type: "join_room", code, name };
    }

    case "player_state": {
      if (!hasOnlyKeys(value, ["type", "x", "y", "z", "rotY", "lap"])) return null;
      if (
        !isFiniteInRange(value.x, -MAX_POSITION, MAX_POSITION) ||
        !isFiniteInRange(value.y, -MAX_POSITION, MAX_POSITION) ||
        !isFiniteInRange(value.z, -MAX_POSITION, MAX_POSITION) ||
        !isFiniteInRange(value.rotY, -MAX_ROTATION, MAX_ROTATION) ||
        !isFiniteInRange(value.lap, 1, MAX_LAP) ||
        !Number.isInteger(value.lap)
      ) {
        return null;
      }
      return {
        type: "player_state",
        x: value.x,
        y: value.y,
        z: value.z,
        rotY: value.rotY,
        lap: value.lap,
      };
    }

    case "start_race":
      return hasOnlyKeys(value, ["type"]) ? { type: "start_race" } : null;

    case "player_finished":
      if (
        !hasOnlyKeys(value, ["type", "time"]) ||
        !isFiniteInRange(value.time, 1, MAX_RACE_TIME)
      ) {
        return null;
      }
      return { type: "player_finished", time: value.time };

    default:
      return null;
  }
}

export function createWssServer(heartbeatMs = 30_000): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true });

  // A dropped network never sends "close", which would leave a ghost racer.
  const alive = new WeakSet<WebSocket>();
  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!alive.has(ws)) {
        ws.terminate();
        continue;
      }
      alive.delete(ws);
      ws.ping();
    }
  }, heartbeatMs);
  heartbeat.unref();
  wss.on("close", () => clearInterval(heartbeat));

  wss.on("connection", (ws: WebSocket, _req: IncomingMessage) => {
    alive.add(ws);
    ws.on("pong", () => alive.add(ws));
    wsMeta.set(ws, { roomCode: null, playerId: null });

    ws.on("message", (raw) => {
      try {
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw.toString());
        } catch {
          send(ws, { type: "error", message: "Invalid JSON" });
          return;
        }

        const msg = parseClientMessage(parsed);
        if (!msg) {
          send(ws, { type: "error", message: "Invalid message" });
          return;
        }

        const meta = wsMeta.get(ws)!;

        switch (msg.type) {
          case "create_room": {
            const { name, mapId } = msg;
            const { room, player } = createRoom(ws, name, mapId);
            wsMeta.set(ws, { roomCode: room.code, playerId: player.id });
            send(ws, {
              type: "room_created",
              code: room.code,
              playerId: player.id,
              playerColor: player.color,
              mapId: room.mapId,
              players: [getPlayerInfo(player)],
            });
            logger.info({ code: room.code, name }, "Room created");
            break;
          }

          case "join_room": {
            const { code, name } = msg;
            const result = joinRoom(code, ws, name);
            if (!result) {
              send(ws, { type: "error", message: "Room not found or race already started" });
              return;
            }
            const { room, player } = result;
            wsMeta.set(ws, { roomCode: room.code, playerId: player.id });
            const allPlayers = Array.from(room.players.values()).map(getPlayerInfo);
            send(ws, {
              type: "room_joined",
              code: room.code,
              playerId: player.id,
              playerColor: player.color,
              mapId: room.mapId,
              hostId: room.hostId,
              players: allPlayers,
            });
            broadcast(room, { type: "player_joined", player: getPlayerInfo(player) }, player.id);
            logger.info({ code, name }, "Player joined room");
            break;
          }

          case "player_state": {
            if (!meta.roomCode || !meta.playerId) return;
            const room = getRoom(meta.roomCode);
            if (!room) return;
            const { x, y, z, rotY, lap } = msg;
            updatePlayerState(room, meta.playerId, x, y, z, rotY, lap);
            broadcast(room, { type: "player_state", playerId: meta.playerId, x, y, z, rotY, lap }, meta.playerId);
            break;
          }

          case "start_race": {
            if (!meta.roomCode || !meta.playerId) return;
            const room = getRoom(meta.roomCode);
            if (!room || room.hostId !== meta.playerId) return;
            startRace(room);
            broadcastAll(room, { type: "race_started" });
            logger.info({ code: meta.roomCode }, "Race started");
            break;
          }

          case "player_finished": {
            if (!meta.roomCode || !meta.playerId) return;
            const room = getRoom(meta.roomCode);
            if (!room) return;
            const { time } = msg;
            const place = markPlayerFinished(room, meta.playerId, time);
            broadcastAll(room, { type: "player_finished", playerId: meta.playerId, time, place });
            break;
          }
        }
      } catch (err) {
        logger.error({ err }, "Failed to handle WebSocket message");
        send(ws, { type: "error", message: "Could not handle message" });
      }
    });

    ws.on("close", () => {
      const meta = wsMeta.get(ws);
      if (!meta?.roomCode || !meta.playerId) return;
      const room = removePlayer(meta.roomCode, meta.playerId);
      if (room) {
        broadcastAll(room, {
          type: "player_left",
          playerId: meta.playerId,
          newHostId: room.hostId,
        });
      }
      logger.info({ playerId: meta.playerId, code: meta.roomCode }, "Player disconnected");
    });

    ws.on("error", (err) => {
      logger.error({ err }, "WebSocket error");
    });
  });

  return wss;
}
