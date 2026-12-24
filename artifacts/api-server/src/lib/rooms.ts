import type { WebSocket } from "ws";

export const PLAYER_COLORS = [
  "#ff3366",
  "#33ff99",
  "#ffaa00",
  "#00aaff",
  "#cc44ff",
  "#ffff44",
];

export interface PlayerInfo {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  lap: number;
  finished: boolean;
  finishTime?: number;
  finishPlace?: number;
}

interface RoomPlayer extends PlayerInfo {
  ws: WebSocket;
}

interface Room {
  code: string;
  hostId: string;
  mapId: string;
  players: Map<string, RoomPlayer>;
  raceStarted: boolean;
  finishCount: number;
}

const rooms = new Map<string, Room>();

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  if (rooms.has(code)) return generateCode();
  return code;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function createRoom(hostWs: WebSocket, hostName: string, mapId: string): { room: Room; player: RoomPlayer } {
  const code = generateCode();
  const id = generateId();
  const color = PLAYER_COLORS[0];

  const player: RoomPlayer = { id, name: hostName, color, ws: hostWs, x: 0, y: 0, z: 0, rotY: 0, lap: 1, finished: false };
  const room: Room = {
    code,
    hostId: id,
    mapId,
    players: new Map([[id, player]]),
    raceStarted: false,
    finishCount: 0,
  };

  rooms.set(code, room);
  return { room, player };
}

export function joinRoom(code: string, ws: WebSocket, name: string): { room: Room; player: RoomPlayer } | null {
  const room = rooms.get(code);
  if (!room) return null;
  if (room.raceStarted) return null;
  if (room.players.size >= PLAYER_COLORS.length) return null;

  const id = generateId();
  // A player may have left, so take the first colour nobody is using.
  const used = new Set([...room.players.values()].map((p) => p.color));
  const color = PLAYER_COLORS.find((c) => !used.has(c))!;
  const player: RoomPlayer = { id, name, color, ws, x: 0, y: 0, z: 0, rotY: 0, lap: 1, finished: false };
  room.players.set(id, player);

  return { room, player };
}

export function getRoom(code: string): Room | undefined {
  return rooms.get(code);
}

export function removePlayer(code: string, playerId: string): Room | undefined {
  const room = rooms.get(code);
  if (!room) return undefined;

  room.players.delete(playerId);

  if (room.players.size === 0) {
    rooms.delete(code);
    return undefined;
  }

  if (room.hostId === playerId) {
    const nextPlayer = room.players.values().next().value;
    if (nextPlayer) room.hostId = nextPlayer.id;
  }

  return room;
}

export function getPlayerInfo(player: RoomPlayer): PlayerInfo {
  const { ws: _ws, ...info } = player;
  return info;
}

export function broadcast(room: Room, message: object, excludeId?: string): void {
  const data = JSON.stringify(message);
  for (const [id, player] of room.players) {
    if (id === excludeId) continue;
    if (player.ws.readyState === 1) {
      player.ws.send(data);
    }
  }
}

export function broadcastAll(room: Room, message: object): void {
  broadcast(room, message);
}

export function updatePlayerState(
  room: Room,
  playerId: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  lap: number
): void {
  const player = room.players.get(playerId);
  if (player) {
    player.x = x;
    player.y = y;
    player.z = z;
    player.rotY = rotY;
    player.lap = lap;
  }
}

export function markPlayerFinished(room: Room, playerId: string, time: number): number {
  room.finishCount += 1;
  const place = room.finishCount;
  const player = room.players.get(playerId);
  if (player) {
    player.finished = true;
    player.finishTime = time;
    player.finishPlace = place;
  }
  return place;
}

export function startRace(room: Room): void {
  room.raceStarted = true;
}
