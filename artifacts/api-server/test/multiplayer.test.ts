import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { once } from "node:events";
import { after, before, test } from "node:test";
import WebSocket from "ws";
import { createWssServer } from "../src/lib/websocket";
import { getRoom } from "../src/lib/rooms";

const server = http.createServer();
const wss = createWssServer(100);
server.on("upgrade", (req, socket, head) =>
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req)),
);
before(async () => {
  server.listen(0);
  await once(server, "listening");
});
after(() => {
  wss.clients.forEach((ws) => ws.terminate());
  wss.close();
  server.close();
});

async function client(options: WebSocket.ClientOptions = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${(server.address() as AddressInfo).port}`, options);
  const inbox: any[] = [];
  ws.on("message", (raw) => inbox.push(JSON.parse(raw.toString())));
  await once(ws, "open");
  return {
    ws,
    send: (msg: object) => ws.send(JSON.stringify(msg)),
    async next(type: string): Promise<any> {
      for (;;) {
        const i = inbox.findIndex((m) => m.type === type);
        if (i >= 0) return inbox.splice(0, i + 1)[i];
        await once(ws, "message");
      }
    },
  };
}

test("leaving a race updates the others, and rooms can be rejoined", { timeout: 10_000 }, async () => {
  const host = await client();
  host.send({ type: "create_room", name: "host" });
  const room = await host.next("room_created");
  const guest = await client();
  guest.send({ type: "join_room", code: room.code, name: "guest" });
  const joined = await guest.next("room_joined");
  const third = await client();
  third.send({ type: "join_room", code: room.code, name: "third" });
  await third.next("room_joined");

  // In the lobby: leave, rejoin, and keep a colour of your own.
  guest.ws.close();
  assert.equal((await host.next("player_left")).playerId, joined.playerId);
  const back = await client();
  back.send({ type: "join_room", code: room.code, name: "guest" });
  const players = (await back.next("room_joined")).players;
  assert.equal(players.length, 3);
  assert.equal(new Set(players.map((p: any) => p.color)).size, 3);

  // Mid-race: the host leaves, someone else takes over, no ghost stays behind.
  host.send({ type: "start_race" });
  await third.next("race_started");
  host.ws.close();
  const left = await third.next("player_left");
  assert.equal(left.playerId, room.playerId);
  assert.notEqual(left.newHostId, room.playerId);
  assert.equal(getRoom(room.code)?.players.size, 2);

  third.ws.close();
  back.ws.close();
  while (getRoom(room.code)) await new Promise((r) => setTimeout(r, 20));

  back.ws.removeAllListeners();
  const again = await client();
  again.send({ type: "create_room", name: "guest" });
  assert.ok((await again.next("room_created")).code);
  again.ws.close();
});

test("a racer whose connection silently dies is removed", { timeout: 10_000 }, async () => {
  const host = await client();
  host.send({ type: "create_room", name: "host" });
  const room = await host.next("room_created");
  const dead = await client({ autoPong: false });
  dead.send({ type: "join_room", code: room.code, name: "dead" });
  const joined = await dead.next("room_joined");
  assert.equal((await host.next("player_left")).playerId, joined.playerId);
  assert.equal(getRoom(room.code)?.players.size, 1);
  host.ws.close();
});
