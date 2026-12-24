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

const wsMeta = new WeakMap<WebSocket, WsMeta>();

function send(ws: WebSocket, msg: object): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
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
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        send(ws, { type: "error", message: "Invalid JSON" });
        return;
      }

      const meta = wsMeta.get(ws)!;

      switch (msg.type) {
        case "create_room": {
          const name = (msg.name as string | undefined)?.slice(0, 20) || "Player";
          const mapId = (msg.mapId as string | undefined) || "neon-oval";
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
          const code = ((msg.code as string) || "").toUpperCase();
          const name = (msg.name as string | undefined)?.slice(0, 20) || "Player";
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
          const { x, y, z, rotY, lap } = msg as { x: number; y: number; z: number; rotY: number; lap: number };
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
          const time = msg.time as number;
          const place = markPlayerFinished(room, meta.playerId, time);
          broadcastAll(room, { type: "player_finished", playerId: meta.playerId, time, place });
          break;
        }

        default:
          send(ws, { type: "error", message: "Unknown message type" });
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
