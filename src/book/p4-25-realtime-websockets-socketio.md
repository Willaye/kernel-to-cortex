# Chapter 25: Real-Time Systems with WebSockets and Socket.IO

Every API you have built so far in Part IV works the same way: the client asks, the server answers, and the conversation ends. That model is perfect for "show me donors in Lahore" or "save this prescription". It is a poor fit for "show me where every NOX device is right now", "tell the admin the moment a device's battery drops below 10%" or "lock this phone immediately". In those cases the server knows something new and needs to tell the client, without waiting to be asked. That is what **real-time** means in web and mobile development: the server can push data to clients the moment it changes.

Real-time features are everywhere in professional work. Chat, typing indicators, live dashboards, delivery and taxi tracking, multiplayer games, collaborative editors, stock tickers, auction bids, live notifications and IoT control panels all depend on it. They are also where many backend bugs hide, because a long-lived connection behaves very differently from a short request. It can drop silently on a mobile network, reconnect to a different server, deliver a message twice or not at all, and hold memory on the server for hours.

This chapter goes from the raw WebSocket protocol, byte by byte, up to a production Socket.IO system for NOX: authenticated devices and dashboards, rooms per device and group, throttled GPS updates, last known locations in PostgreSQL, remote lock commands with acknowledgements, offline fallbacks, Redis-backed scaling across several servers, rate limiting and automated tests. The NestJS code continues from Chapters 23 and 24: **NestJS 12** in a CommonJS project, **Prisma 7** with the client generated into `src/generated/prisma`, and the JWT access tokens from section 24.4.

**What you will learn in this chapter**

- Why plain HTTP cannot push, and how polling, long polling, Server-Sent Events and WebSockets each try to solve that
- The WebSocket protocol in depth: the upgrade handshake, frames, opcodes, masking, ping/pong and close codes
- How Socket.IO is built on top of Engine.IO, with transports, upgrades, heartbeats and its own packet format
- Events with `emit` and `on`, acknowledgements and timeouts, broadcasting, rooms and namespaces
- Socket middleware and authenticating sockets with JWTs, including token expiry and refresh
- NestJS gateways: `@WebSocketGateway`, `@SubscribeMessage`, `@ConnectedSocket`, `@MessageBody`, lifecycle hooks, pipes, guards, filters and services
- Socket clients in Flutter (`socket_io_client`) and in React/Next.js (`socket.io-client`), with reconnects and clean disposal
- Designing event names and payloads, with shared TypeScript types
- Presence and online status that works with several devices per user
- Live location tracking for NOX: throttling GPS updates, rooms, storing the last known location and history
- Delivery guarantees, idempotency, offline handling and connection state recovery
- Scaling across servers with the Redis adapter, sticky sessions and Nginx
- Choosing between Socket.IO, raw WebSocket, SSE and FCM push notifications
- Security, rate limiting, debugging and testing real-time code

> **Analogy:** Throughout this chapter, think of a real-time system as **an emergency dispatch control room**. An ordinary HTTP API is a **post office counter**: you queue, ask one question, get one answer and leave. A WebSocket is an **open radio channel** between the control room and one vehicle: once the channel is open, either side can talk at any moment. Socket.IO is the **whole radio system**: it chooses the frequency that works, does regular **radio checks** ("control to unit 7, do you read?"), re-tunes automatically when a vehicle drives out of range, and lets the dispatcher say "**copy that**" to confirm a message arrived. **Rooms** are talk groups ("all units in Lahore", "unit 7 only"). **Namespaces** are separate radio systems in the same building, one for vehicles and one for supervisors. The **Redis adapter** is the telephone line between several control rooms, so a message from the Lahore room reaches a vehicle tuned to the Karachi room. We return to this control room in every section.

## 25.1 The problem: HTTP cannot push

HTTP, as you learned in Chapter 2 (The Internet and the Web), is a **request-response** protocol. The client always speaks first. The server can only answer a request it has received. There is no standard way for a server to say "something happened" to a client that did not ask.

```text
Normal HTTP: the client must ask every time

  Flutter app                          NestJS API
      │   GET /devices/7/location          │
      │ ─────────────────────────────────► │
      │   200 { lat, lng }                 │
      │ ◄───────────────────────────────── │
      │                                    │  device 7 moves...
      │        (silence: the server        │  battery drops...
      │         cannot start talking)      │  lock requested...
      │                                    │
```

Developers invented several workarounds before a proper solution existed.

### Short polling

The client asks again and again on a timer, for example every 5 seconds.

```typescript
// Short polling: simple, but wasteful
setInterval(async () => {
  const res = await fetch('/api/v1/devices/7/location');
  const location = await res.json();
  drawMarker(location);
}, 5000);
```

Short polling is easy and works everywhere. Its problems grow with scale. Most requests return "nothing changed", yet each one carries full HTTP headers, authentication and a database query. Updates arrive up to 5 seconds late. With 10,000 NOX devices on the admin map, polling every 5 seconds is 2,000 requests per second of mostly empty answers.

### Long polling

The client sends a request, and the server **holds it open** until it has something to say (or until a timeout, such as 25 seconds). When the answer arrives, the client immediately sends the next request.

```text
Long polling: the server delays its answer

  Client                                Server
    │  GET /updates  ───────────────────► │  (holds the request open)
    │                                     │  ... 12 s later: an alert
    │  ◄──────────────── 200 [alert]      │
    │  GET /updates  ───────────────────► │  (holds it open again)
    │                                     │  ... 25 s, nothing new
    │  ◄──────────────── 204 No Content   │
    │  GET /updates  ───────────────────► │
```

Updates now arrive almost instantly, and there are fewer empty responses. But every message still costs a full HTTP request, the server holds one open request per client, and messages from the client to the server need separate requests.

> **The problem it solved:** In the mid-2000s, web apps such as Gmail and early chat sites wanted live updates, and browsers offered nothing but HTTP. Developers combined long polling, hidden iframes and other tricks, a family of techniques nicknamed **Comet**. They worked, but they were fragile, heavy on servers and different in every browser. The **WebSocket** protocol was designed to replace all of them with one long-lived, two-way connection that starts as HTTP. It was standardised by the IETF as **RFC 6455** in 2011, and the browser `WebSocket` API was standardised alongside it. In 2010, while browser support was still patchy, **Guillermo Rauch** created **Socket.IO**, a library that gave developers one simple event API and quietly picked the best transport each browser supported. Socket.IO kept its place after WebSockets became universal, because it also solved reconnection, acknowledgements, rooms and broadcasting, which raw WebSockets leave to you.

### Server-Sent Events and WebSockets

Two standard technologies finally solved server push properly.

- **Server-Sent Events (SSE)**: the client opens one ordinary HTTP request, and the server keeps the response open and writes text events into it whenever it wants. Data flows **one way**, from server to client. The browser's `EventSource` API reconnects automatically. Section 25.17 shows SSE in NestJS.
- **WebSocket**: the client opens an HTTP request that asks to **upgrade** the connection. After the upgrade, the same TCP connection becomes a **two-way message channel**. Either side can send a message at any time, with only a few bytes of overhead per message.

```text
One WebSocket connection, many messages in both directions

  Client                                Server
    │  HTTP GET + Upgrade: websocket ───► │
    │  ◄──────── 101 Switching Protocols  │
    │══════════ one open TCP connection ══│
    │  ◄──────────── location {7, ...}    │
    │  ◄──────────── location {7, ...}    │
    │  command:ack {id: 91} ────────────► │
    │  ◄──────────── alert {battery: 9}   │
    │                 ...                 │
```

> **Difference:** **short polling vs long polling.** Short polling asks on a fixed timer and the server answers immediately, even when there is nothing new. Long polling asks once and the server waits to answer until there is news. Short polling wastes requests and adds delay; long polling is near-instant but still costs one HTTP request per message. Both are fallbacks today. Socket.IO uses long polling as its first, always-works transport.

> **Difference:** **real-time vs "fast".** A fast API answers quickly when asked. A real-time system tells you without being asked. A 20 ms REST endpoint polled every 10 seconds is fast but not real-time: the user can still see data that is 10 seconds old.

### Where real-time fits in your projects

| Project | Real-time need | Best tool (section 25.17 explains why) |
|---|---|---|
| **NOX** | Live GPS on the admin map, device online/offline, alerts, remote lock/unlock | Socket.IO, plus FCM to wake offline devices |
| **BloodBridge** | Tell nearby donors about an urgent request, even when the app is closed | FCM push; optionally Socket.IO for "request accepted" in an open app |
| **Pillpoint** | Stock counts changing while a pharmacist edits them | SSE or Socket.IO on the dashboard; plain REST for customers |
| **ScamShield AI** | Stream the AI's explanation as it is generated | SSE (streaming responses, Volume 2, Chapter 6) |
| **Portfolio** | None; the contact form hands off to WhatsApp | No real-time needed |

> **Key idea:** Real-time is a cost, not a default. A long-lived connection uses server memory, battery and complexity. Use it where users must see changes within a second or two, and use plain HTTP everywhere else.

> **In one line:** HTTP can only answer; real-time systems keep a channel open so the server can speak first.

> **From the past:** In 2008 Facebook launched Facebook Chat to its whole user base, years before browsers had WebSockets. The browser kept a long-polling request open, and the server answered it as soon as a message or a friend's online status arrived. Facebook's engineers wrote that ordinary web servers could not hold that many idle connections cheaply, so they built the chat servers in Erlang, a language designed for telephone switches with huge numbers of lightweight processes. The lesson for you: long polling can work at very large scale, but every open connection is a cost that your server design must plan for. WebSockets made the connection cheaper, but the planning is still your job.

## 25.2 The WebSocket protocol in depth

You will rarely write WebSocket frames by hand, but understanding the protocol makes every Socket.IO problem easier to debug: why a proxy breaks the connection, why a mobile client "disconnects" after 30 seconds, or why a browser cannot send custom headers.

### The opening handshake

A WebSocket connection starts as an ordinary HTTP/1.1 `GET` request. The client asks the server to switch protocols.

```text
GET /socket HTTP/1.1
Host: api.nox.example.com
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==
Sec-WebSocket-Version: 13
Origin: https://admin.nox.example.com
```

| Header | Meaning |
|---|---|
| `Upgrade: websocket` | "I want to stop speaking HTTP on this connection and speak WebSocket" |
| `Connection: Upgrade` | Tells every hop that this request is an upgrade request |
| `Sec-WebSocket-Key` | 16 random bytes in Base64, new for each connection |
| `Sec-WebSocket-Version: 13` | The only version in use (RFC 6455) |
| `Origin` | The page that opened the connection; servers check it to block other websites |

If the server agrees, it answers with status **101 Switching Protocols**:

```text
HTTP/1.1 101 Switching Protocols
Upgrade: websocket
Connection: Upgrade
Sec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
```

After this response, there is no more HTTP on that connection. The same TCP socket now carries WebSocket **frames** in both directions until one side closes it.

The `Sec-WebSocket-Accept` value proves the server really understands WebSockets (and is not an old cache replaying a response). The server appends a fixed string from the RFC to the client's key, hashes it with SHA-1 and encodes the result in Base64.

```bash
# Reproduce the RFC 6455 example: prints s3pPLMBiTxaQ9kYGzzhZRbK+xOo=
node -e "
const key = 'dGhlIHNhbXBsZSBub25jZQ==';
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';  // fixed by the RFC
console.log(require('node:crypto').createHash('sha1').update(key + GUID).digest('base64'));
"
```

> **Note:** The key and accept hash are **not** security. They only stop confused proxies and caches from mistaking a WebSocket for a normal HTTP exchange. Authentication and encryption come from your token and from TLS (`wss://`).

> **Common mistake:** Expecting to send an `Authorization` header from a browser WebSocket. The browser `WebSocket` API does not let JavaScript set custom headers on the handshake. Native clients (Flutter on Android/iOS, Node) can, but browsers cannot. That is why Socket.IO sends the token in its own **auth** payload after the connection opens (section 25.7), and why raw WebSocket apps often pass a short-lived token in the query string or in the first message.

### `ws://` and `wss://`

| Scheme | Runs over | Default port | Use |
|---|---|---|---|
| `ws://` | Plain TCP | 80 | Local development only |
| `wss://` | TLS (like HTTPS) | 443 | Always in production |

> **Warning:** Never use `ws://` in production. Without TLS, anyone on the same Wi-Fi or mobile network path can read every location update and inject fake commands such as "unlock device 7". It also fails in practice: an HTTPS page is not allowed to open a `ws://` connection (mixed content), and many mobile networks and corporate proxies break unencrypted WebSocket traffic.

### Frames

After the handshake, data travels in **frames**. A frame is a small header followed by the payload. One message can be split into several frames, but usually one message is one frame.

```text
A WebSocket frame (sizes in bits)

  ┌─────┬──────┬────────┬──────┬─────────────┬────────────────────┐
  │ FIN │ RSV  │ opcode │ MASK │ payload len │ extended length    │
  │  1  │ 1+1+1│   4    │  1   │      7      │ 0, 16 or 64 bits   │
  ├─────┴──────┴────────┴──────┴─────────────┴────────────────────┤
  │ masking key: 32 bits (only present when MASK = 1)             │
  ├───────────────────────────────────────────────────────────────┤
  │ payload data: the message bytes (masked if MASK = 1)          │
  └───────────────────────────────────────────────────────────────┘
```

| Field | Meaning |
|---|---|
| **FIN** | 1 if this is the last frame of the message |
| **RSV1-3** | Reserved for extensions; RSV1 marks a compressed frame (`permessage-deflate`) |
| **opcode** | What kind of frame this is (table below) |
| **MASK** | 1 if the payload is masked; every client-to-server frame must be masked |
| **payload len** | 0-125 is the real length; 126 means "the next 16 bits hold the length"; 127 means "the next 64 bits hold it" |
| **masking key** | 4 random bytes the client uses to XOR the payload |

A short message such as `{"lat":31.5}` therefore costs only 2 bytes of header from the server, or 6 bytes from the client (2 + 4 for the mask). Compare that with several hundred bytes of headers for every HTTP request.

| Opcode | Frame type | Purpose |
|---|---|---|
| `0x0` | Continuation | The next piece of a fragmented message |
| `0x1` | Text | UTF-8 text, for example JSON |
| `0x2` | Binary | Raw bytes, for example an image or Protocol Buffers |
| `0x8` | Close | Start or confirm closing the connection |
| `0x9` | Ping | "Are you still there?" |
| `0xA` | Pong | "Yes, I am" (the reply to a ping) |

> **Note:** Masking exists because of an attack on old proxies, not to hide data. If a malicious web page could send exact bytes of its choice, it could trick a badly written proxy cache into storing a fake HTTP response. XORing every client frame with random bytes makes the bytes unpredictable to the page. Masking is not encryption; TLS is.

### Ping, pong and dead connections

TCP does not tell you when the other side disappears. If a phone loses signal in a tunnel or the battery dies, no "goodbye" packet is ever sent. The server still thinks the connection is open, and it will keep it (and its memory) until it tries to write and eventually fails, which can take many minutes.

The fix is a **heartbeat**. One side sends a **ping** frame every so often; the other must answer with a **pong**. If no pong arrives in time, the connection is declared dead and closed. Heartbeats also keep traffic flowing, which stops load balancers and mobile carriers from closing connections they think are idle. Many proxies close idle connections after 60 seconds.

> **Difference:** **WebSocket ping/pong frames vs Socket.IO heartbeats.** WebSocket defines ping and pong as control frames, but the browser `WebSocket` API never lets JavaScript send them or see them. Socket.IO therefore implements its own heartbeat as tiny messages at the Engine.IO level (section 25.3), which works the same on every transport and every platform, including long polling.

### Closing a connection

Either side sends a **close** frame containing a status code and an optional reason. The other side replies with its own close frame, and then the TCP connection ends.

| Code | Meaning |
|---|---|
| 1000 | Normal closure |
| 1001 | Going away (server restarting, browser tab closed) |
| 1006 | Abnormal closure: the connection dropped without a close frame. Never sent on the wire; your code sees it when the network failed |
| 1008 | Policy violation (for example, failed authentication) |
| 1009 | Message too big |
| 1011 | The server hit an unexpected error |

### A raw WebSocket server and client

Before Socket.IO, see the raw protocol with the popular `ws` package, the WebSocket library most Node tools use underneath.

```bash
mkdir ws-demo && cd ws-demo
npm init -y
npm install ws
npm install -D typescript tsx @types/ws @types/node
```

```typescript
// server.ts: a raw WebSocket server on port 8080
import { WebSocketServer, WebSocket } from 'ws';

const wss = new WebSocketServer({ port: 8080 });

wss.on('connection', (socket: WebSocket, req) => {
  console.log('client connected from', req.socket.remoteAddress);

  // Every message is a Buffer (or string); there are no "events" or "rooms"
  socket.on('message', (raw) => {
    const text = raw.toString();
    console.log('received', text);

    // Broadcasting is manual: loop over every open client yourself
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(`echo: ${text}`);
    }
  });

  socket.on('close', (code, reason) => console.log('closed', code, reason.toString()));
});

console.log('ws://localhost:8080 ready');
```

```bash
npx tsx server.ts
```

```javascript
// Paste into a browser console (on any http:// page, such as localhost)
const ws = new WebSocket('ws://localhost:8080');
ws.onopen = () => ws.send(JSON.stringify({ type: 'hello', from: 'browser' }));
ws.onmessage = (e) => console.log('server says', e.data);
ws.onclose = (e) => console.log('closed with code', e.code);
```

> **Try it:** Open the browser DevTools, go to the **Network** tab, filter by **WS** (or "Socket"), and click the connection. The **Headers** tab shows the `101 Switching Protocols` handshake, and the **Messages** tab (called "Frames" in some browsers) shows each frame with its direction and size. Now stop the server with Ctrl+C and watch `onclose` report code 1006: the connection died without a close frame.

What the raw protocol does **not** give you is just as important:

- No automatic reconnection. When the network drops, you must notice and reconnect yourself, with back-off.
- No events. You get one stream of messages and must invent your own `{ type, data }` format.
- No acknowledgements. You do not know whether the other side processed a message.
- No rooms or broadcasting helpers. You keep your own maps of who is listening to what.
- No fallback. If a proxy blocks the upgrade, the connection simply fails.
- No multi-server support. Broadcasting from server A cannot reach clients on server B.

> **In one line:** A WebSocket is an HTTP request that upgrades into a long-lived, two-way, low-overhead message channel; everything else (events, reconnects, rooms) is up to you.

> **From the past:** In late 2010, while WebSocket was still a draft, a group of security researchers showed that the draft protocol could be used to poison the caches of some transparent proxies. A malicious page could send bytes that a confused proxy read as a normal HTTP response and then served to other users. Mozilla and Opera reacted by switching WebSockets off by default in the versions of Firefox and Opera they were about to release. The working group then added client-to-server masking and the key-and-accept handshake you saw above before publishing the final standard. The lesson for you: some strange-looking parts of a protocol exist because of a real attack, so learn why a rule exists before you decide it is safe to skip.

> **Looking ahead:** Classic WebSockets run over HTTP/1.1, but newer standards already describe how to open a WebSocket as one stream inside an HTTP/2 connection (RFC 8441) and an HTTP/3 connection (RFC 9220). Browsers and servers are adding this support step by step. Expect more WebSocket traffic to share one connection with the page's other requests instead of opening a separate TCP connection. Your application code will likely stay the same, while proxies and load balancers will need the right configuration. What to learn now: how the upgrade handshake, frames and close codes work, because those ideas stay the same whichever version of HTTP carries them.

## 25.3 Socket.IO architecture: Engine.IO, transports and packets

**Socket.IO** is a library with a server (`socket.io` for Node) and clients for browsers and Node (`socket.io-client`), Dart/Flutter (`socket_io_client`), Swift, Kotlin/Java, Python and others. It is built in two layers.

```text
  Your code:  socket.emit('location', data) · socket.on('command', fn)
                                │
  ┌─────────────────────────────▼──────────────────────────────┐
  │ Socket.IO  (the "socket.io" package)                       │
  │  events · acknowledgements · rooms · namespaces            │
  │  broadcasting · middleware · adapters (Redis, ...)         │
  ├────────────────────────────────────────────────────────────┤
  │ Engine.IO  (the "engine.io" package)                       │
  │  one logical connection · heartbeat (ping/pong)            │
  │  transports: HTTP long polling, WebSocket, WebTransport    │
  │  upgrade from polling to WebSocket                         │
  ├────────────────────────────────────────────────────────────┤
  │ HTTP server (Node http / Express / Fastify) · TCP · TLS    │
  └────────────────────────────────────────────────────────────┘
```

### Engine.IO: one connection, several transports

**Engine.IO** gives Socket.IO a single reliable "pipe" no matter what the network allows. A **transport** is the low-level way bytes are carried:

| Transport | How it works | When it is used |
|---|---|---|
| **HTTP long polling** | Repeated `GET` requests to receive and `POST` requests to send | Works through almost any proxy or firewall; the default first step |
| **WebSocket** | One upgraded connection, as in section 25.2 | The normal transport once the upgrade succeeds |
| **WebTransport** | A newer transport over HTTP/3 | Optional; must be enabled explicitly on server and client |

By default, a JavaScript client connects with long polling first, so it gets a working connection immediately, then tries to **upgrade** to WebSocket in the background. If the upgrade succeeds, it switches transparently; if a proxy blocks it, the app keeps working over polling.

```text
Default connection sequence (JavaScript client)

  1. GET  /socket.io/?EIO=4&transport=polling
        ◄ open packet: { sid, upgrades: ["websocket"],
                         pingInterval: 25000, pingTimeout: 20000 }
  2. POST /socket.io/?EIO=4&transport=polling&sid=...   (CONNECT)
  3. GET  /socket.io/?EIO=4&transport=websocket&sid=...
        ◄ 101 Switching Protocols
  4. probe over WebSocket ("2probe" / "3probe"), then upgrade
  5. all later traffic travels over the WebSocket
```

> **Tip:** Mobile apps and most production web clients set `transports: ['websocket']` to skip polling entirely. The connection is faster to establish, there is no upgrade step, and you do not need sticky sessions when you run several servers (section 25.16). The cost is losing the fallback for the rare network that blocks WebSockets. The Flutter client **requires** `setTransports(['websocket'])` on Android and iOS, because polling is not supported there.

### The heartbeat

Engine.IO runs its own heartbeat. The server sends a `ping` packet every **`pingInterval`** (default 25,000 ms). The client must answer with a `pong` within **`pingTimeout`** (default 20,000 ms). If it does not, the server closes the connection with the reason `ping timeout`. The client also notices when pings stop arriving and starts reconnecting.

| Option | Default | Effect of lowering it |
|---|---|---|
| `pingInterval` | 25000 ms | Dead connections are found sooner; more traffic and battery use |
| `pingTimeout` | 20000 ms | Faster detection; more false disconnects on slow mobile networks |

With the defaults, a phone that vanishes is detected in up to about 45 seconds. For NOX, that is the upper bound for showing a device as "offline" on the map, unless you add your own presence logic (section 25.13).

### The packet format

Socket.IO packets are short text strings (binary data is sent separately). Each Engine.IO packet starts with a one-digit type; a Socket.IO packet travels inside an Engine.IO `message` packet.

| Engine.IO type | Name | Meaning |
|---|---|---|
| `0` | open | Sent by the server when a connection opens (with `sid` and timings) |
| `1` | close | Close the transport |
| `2` | ping | Heartbeat request |
| `3` | pong | Heartbeat reply |
| `4` | message | Carries a Socket.IO packet |
| `5` | upgrade | Switch to the new transport |
| `6` | noop | Used during upgrades |

| Socket.IO type | Name | Meaning |
|---|---|---|
| `0` | CONNECT | Join a namespace (carries the `auth` payload) |
| `1` | DISCONNECT | Leave a namespace |
| `2` | EVENT | An event with arguments |
| `3` | ACK | The reply to an event that asked for an acknowledgement |
| `4` | CONNECT_ERROR | The server refused the connection (for example, bad token) |
| `5` | BINARY_EVENT | An event with binary attachments |
| `6` | BINARY_ACK | An acknowledgement with binary attachments |

So when the server runs `socket.emit('alert', { battery: 9 })`, the WebSocket frame contains:

```text
42["alert",{"battery":9}]
││
│└─ 2 = Socket.IO EVENT
└── 4 = Engine.IO message

An event in the /devices namespace that expects an acknowledgement (id 17):
42/devices,17["command",{"type":"LOCK"}]

The acknowledgement coming back:
43/devices,17[{"ok":true}]
```

> **Common mistake:** Connecting a plain `WebSocket` (browser API, Dart's `WebSocketChannel`, or Postman's raw WebSocket mode) to a Socket.IO server and wondering why nothing works. Socket.IO is **not** a WebSocket implementation; it is a protocol that uses WebSocket as one of its transports. The raw client receives strange strings like `0{"sid":...}`, never answers pings, and is disconnected after about 45 seconds. Use a Socket.IO client on both ends, or a raw WebSocket server on both ends.

> **Difference:** **WebSocket vs Socket.IO.** WebSocket is a **protocol** (RFC 6455) built into every browser: a raw two-way pipe. Socket.IO is a **library and protocol on top**, with named events, acknowledgements, rooms, namespaces, middleware, automatic reconnection, heartbeats, a polling fallback and multi-server adapters. Socket.IO costs a few bytes per message, requires its own client, and ties both ends to the library. Raw WebSocket suits simple streams or talking to systems you do not control (exchange APIs, IoT gateways); Socket.IO suits application features like NOX where you would otherwise rebuild its features yourself.

### What Socket.IO adds, at a glance

| Need | Raw WebSocket | Socket.IO |
|---|---|---|
| Named events | You invent `{ type, data }` | `emit('name', data)` / `on('name', fn)` |
| Know a message was processed | You invent request ids | Acknowledgements built in |
| Reconnect after network loss | You write it | Automatic, with exponential back-off |
| Detect dead connections | Ping/pong frames (not in browser JS) | Heartbeat built in |
| Groups of clients | Your own maps | Rooms (`join`, `to`) |
| Separate channels on one connection | Several connections | Namespaces, multiplexed |
| Proxy blocks WebSocket | Fails | Falls back to long polling |
| Several servers | You build pub/sub | Adapters (Redis, PostgreSQL, ...) |
| Recover missed messages after a short drop | You build it | Connection state recovery |

> **In one line:** Socket.IO is a messaging layer on top of Engine.IO, which keeps one logical connection alive over WebSocket or long polling; events, acks, rooms and reconnects come free, at the price of needing Socket.IO on both ends.

> **From the past:** When Socket.IO 3.0 was released in late 2020, it changed the Engine.IO packet format and several defaults. A server upgraded to version 3 could no longer talk to clients still running version 2, and many teams discovered this only after deploying, when old browser tabs and old mobile app builds went into endless reconnect loops. The maintainers added an `allowEIO3` server option so that old clients could keep connecting during a migration. The lesson for you: Socket.IO is a protocol as well as a library, so the client and server versions must be compatible. Before upgrading the server, check the compatibility table and plan for the app versions your users have not updated yet.

## 25.4 A first Socket.IO server and client

Start without NestJS so you see Socket.IO itself. NestJS gateways (section 25.8) are a thin layer over exactly this code.

```bash
mkdir socketio-demo && cd socketio-demo
npm init -y
npm install socket.io socket.io-client
npm install -D typescript tsx @types/node
```

```typescript
// server.ts
import { createServer } from 'node:http';
import { Server } from 'socket.io';

const httpServer = createServer();          // Socket.IO attaches to an HTTP server
const io = new Server(httpServer, {
  cors: { origin: ['http://localhost:3001'] },  // which web pages may connect
});

// 'connection' fires once per client that connects (and passes middleware)
io.on('connection', (socket) => {
  console.log('connected', socket.id);      // a random id, new on every connection

  // Listen for an event from this client
  socket.on('chat:send', (text: string) => {
    // Send to every connected client, including the sender
    io.emit('chat:message', { from: socket.id, text, at: Date.now() });
  });

  // 'disconnect' fires once, with a reason (table below)
  socket.on('disconnect', (reason) => {
    console.log('disconnected', socket.id, reason);
  });
});

httpServer.listen(3000, () => console.log('Socket.IO on http://localhost:3000'));
```

```typescript
// client.ts: a Node client (the browser client has the same API)
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  transports: ['websocket'],            // skip long polling (section 25.3)
});

socket.on('connect', () => {
  console.log('connected as', socket.id);
  socket.emit('chat:send', 'Assalam o Alaikum from Node');
});

socket.on('chat:message', (msg) => console.log('message', msg));

socket.on('disconnect', (reason) => console.log('disconnected:', reason));
```

```bash
npx tsx server.ts        # terminal 1
npx tsx client.ts        # terminal 2
npx tsx client.ts        # terminal 3: both clients see both messages
```

### `emit` and `on`

Socket.IO is built on **events**: a name plus any number of arguments. `emit(name, ...args)` sends; `on(name, handler)` receives. The same two methods exist on both sides.

```typescript
// Any JSON-serialisable values work, and several arguments are allowed
socket.emit('location:update', { lat: 31.5204, lng: 74.3587 }, Date.now());

// Binary data (Buffer, ArrayBuffer, Blob, typed arrays) is sent efficiently
socket.emit('snapshot:upload', Buffer.from([0xff, 0xd8, 0xff]));

// Server side: the handler receives the same arguments, in order
socket.on('location:update', (point: { lat: number; lng: number }, sentAt: number) => {
  console.log(point.lat, point.lng, Date.now() - sentAt, 'ms in transit');
});
```

> **Note:** Arguments are serialised with JSON (plus binary attachments). `Date` objects arrive as ISO strings, `Map` and `Set` arrive as `{}`, class instances lose their methods, and `undefined` properties disappear. Send plain objects with numbers, strings, booleans, arrays and ISO date strings.

Other useful methods:

| Method | Effect |
|---|---|
| `socket.once(name, fn)` | Listen only for the next occurrence |
| `socket.off(name, fn)` | Remove one listener (pass the same function you registered) |
| `socket.removeAllListeners(name)` | Remove every listener for that event |
| `socket.onAny((name, ...args) => ...)` | See every incoming event; useful for logging |
| `socket.disconnect()` | Close this socket (on the server, `disconnect(true)` closes the whole connection) |

### Reserved event names

Some names belong to Socket.IO itself. Do not `emit` them.

| Side | Reserved events |
|---|---|
| Server socket | `connect`, `connection`, `disconnect`, `disconnecting`, `error`, `newListener`, `removeListener` |
| Client socket | `connect`, `connect_error`, `disconnect` |
| Client manager (`socket.io`) | `reconnect`, `reconnect_attempt`, `reconnect_error`, `reconnect_failed`, `ping`, `error` |

### Disconnect reasons

The reason string tells you why a connection ended. Logging it is the single most useful debugging habit with Socket.IO.

| Reason | Meaning | Client reconnects automatically? |
|---|---|---|
| `io server disconnect` | The server called `socket.disconnect()` | **No**: call `socket.connect()` yourself if appropriate |
| `io client disconnect` | The client called `socket.disconnect()` | No |
| `ping timeout` | No heartbeat reply in time | Yes |
| `transport close` | The connection closed (network loss, server restart, phone sleep) | Yes |
| `transport error` | The connection hit an error | Yes |
| `parse error` | The other side sent an invalid packet | Yes (on the client) |
| `server shutting down` | Server-side only: the server is closing | Yes (on the client side it looks like a transport close) |

> **Common mistake:** Kicking a socket from the server with `socket.disconnect()` and expecting the client to come back by itself. A server-initiated disconnect is treated as deliberate, so the client does **not** reconnect. If you disconnect because a token expired, the client must refresh the token and call `socket.connect()`.

### Reconnection on the client

The client reconnects automatically with **exponential back-off**: wait a little, then longer and longer, with random **jitter** so thousands of phones do not all reconnect in the same millisecond after a server restart.

```typescript
const socket = io('https://api.nox.example.com', {
  transports: ['websocket'],
  reconnection: true,              // default true
  reconnectionAttempts: Infinity,  // default Infinity
  reconnectionDelay: 1000,         // first wait ~1 s (default 1000)
  reconnectionDelayMax: 10000,     // never wait more than 10 s (default 5000)
  randomizationFactor: 0.5,        // ±50% jitter (default 0.5)
  timeout: 10000,                  // give up on one attempt after 10 s (default 20000)
});

// Manager-level events live on socket.io (the Manager), not on socket
socket.io.on('reconnect_attempt', (attempt) => console.log('reconnecting, try', attempt));
socket.io.on('reconnect', (attempt) => console.log('back after', attempt, 'tries'));
```

> **Difference:** **`socket` vs `socket.io` (Socket vs Manager).** A client **Manager** owns the real connection (Engine.IO) and handles reconnection. A client **Socket** is your view of one namespace on top of it. Several sockets for different namespaces on the same server share one Manager and one WebSocket. That is why `reconnect` events are on `socket.io`, while `connect` and your own events are on `socket`.

> **In one line:** Socket.IO apps are a set of named events sent with `emit` and handled with `on`, over a connection that reconnects itself unless the server or your code closed it on purpose.

> **Looking ahead:** Recent versions of Node.js ship a global `WebSocket` client that follows the same web standard as the browser, and Deno and Bun also include one. Expect fewer projects to install a separate package just to connect to a WebSocket from a script, a test or a backend service. Servers will likely still need a library such as `ws` or Socket.IO, because the built-in part is only the client. For features like rooms, acks and reconnection, Socket.IO stays a separate layer on top. What to learn now: the standard browser `WebSocket` API (`onopen`, `onmessage`, `onclose`, `send`), because the same code is turning up in every JavaScript runtime.

## 25.5 Acknowledgements and timeouts

An ordinary `emit` is **fire-and-forget**: the sender has no idea whether the message arrived or what happened next. For a remote lock command, "I sent it" is not enough. You need "the device received it and locked". Socket.IO's answer is the **acknowledgement** (ack): a reply tied to one specific emit.

> **Analogy:** In the control room, an ordinary emit is shouting into the radio. An acknowledgement is the vehicle replying "**copy that, unit 7 locking now**". The dispatcher waits for the "copy", and if none comes within a few seconds, she tries again or marks the vehicle as unreachable.

### Callback style

Pass a function as the last argument. The receiver gets it as its last parameter and calls it with the reply.

```typescript
// Client: ask the server to save a note, and wait for the result
socket.emit('note:create', { text: 'Device 7 battery replaced' }, (response: { ok: boolean; id?: string }) => {
  if (response.ok) console.log('saved with id', response.id);
});

// Server: the last parameter is the ack function
socket.on('note:create', async (payload: { text: string }, ack: (res: unknown) => void) => {
  const note = await notes.create(payload.text);
  ack({ ok: true, id: note.id });    // call it exactly once
});
```

### Promise style with a timeout

Since Socket.IO 4.6, `emitWithAck` returns a promise, and `timeout(ms)` makes it reject if no reply arrives in time. This is the style to use in new code.

```typescript
// Client side
try {
  const res = await socket.timeout(5000).emitWithAck('note:create', { text: 'Hello' });
  console.log('saved', res);
} catch (err) {
  // No ack within 5 s: the server may never have received it,
  // or it received it and the reply was lost. You cannot tell which.
  console.error('no acknowledgement', err);
}
```

The server can also ask a client for an acknowledgement, and even a whole room:

```typescript
// Server: send a command to one device and wait for its reply
const reply = await io.to('device:7').timeout(10_000).emitWithAck('command', { type: 'LOCK' });
// When emitting to a room, reply is an ARRAY with one entry per socket that answered
```

> **Common mistake:** Forgetting to call the ack on an error path. If the handler throws or returns early, the client waits until its timeout and reports "no acknowledgement", even though the server knew the answer immediately. Wrap the work in `try/catch` and always reply, for example `ack({ ok: false, error: 'NOT_FOUND' })`.

> **Common mistake:** Calling `emitWithAck` without `timeout()`. If the other side never replies, for example because the connection dropped, the promise never settles and the code that awaited it hangs forever, holding memory. Always add a timeout in production code.

> **Difference:** **acknowledgement vs response event.** An ack is a reply bound to one emit, matched by an internal id, so concurrent requests never get mixed up. A response event (`note:created` sent later) is just another event; you must add your own request id to match it to the request. Use acks for request-reply ("did it work?"); use events for things that happen independently ("a new note was created by someone").

### What an ack does and does not guarantee

An ack proves the **handler on the other side ran** and replied. It does not mean the database transaction committed unless your handler replied after the commit. And a missing ack does not mean the message was lost; it may have been processed and the reply lost. Section 25.15 turns this into a full delivery strategy with retries and idempotency keys.

> **In one line:** An acknowledgement is a "copy that" reply tied to one emit; always pair it with a timeout and always reply, even on errors.

## 25.6 Broadcasting, rooms and namespaces

Sending to one socket is easy. Real systems send to **groups**: every admin watching Lahore, every device in the "Field Team A" group, every browser tab of one user. Socket.IO has three tools for this.

### Broadcasting

```typescript
io.on('connection', (socket) => {
  io.emit('stats', { online: io.engine.clientsCount }); // everyone, including this socket
  socket.broadcast.emit('user:joined', socket.id);       // everyone except this socket
  socket.emit('welcome', { id: socket.id });             // only this socket
});
```

### Rooms

A **room** is a named group of sockets, held on the server. Clients cannot see or join rooms by themselves; only server code calls `socket.join()`. A socket can be in many rooms at once, and each socket is automatically in a room named after its own `socket.id`.

```typescript
io.on('connection', async (socket) => {
  const { deviceId, groupId } = socket.data;    // set by auth middleware (25.7)

  // Rooms are just strings; prefixes keep them readable and avoid clashes
  socket.join(`device:${deviceId}`);
  socket.join([`group:${groupId}`, 'all-devices']);

  socket.on('disconnect', () => {
    // Nothing to do: Socket.IO removes the socket from all its rooms
  });
});

// Elsewhere: send to rooms
io.to('device:7').emit('command', { type: 'LOCK' });      // one device (all its sockets)
io.to('group:field-a').emit('broadcast', { text: 'Return to base' });
io.to('group:a').to('group:b').emit('notice', '...');     // union: in a OR b (no duplicates)
io.except('device:7').emit('notice', '...');              // everyone except one room
socket.to('group:field-a').emit('peer:moved', {});        // the room, minus the sender
```

> **Analogy:** Rooms are **talk groups** on the control room's radio. "All units in Lahore" is one talk group, "unit 7" is another. A vehicle can be tuned to several at once. Only the dispatcher (the server) can add a vehicle to a talk group; a vehicle cannot tune itself into the supervisors' group.

| Goal | Code |
|---|---|
| This socket only | `socket.emit(...)` |
| Everyone in the namespace | `io.emit(...)` |
| Everyone except this socket | `socket.broadcast.emit(...)` |
| A room | `io.to('room').emit(...)` |
| A room except this socket | `socket.to('room').emit(...)` |
| Several rooms (union) | `io.to(['a', 'b']).emit(...)` |
| Everyone except a room | `io.except('room').emit(...)` |
| May be dropped if the client is not ready | `socket.volatile.emit(...)` |
| One specific socket by id | `io.to(socketId).emit(...)` |

> **Common mistake:** Storing a user's `socket.id` in the database and sending to it later. The id changes on every reconnect, and a user with a phone and a laptop has two sockets. Instead, join each socket to a room such as `user:<userId>` and send to the room. The room survives reconnects (the new socket joins it again) and naturally covers every device.

### Working with sockets in a room

```typescript
// Who is in a room? Returns lightweight socket objects (works across servers
// with an adapter, section 25.16)
const sockets = await io.in('group:field-a').fetchSockets();
for (const s of sockets) console.log(s.id, s.data.deviceId);

// Move every socket in a room to another room, or disconnect them all
io.in('device:7').socketsJoin('quarantine');
io.in('device:7').socketsLeave('group:field-a');
io.in(`user:${userId}`).disconnectSockets(true);  // for example after "log out everywhere"
```

### `socket.data`: per-connection state

`socket.data` is an object for your own information about the connection: who authenticated, which device, which app version. Unlike ad-hoc properties on `socket`, `socket.data` is copied to `fetchSockets()` results, including from other servers.

```typescript
socket.data.userId = 'u_42';
socket.data.role = 'ADMIN';
```

### Namespaces

A **namespace** is a separate channel on the same connection, with its own event handlers, rooms and middleware. The default namespace is `/`. NOX uses two:

- `/devices`: phones running the NOX agent app. They send locations and heartbeats and receive commands.
- `/dashboard`: admins in the Next.js panel. They watch maps and alerts and send commands through the API.

```typescript
const devices = io.of('/devices');
const dashboard = io.of('/dashboard');

devices.use(deviceAuthMiddleware);      // devices authenticate with a device token
dashboard.use(userJwtMiddleware);       // admins authenticate with a user JWT

devices.on('connection', (socket) => {
  socket.on('location:update', (p) => {
    // Forward to admins watching this device's group, in the OTHER namespace
    dashboard.to(`group:${socket.data.groupId}`).emit('device:location', p);
  });
});
```

```typescript
// Clients pick a namespace with the URL path; both share one WebSocket
const deviceSocket = io('https://api.nox.example.com/devices', { auth: { token } });
```

> **Difference:** **room vs namespace.** A **namespace** is chosen by the **client** when it connects (the path in the URL) and splits your app into separate areas with separate handlers and middleware, like separate radio systems. A **room** is assigned by the **server** after connection and groups sockets inside one namespace, like talk groups. Use a few fixed namespaces for different kinds of client or permissions; use as many rooms as you like for dynamic groups (one per device, user, group, chat or order).

> **Difference:** **namespace vs Socket.IO `path`.** The namespace (`/devices`) is a logical channel inside Socket.IO. The `path` option (default `/socket.io/`) is the real HTTP path that Engine.IO listens on, which proxies must forward. Changing the namespace does not change the URL path on the wire; `io('https://api.example.com/devices')` still connects to `https://api.example.com/socket.io/`.

### Dynamic namespaces

A regular expression or function creates namespaces on demand, for example one per tenant in a multi-company product.

```typescript
// Matches /org-acme, /org-nox and so on; each is a separate namespace
const orgs = io.of(/^\/org-[a-z0-9-]+$/);
orgs.on('connection', (socket) => {
  const nsp = socket.nsp;          // the concrete namespace, for example /org-acme
  nsp.emit('member:online', socket.data.userId);
});
```

> **In one line:** Namespaces split the app by kind of client and are chosen at connect time; rooms group sockets inside a namespace and are managed only by the server.

## 25.7 Middleware and authenticating sockets with JWT

An unauthenticated real-time endpoint is an open door: anyone could connect to `/devices`, claim to be device 7 and send fake locations, or connect to `/dashboard` and watch every device in the country. Authentication must happen **before** the `connection` handler runs.

### Socket.IO middleware

`io.use()` (or `namespace.use()`) registers a function that runs **once per connection attempt**, before `connection`. Call `next()` to allow it or `next(new Error(...))` to refuse it.

```typescript
// The client sends credentials in the CONNECT packet (section 25.3), not in headers
const socket = io('http://localhost:3000/dashboard', {
  auth: { token: accessToken },
});
```

```typescript
// server.ts: verify the access token from Chapter 24 (section 24.4)
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';      // npm install jsonwebtoken @types/jsonwebtoken

const io = new Server(createServer().listen(3000));
const dashboard = io.of('/dashboard');

dashboard.use((socket, next) => {
  const token = socket.handshake.auth?.token;   // what the client put in `auth`
  if (typeof token !== 'string') return next(new Error('UNAUTHORIZED'));

  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET!, {
      issuer: 'nox-api',             // the same check as the HTTP guard in 24.4
    }) as { sub: string; role: string; exp: number };

    socket.data.userId = payload.sub;
    socket.data.role = payload.role;
    socket.data.tokenExp = payload.exp;  // seconds since 1970, used below
    next();                              // allowed: 'connection' fires next
  } catch {
    next(new Error('UNAUTHORIZED'));     // refused: client gets 'connect_error'
  }
});

dashboard.on('connection', (socket) => {
  socket.join(`user:${socket.data.userId}`);
});
```

What `socket.handshake` contains:

| Field | Contents |
|---|---|
| `handshake.auth` | The `auth` object the client sent; the right place for tokens |
| `handshake.headers` | HTTP headers of the first request (native clients can add `Authorization`) |
| `handshake.query` | Query string parameters |
| `handshake.address` | Client IP (behind a proxy, read `x-forwarded-for` instead) |
| `handshake.time`, `issued` | When the handshake happened |

On the client, a refused connection fires `connect_error` with the error message:

```typescript
socket.on('connect_error', (err) => {
  if (socket.active) {
    // A temporary problem (server down, network): the client retries by itself
    console.log('will retry:', err.message);
  } else {
    // Refused by middleware: the client will NOT retry on its own
    console.log('refused:', err.message);   // 'UNAUTHORIZED'
    // Refresh the token, then call socket.connect() again (below)
  }
});
```

You can attach extra details for the client with `const e = new Error('UNAUTHORIZED') as Error & { data?: unknown }; e.data = { code: 'TOKEN_EXPIRED' }; next(e);`. The client reads them from `err.data`.

> **Warning:** Never put tokens in the query string (`?token=...`) when you have a choice. Query strings end up in proxy logs, load balancer logs and browser history. Socket.IO's `auth` payload travels inside the connection and is not logged by proxies. Raw WebSocket servers sometimes have no alternative; in that case use a short-lived, single-use ticket instead of the real access token.

### Tokens expire, connections do not

An HTTP request is checked once and finishes in milliseconds. A socket can stay open for hours, long after its 15-minute access token (section 24.4) has expired. Three things to decide:

1. **Reconnects must use a fresh token.** If `auth` is an object, the client sends the same old token on every reconnect, and the middleware refuses it. Pass a **function** instead; Socket.IO calls it before every connection attempt.

```typescript
const socket = io('https://api.nox.example.com/dashboard', {
  transports: ['websocket'],
  // Called on the first connect AND on every reconnect
  auth: async (cb) => {
    const token = await tokenStore.getValidAccessToken();  // refreshes if expired
    cb({ token });
  },
});
```

2. **Long-lived connections should end when the token does.** Otherwise a user whose account was disabled keeps watching the live map. A simple approach is a timer per socket:

```typescript
dashboard.on('connection', (socket) => {
  const msLeft = socket.data.tokenExp * 1000 - Date.now();
  const timer = setTimeout(() => {
    socket.emit('auth:expired');        // tell the client why
    socket.disconnect(true);            // a server disconnect: no automatic reconnect
  }, Math.max(msLeft, 0));
  socket.on('disconnect', () => clearTimeout(timer));
});

// Client: refresh and reconnect deliberately
socket.on('auth:expired', () => {
  socket.once('disconnect', () => socket.connect());  // auth() runs again with a new token
});
```

3. **Revocation must reach open sockets.** When an admin disables a user or logs her out everywhere, disconnect her sockets with `dashboard.in('user:' + userId).disconnectSockets(true)`. With the Redis adapter, this reaches every server.

### Authorising each event

Authentication tells you **who** is connected. Every event still needs **authorisation**: may this person do this to this thing? This is the real-time version of the IDOR checks in section 24.8.

```typescript
dashboard.on('connection', (socket) => {
  socket.on('group:watch', async (groupId: string, ack) => {
    // Never join a room just because the client asked for it
    const allowed = await groups.userCanView(socket.data.userId, groupId);
    if (!allowed) return ack({ ok: false, error: 'FORBIDDEN' });
    await socket.join(`group:${groupId}`);
    ack({ ok: true });
  });
});
```

> **Common mistake:** Joining whatever room the client names (`socket.join(payload.room)`). Any logged-in user could then join `group:<someone-else's-group>` and receive its live locations. Rooms are a delivery mechanism, not a permission system. Check permission before every `join`.

> **Difference:** **connection middleware vs per-event checks.** Middleware (`io.use`) runs once, when the socket connects, and answers "who are you?". Per-event checks run on every event and answer "may you do this?". You need both, just as HTTP needs an auth guard and ownership checks.

> **Real-world example:** In NOX, a device app authenticates to `/devices` with a long random **device token** issued when the phone was enrolled, stored hashed in PostgreSQL like the refresh tokens in section 24.6. Admins authenticate to `/dashboard` with the normal user JWT. Splitting the namespaces means a stolen admin token cannot pretend to be a device, and a stolen device token cannot see the dashboard, because each namespace's middleware accepts only its own kind of credential.

> **In one line:** Authenticate sockets in middleware using the `auth` payload, refresh tokens on every reconnect with an `auth` function, end connections when tokens expire, and authorise every event and every room join.

## 25.8 NestJS gateways

In NestJS, real-time endpoints live in **gateways**. A gateway is a provider class decorated with `@WebSocketGateway()`. Its methods, decorated with `@SubscribeMessage('event-name')`, are the real-time equivalent of controller routes. Underneath, NestJS creates exactly the Socket.IO server you wrote in section 25.4 and registers your methods as `socket.on(...)` handlers.

> **The problem it solved:** Plain Socket.IO code tends to become one huge `io.on('connection', ...)` callback with dozens of nested `socket.on` handlers, each reaching for global database clients and repeating its own validation and error handling. NestJS applies the same structure it gives HTTP code (Chapter 23): one class per feature, services injected through dependency injection, and the same pipes, guards, interceptors and exception filters you already know. The `@nestjs/websockets` package defines the decorators, and `@nestjs/platform-socket.io` plugs in Socket.IO (a `@nestjs/platform-ws` package plugs in the raw `ws` library instead).

> **Analogy:** If a controller is a department's **reception desk** in the hospital of Chapter 23, a gateway is its **radio desk**: the same department, the same specialists behind it (services), but requests arrive over an open radio channel instead of across a counter.

### Installing and generating

```bash
cd nox-api
npm install @nestjs/websockets @nestjs/platform-socket.io socket.io

nest g gateway devices          # creates src/devices/devices.gateway.ts (+ spec)
# or a whole feature folder whose "transport layer" is WebSockets:
nest g resource alerts          # choose "WebSockets" when the CLI asks
```

| Package | Role |
|---|---|
| `@nestjs/websockets` | `@WebSocketGateway`, `@SubscribeMessage`, `@MessageBody`, `@ConnectedSocket`, `WsException`, lifecycle interfaces |
| `@nestjs/platform-socket.io` | The `IoAdapter` that creates a Socket.IO server; extend it for Redis or custom CORS (section 25.16) |
| `socket.io` | The server library itself; installed explicitly so you can import its `Server`, `Namespace` and `Socket` types |

### A first gateway

```typescript
// src/echo/echo.gateway.ts
import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsResponse,
} from '@nestjs/websockets';
import type { Namespace, Socket } from 'socket.io';

@WebSocketGateway({
  namespace: '/echo',                          // clients connect to http://host:3000/echo
  cors: { origin: ['http://localhost:3001'] }, // the Next.js dev server
})
export class EchoGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(EchoGateway.name);

  // Nest injects the Socket.IO server; with a namespace it is a Namespace object
  @WebSocketServer() server!: Namespace;

  afterInit(server: Namespace) {
    this.logger.log(`Gateway ready on ${server.name}`);   // runs once at start-up
  }

  handleConnection(client: Socket) {
    this.logger.log(`connected ${client.id}`);           // runs after middleware passes
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`disconnected ${client.id}`);
  }

  // 1. Returning a value: it becomes the ACK reply (if the client asked for one)
  @SubscribeMessage('echo')
  echo(@MessageBody() text: string): string {
    return text.toUpperCase();
  }

  // 2. Returning { event, data }: Nest emits that event back to this client
  @SubscribeMessage('echo:event')
  echoAsEvent(@MessageBody() text: string): WsResponse<string> {
    return { event: 'echo:reply', data: text };
  }

  // 3. Using the socket directly: rooms, broadcasting, socket.data
  @SubscribeMessage('room:join')
  async join(@MessageBody() room: string, @ConnectedSocket() client: Socket) {
    await client.join(`echo:${room}`);
    this.server.to(`echo:${room}`).emit('room:joined', { id: client.id });
    return { ok: true };
  }
}
```

```typescript
// src/echo/echo.module.ts
import { Module } from '@nestjs/common';
import { EchoGateway } from './echo.gateway';

@Module({
  providers: [EchoGateway],    // a gateway is a provider, not a controller
})
export class EchoModule {}
```

Add `EchoModule` to `imports` in `AppModule`, run `npm run start:dev`, then test it with a Node client:

```typescript
// scripts/echo-client.ts (run with: npx tsx scripts/echo-client.ts)
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000/echo', { transports: ['websocket'] });

socket.on('connect', async () => {
  const upper = await socket.timeout(3000).emitWithAck('echo', 'salam');
  console.log(upper);                         // SALAM
  socket.emit('echo:event', 'hello');
});
socket.on('echo:reply', (text) => { console.log('event reply', text); socket.close(); });
```

### The decorators

| Decorator | Where | Meaning |
|---|---|---|
| `@WebSocketGateway(options)` | Class | Turns the class into a gateway; options are Socket.IO server options plus `namespace` |
| `@WebSocketGateway(port, options)` | Class | Same, but on a separate port (rarely needed) |
| `@WebSocketServer()` | Property | Injects the `Server`, or the `Namespace` when `namespace` is set |
| `@SubscribeMessage('name')` | Method | Handles one incoming event |
| `@MessageBody()` | Parameter | The event's payload; `@MessageBody('lat')` picks one property |
| `@ConnectedSocket()` | Parameter | The client's `Socket` |
| `@Ack()` | Parameter | The ack callback itself, when you want to call it manually (for example after a delay); Nest then ignores the return value |

| Lifecycle interface | Method | When it runs |
|---|---|---|
| `OnGatewayInit` | `afterInit(server)` | Once, after the server or namespace is created; register middleware here |
| `OnGatewayConnection` | `handleConnection(client, ...args)` | For every new connection, after middleware |
| `OnGatewayDisconnect` | `handleDisconnect(client)` | For every disconnect, whatever the reason |

> **Note:** Without a port argument, the gateway shares the HTTP server and port of the Nest app, so `http://localhost:3000` serves REST under `/api/v1/...` and Socket.IO under `/socket.io/`. The global prefix and URI versioning from Chapter 23 do **not** apply to gateways.

> **Difference:** **controller vs gateway.** A controller handles one HTTP request and returns one response, then forgets the client. A gateway handles many events over one long-lived connection, can push to the client at any time, and keeps per-connection state in `client.data`. Both are thin: they read input, call a service, and return a result. Both use the same pipes, guards, interceptors and filters.

> **Difference:** **returning a value vs `client.emit()`.** Returning from a `@SubscribeMessage` handler replies to **this** event: as the ack if the client passed a callback, or as an event if you return `{ event, data }`. `client.emit()` or `this.server.to(room).emit()` sends a **new** event, at any time, to anyone. Use the return value for request-reply and `emit` for notifications.

### Pipes and validation in gateways

DTOs and `ValidationPipe` work in gateways exactly as in controllers (section 23.10), with one difference: errors must be **`WsException`**, not `HttpException`. There is no HTTP status in a socket, so Nest's default WebSocket exception filter turns any error that is not a `WsException` into a generic `Internal server error`.

```typescript
// src/realtime/ws-validation.pipe.ts
import { ValidationPipe } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';

// One shared instance: same options as the HTTP pipe, but throws WsException
export const WsValidationPipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) =>
    new WsException({
      code: 'VALIDATION_FAILED',
      details: errors.map((e) => ({ field: e.property, rules: e.constraints })),
    }),
});
```

```typescript
// src/locations/dto/location-update.dto.ts
import { Type } from 'class-transformer';
import { IsDate, IsInt, IsLatitude, IsLongitude, IsNumber, IsOptional, Max, Min } from 'class-validator';

export class LocationUpdateDto {
  @IsLatitude() lat!: number;
  @IsLongitude() lng!: number;

  @IsOptional() @IsNumber() @Min(0) @Max(10_000)
  accuracyM?: number;               // GPS accuracy radius in metres

  @IsOptional() @IsNumber() @Min(0) @Max(120)
  speedMps?: number;                // metres per second; 120 m/s is a sanity limit

  @IsOptional() @IsInt() @Min(0) @Max(100)
  batteryPct?: number;

  @Type(() => Date) @IsDate()
  recordedAt!: Date;                // when the phone measured it, not when it arrived
}
```

```typescript
// Using it on a gateway class (all handlers) or on one method
@UsePipes(WsValidationPipe)
@WebSocketGateway({ namespace: '/devices' })
export class DevicesGateway { /* section 25.10 */ }
```

### Exception filters in gateways

When a handler throws a `WsException`, Nest emits an event named **`exception`** to that client, and the handler's ack is not called. A string error arrives as `{ status: 'error', message, cause }` (the cause holds the event name and payload); an object error, like the one from `WsValidationPipe`, is sent as it is. A custom filter lets you shape that message consistently and convert any `HttpException` thrown by a shared service (for example `NotFoundException` from `DevicesService`).

```typescript
// src/realtime/ws-exceptions.filter.ts
import { ArgumentsHost, Catch, HttpException, Logger } from '@nestjs/common';
import { BaseWsExceptionFilter, WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';

@Catch()
export class WsExceptionsFilter extends BaseWsExceptionFilter {
  private readonly logger = new Logger(WsExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ws = host.switchToWs();            // the WebSocket view of the context
    const client = ws.getClient<Socket>();
    const pattern = ws.getPattern();         // the event name, for example 'location:update'

    let error: unknown = { code: 'INTERNAL' };
    if (exception instanceof WsException) {
      error = exception.getError();          // what we passed to new WsException(...)
    } else if (exception instanceof HttpException) {
      error = { code: exception.name, message: exception.message };  // e.g. NotFoundException
    } else {
      this.logger.error(`Unhandled error in ${pattern}`, exception as Error);
    }

    client.emit('exception', { event: pattern, error });
  }
}
```

```typescript
@UseFilters(WsExceptionsFilter)    // on the gateway class
```

> **Common mistake:** Throwing `BadRequestException` or `NotFoundException` in a gateway and seeing only `{ status: 'error', message: 'Internal server error' }` on the client. The default WebSocket filter only understands `WsException`. Either throw `WsException`, or use a filter like the one above that maps HTTP exceptions, which is useful because services are shared with controllers.

> **Tip:** For errors the client is expected to handle, such as "device not found" or "not allowed", **return** an error result in the ack (`{ ok: false, error: 'FORBIDDEN' }`) instead of throwing. The client gets an immediate, typed answer through the same promise it is awaiting. Keep exceptions for unexpected failures and validation.

### Guards and interceptors in gateways

Guards and interceptors from Chapter 23 work unchanged. Use `context.switchToWs()` instead of `switchToHttp()`.

```typescript
// src/realtime/ws-roles.guard.ts
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WsException } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { ROLES_KEY } from '../common/decorators/roles.decorator';   // from section 24.7
import type { Role } from '../generated/prisma/client';

@Injectable()
export class WsRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const client = context.switchToWs().getClient<Socket>();
    const role = client.data.user?.role as Role | undefined;   // set by connection middleware
    if (role && required.includes(role)) return true;
    throw new WsException({ code: 'FORBIDDEN' });
  }
}
```

```typescript
@UseGuards(WsRolesGuard)
@Roles('ADMIN')                        // the decorator from section 24.7
@SubscribeMessage('device:lock')
lock(/* ... */) { /* ... */ }
```

> **Common mistake:** Putting the JWT check in a guard and expecting it to protect the connection. Gateway guards run on **each message**, not when the socket connects. A client that fails the guard is still connected, can join default rooms in `handleConnection`, and receives every broadcast. Authenticate the **connection** with middleware in `afterInit` (section 25.10), and use guards for per-event rules such as roles.

### The request lifecycle for a socket event

```text
Client connects
   │
   ▼
Socket.IO middleware (server.use in afterInit)  ── refuse ─► connect_error
   │ next()
   ▼
handleConnection(client)                        (join rooms, presence)
   │
   ▼
... later, for each incoming event ...
   │
   ▼
Guards (WsRolesGuard)                           ── throw ──► 'exception'
   │
   ▼
Interceptors (before)
   │
   ▼
Pipes (WsValidationPipe on @MessageBody)        ── throw ──► 'exception'
   │
   ▼
@SubscribeMessage handler → service → Prisma
   │
   ▼
Interceptors (after)
   │
   ▼
Return value → ack callback, or { event, data } → emit
   │
   ▼
Exception filter (only if something threw)      ─────────► 'exception'
```

### Using services inside gateways, and emitting from anywhere

A gateway is an ordinary provider, so it can inject services. The harder question is the reverse: how does an HTTP controller or a BullMQ job **push** an event? Injecting the gateway into a service often creates a circular dependency (the gateway uses `CommandsService`, and `CommandsService` wants the gateway). A small **publisher** provider avoids it: gateways hand it their namespace in `afterInit`, and anything else injects the publisher.

```typescript
// src/realtime/realtime.publisher.ts
import { Injectable } from '@nestjs/common';
import type { Namespace } from 'socket.io';

@Injectable()
export class RealtimePublisher {
  private devicesNsp?: Namespace;
  private dashboardNsp?: Namespace;

  attachDevices(nsp: Namespace) { this.devicesNsp = nsp; }
  attachDashboard(nsp: Namespace) { this.dashboardNsp = nsp; }

  get devices(): Namespace {
    if (!this.devicesNsp) throw new Error('Devices namespace not ready');
    return this.devicesNsp;
  }

  get dashboard(): Namespace {
    if (!this.dashboardNsp) throw new Error('Dashboard namespace not ready');
    return this.dashboardNsp;
  }
}
```

```typescript
// src/realtime/realtime.module.ts
import { Global, Module } from '@nestjs/common';
import { RealtimePublisher } from './realtime.publisher';

@Global()                           // like PrismaModule: infrastructure every feature uses
@Module({ providers: [RealtimePublisher], exports: [RealtimePublisher] })
export class RealtimeModule {}
```

> **Note:** The publisher only reaches sockets connected to the **current process**, unless the Redis adapter is installed (section 25.16), in which case `this.publisher.dashboard.to(room).emit(...)` reaches the room on every server. A separate worker process with no Socket.IO server uses the Redis **emitter** instead.

> **In one line:** A NestJS gateway is a provider whose `@SubscribeMessage` methods handle socket events, with the same DI, pipes, guards and filters as controllers, but with `WsException`, `switchToWs()` and connection middleware in `afterInit`.

## 25.9 Designing event names and payloads

An HTTP API has a contract: URLs, methods, status codes and JSON shapes, often documented with Swagger (section 23.21). A real-time API needs a contract too, and it is easier to get wrong, because there is no URL structure to force consistency and no Swagger for events.

### Naming events

Pick one convention and use it everywhere. A good one is **`entity:action`**, lowercase, with the action in the present tense for requests from the client and the past tense for facts announced by the server.

| Direction | Event | Meaning |
|---|---|---|
| Device → server | `location:update` | "Here is my newest position" |
| Device → server | `heartbeat` | "I am alive", with battery and app version |
| Device → server | `command:ack` | "I received and executed command 91" |
| Server → device | `command` | "Execute this command" |
| Server → dashboard | `device:location` | "Device 7 moved" |
| Server → dashboard | `device:status` | "Device 7 is now offline / locked" |
| Server → dashboard | `alert:created` | "A new alert was raised" |
| Dashboard → server | `group:watch` / `group:unwatch` | "Send me (stop sending me) this group's live data" |

> **Tip:** Make server-to-client events describe **what happened** (`device:status` with the new status), not **what the client should do** (`refreshDeviceList`). Facts can be used by any screen, in any app, now or later; instructions tie the server to one screen's implementation.

### Designing payloads

- **Send ids and the changed data**, not whole database rows. `{ deviceId, lat, lng, recordedAt }` instead of the full `Device` with its owner, group and history.
- **Include the time the event happened** (`recordedAt`, `createdAt`) as an ISO string or epoch milliseconds. Messages can arrive late or out of order, especially after reconnects, and the client needs to know which is newer.
- **Include a version or sequence number** for state that changes often, so clients can ignore stale updates.
- **Keep them small.** A location update for NOX is under 150 bytes. At 10,000 devices sending every 10 seconds, that is 1,000 messages per second, so 1 KB payloads would mean 1 MB per second of extra traffic.
- **Never include secrets or internal fields** such as `tokenHash`. Map database rows to explicit event types.
- **Make every client-to-server payload an object**, even with one field (`{ groupId }` rather than a bare string), so you can add fields later without breaking old app versions.

### Shared event types

Socket.IO's TypeScript types accept four maps: events the client sends, events the server sends, events between servers, and the shape of `socket.data`. Put them in one file that both the API and the Next.js dashboard import (for example from a shared package in a monorepo, or copied into each project by a script).

```typescript
// src/realtime/realtime.types.ts (shared with the Next.js dashboard)

export type CommandType = 'LOCK' | 'UNLOCK' | 'RING' | 'WIPE_CACHE';
export type DeviceOnlineStatus = 'online' | 'offline';

export interface LocationPayload {
  deviceId: string;
  lat: number;
  lng: number;
  accuracyM?: number;
  speedMps?: number;
  batteryPct?: number;
  recordedAt: string;              // ISO 8601, from the phone's GPS fix
}

export interface CommandPayload {
  commandId: string;
  type: CommandType;
  issuedAt: string;
}

export type Ack<T = undefined> =
  | ({ ok: true } & (T extends undefined ? object : { data: T }))
  | { ok: false; error: string };

// ── /devices namespace ─────────────────────────────────────────────
export interface DeviceClientToServer {
  'location:update': (p: Omit<LocationPayload, 'deviceId'>, ack: (r: Ack) => void) => void;
  heartbeat: (p: { batteryPct?: number; appVersion: string }) => void;
  'command:ack': (p: { commandId: string; success: boolean; detail?: string },
                  ack: (r: Ack) => void) => void;
}

export interface DeviceServerToClient {
  command: (p: CommandPayload) => void;
  'config:update': (p: { minIntervalMs: number; minDistanceM: number }) => void;
}

// ── /dashboard namespace ───────────────────────────────────────────
export interface DashboardClientToServer {
  'group:watch': (p: { groupId: string }, ack: (r: Ack<{ devices: LocationPayload[] }>) => void) => void;
  'group:unwatch': (p: { groupId: string }) => void;
}

export interface DashboardServerToClient {
  'device:location': (p: LocationPayload) => void;
  'device:status': (p: { deviceId: string; status: DeviceOnlineStatus; at: string }) => void;
  'command:updated': (p: { commandId: string; deviceId: string; status: string }) => void;
  'alert:created': (p: { alertId: string; deviceId: string; kind: string; at: string }) => void;
  'auth:expired': () => void;
}

// ── per-socket data (socket.data) ──────────────────────────────────
export interface DeviceSocketData { deviceId: string; groupId: string }
export interface DashboardSocketData { user: { id: string; role: string }; tokenExp: number }
```

With these, the compiler catches a misspelt event name or a wrong payload on both sides. On the server, wrap them in typed aliases (section 25.10 keeps these in `realtime.types.server.ts`):

```typescript
import type { Namespace, Socket } from 'socket.io';
import type {
  DeviceClientToServer, DeviceServerToClient, DeviceSocketData,
} from './realtime.types';

// Typed namespace and socket for the /devices gateway
export type DevicesNamespace = Namespace<
  DeviceClientToServer, DeviceServerToClient, Record<string, never>, DeviceSocketData
>;
export type DeviceSocket = Socket<
  DeviceClientToServer, DeviceServerToClient, Record<string, never>, DeviceSocketData
>;

// nsp.to('device:7').emit('comand', ...)   ← compile error: no such event
```

> **Common mistake:** Changing an event's payload shape in the API and deploying it, while thousands of phones still run the old NOX app. HTTP APIs have versioning (section 23.20); events need the same care. Only **add** optional fields to existing events. For a breaking change, introduce a new event name (`location:update:v2`), support both until old app versions are gone, and check the app version sent in the `heartbeat` or in the `auth` payload.

> **Difference:** **an event vs a REST endpoint for the same action.** If an action needs a reliable answer, an audit trail, file uploads or caching, keep it as REST, even in a real-time app. NOX admins lock a device with `POST /api/v1/devices/7/commands`, not with a socket event, because the request needs authentication, roles, validation, rate limiting, a database record and a clear HTTP status. The **result** then flows back over the socket. Use socket events for high-frequency data (locations, heartbeats) and live notifications.

> **In one line:** Treat events as a public API: consistent `entity:action` names, small timestamped object payloads, shared TypeScript types, and additive changes only.

## 25.10 The NOX real-time backend in NestJS

Now put the pieces together into the real-time core of the NOX API: two namespaces, two kinds of authentication, typed events and services behind thin gateways. Later sections add presence (25.13), location storage (25.14), delivery guarantees (25.15) and scaling (25.16) to this same code.

### Project structure

```text
nox-api/
├── prisma/
│   └── schema.prisma            # Group, GroupMember, Device, DeviceCommand...
├── src/
│   ├── main.ts                  # useWebSocketAdapter(RedisIoAdapter) (25.16)
│   ├── app.module.ts
│   ├── generated/prisma/        # Prisma 7 client (Chapter 23)
│   ├── prisma/                  # PrismaService
│   ├── auth/                    # HTTP login, JWT (Chapter 24)
│   ├── realtime/
│   │   ├── realtime.module.ts   # @Global: RealtimePublisher
│   │   ├── realtime.publisher.ts
│   │   ├── realtime.types.ts    # event maps shared with Next.js (25.9)
│   │   ├── ws-validation.pipe.ts
│   │   ├── ws-exceptions.filter.ts
│   │   ├── ws-roles.guard.ts
│   │   ├── ws-rate-limiter.ts   # per-socket limits (25.18)
│   │   └── redis-io.adapter.ts  # multi-server support (25.16)
│   ├── devices/
│   │   ├── devices.module.ts
│   │   ├── device-auth.service.ts
│   │   └── devices.gateway.ts   # namespace /devices (phones)
│   ├── dashboard/
│   │   ├── dashboard.module.ts
│   │   ├── dashboard-auth.service.ts
│   │   └── dashboard.gateway.ts # namespace /dashboard (admins)
│   ├── presence/presence.service.ts       # online/offline (25.13)
│   ├── locations/locations.service.ts     # throttle + store (25.14)
│   └── commands/                          # REST + delivery (25.15, 25.20)
│       ├── commands.controller.ts
│       └── commands.service.ts
└── test/
    └── devices.e2e-spec.ts      # socket.io-client against the real app (25.19)
```

### The data model

```text
// prisma/schema.prisma (NOX real-time models)
// User and Role come from Chapter 24.

model Group {
  id      String        @id @default(uuid())
  name    String
  devices Device[]
  members GroupMember[]
}

model GroupMember {               // which users may watch which groups
  userId  String
  groupId String
  group   Group  @relation(fields: [groupId], references: [id],
                           onDelete: Cascade)
  @@id([userId, groupId])
}

model Device {
  id           String              @id @default(uuid())
  name         String
  groupId      String
  group        Group               @relation(fields: [groupId],
                                             references: [id])
  tokenHash    String              @unique // SHA-256 of the device token
  revokedAt    DateTime?                   // set when a phone is lost
  isLocked     Boolean             @default(false)
  lastSeenAt   DateTime?
  lastLocation DeviceLastLocation?
  points       LocationPoint[]
  commands     DeviceCommand[]
  createdAt    DateTime            @default(now())
}

model DeviceLastLocation {        // exactly one row per device (25.14)
  deviceId   String   @id
  device     Device   @relation(fields: [deviceId], references: [id],
                                onDelete: Cascade)
  lat        Float
  lng        Float
  accuracyM  Float?
  speedMps   Float?
  batteryPct Int?
  recordedAt DateTime             // when the phone measured it
  updatedAt  DateTime @updatedAt  // when the server stored it
}

model LocationPoint {             // history: many rows per device (25.14)
  id         BigInt   @id @default(autoincrement())
  deviceId   String
  device     Device   @relation(fields: [deviceId], references: [id],
                                onDelete: Cascade)
  lat        Float
  lng        Float
  accuracyM  Float?
  recordedAt DateTime
  @@index([deviceId, recordedAt])
}

enum CommandType {
  LOCK
  UNLOCK
  RING
  WIPE_CACHE
}

enum CommandStatus {
  PENDING                         // stored, not yet delivered
  SENT                            // emitted to an online device
  ACKED                           // device confirmed it ran
  FAILED                          // device reported a failure
  EXPIRED                         // never delivered in time
}

model DeviceCommand {
  id          String        @id @default(uuid())
  deviceId    String
  device      Device        @relation(fields: [deviceId],
                                      references: [id], onDelete: Cascade)
  type        CommandType
  status      CommandStatus @default(PENDING)
  createdById String
  detail      String?
  createdAt   DateTime      @default(now())
  sentAt      DateTime?
  ackedAt     DateTime?
  expiresAt   DateTime
  @@index([deviceId, status])
}
```

```bash
npx prisma migrate dev --name realtime_models
```

### Authenticating devices

Each phone receives a random **device token** once, when an admin enrolls it. The server stores only its SHA-256 hash. A fast hash is fine here, unlike for passwords (section 24.2), because the token is 256 random bits, so there is nothing to guess.

```typescript
// src/devices/device-auth.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import type { DeviceSocket } from '../realtime/realtime.types.server';

@Injectable()
export class DeviceAuthService {
  private readonly logger = new Logger(DeviceAuthService.name);

  constructor(private readonly prisma: PrismaService) {}

  static hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  // Returns a Socket.IO middleware function bound to this service
  middleware() {
    return async (socket: DeviceSocket, next: (err?: Error) => void) => {
      try {
        const token: unknown = socket.handshake.auth?.token;
        if (typeof token !== 'string' || token.length < 40) {
          return next(new Error('UNAUTHORIZED'));
        }

        const device = await this.prisma.device.findUnique({
          where: { tokenHash: DeviceAuthService.hash(token) },
          select: { id: true, groupId: true, revokedAt: true },
        });
        if (!device || device.revokedAt) return next(new Error('UNAUTHORIZED'));

        socket.data.deviceId = device.id;   // trusted from now on
        socket.data.groupId = device.groupId;
        next();
      } catch (err) {
        this.logger.error('device auth failed', err as Error);
        next(new Error('UNAVAILABLE'));      // a server problem, not a bad token
      }
    };
  }
}
```

```typescript
// src/realtime/realtime.types.server.ts: server-only typed aliases (25.9)
import type { Namespace, Socket } from 'socket.io';
import type {
  DashboardClientToServer, DashboardServerToClient, DashboardSocketData,
  DeviceClientToServer, DeviceServerToClient, DeviceSocketData,
} from './realtime.types';

type NoEvents = Record<string, never>;
export type DevicesNamespace = Namespace<DeviceClientToServer, DeviceServerToClient, NoEvents, DeviceSocketData>;
export type DeviceSocket = Socket<DeviceClientToServer, DeviceServerToClient, NoEvents, DeviceSocketData>;
export type DashboardNamespace = Namespace<DashboardClientToServer, DashboardServerToClient, NoEvents, DashboardSocketData>;
export type DashboardSocket = Socket<DashboardClientToServer, DashboardServerToClient, NoEvents, DashboardSocketData>;
```

> **Note:** The typed aliases live in a separate `.server.ts` file so that `realtime.types.ts` imports nothing from `socket.io` and can be shared with the Next.js dashboard as plain types.

### Authenticating dashboard users

Admins reuse the access token from Chapter 24. `JwtService` is already configured in `AuthModule`; export it (or import `JwtModule` again) so the dashboard module can inject it.

```typescript
// src/dashboard/dashboard-auth.service.ts
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AccessTokenPayload } from '../auth/auth.types';     // section 24.4
import type { DashboardSocket } from '../realtime/realtime.types.server';

@Injectable()
export class DashboardAuthService {
  constructor(private readonly jwt: JwtService) {}

  middleware() {
    return async (socket: DashboardSocket, next: (err?: Error) => void) => {
      const token: unknown = socket.handshake.auth?.token;
      if (typeof token !== 'string') return next(new Error('UNAUTHORIZED'));
      try {
        const payload = await this.jwt.verifyAsync<AccessTokenPayload & { exp: number }>(token, {
          issuer: 'nox-api',
        });
        socket.data.user = { id: payload.sub, role: payload.role };
        socket.data.tokenExp = payload.exp;
        next();
      } catch {
        const err = new Error('UNAUTHORIZED') as Error & { data?: unknown };
        err.data = { code: 'TOKEN_INVALID_OR_EXPIRED' };   // client reads err.data
        next(err);
      }
    };
  }
}
```

### The devices gateway

```typescript
// src/devices/devices.gateway.ts
import { Logger, UseFilters, UsePipes } from '@nestjs/common';
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayDisconnect,
  OnGatewayInit, SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { CommandsService } from '../commands/commands.service';
import { LocationUpdateDto } from '../locations/dto/location-update.dto';
import { LocationsService } from '../locations/locations.service';
import { PresenceService } from '../presence/presence.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import type { Ack } from '../realtime/realtime.types';
import type { DeviceSocket, DevicesNamespace } from '../realtime/realtime.types.server';
import { WsExceptionsFilter } from '../realtime/ws-exceptions.filter';
import { WsValidationPipe } from '../realtime/ws-validation.pipe';
import { CommandAckDto, HeartbeatDto } from './dto';
import { DeviceAuthService } from './device-auth.service';

@UseFilters(WsExceptionsFilter)
@UsePipes(WsValidationPipe)
@WebSocketGateway({ namespace: '/devices' })
export class DevicesGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(DevicesGateway.name);

  @WebSocketServer() nsp!: DevicesNamespace;

  constructor(
    private readonly auth: DeviceAuthService,
    private readonly publisher: RealtimePublisher,
    private readonly presence: PresenceService,
    private readonly locations: LocationsService,
    private readonly commands: CommandsService,
  ) {}

  afterInit(nsp: DevicesNamespace) {
    nsp.use(this.auth.middleware());        // runs before handleConnection
    this.publisher.attachDevices(nsp);
  }

  async handleConnection(client: DeviceSocket) {
    const { deviceId, groupId } = client.data;
    await client.join([`device:${deviceId}`, `group:${groupId}`]);
    await this.presence.deviceConnected(deviceId, groupId);
    await this.commands.deliverPending(deviceId);   // commands queued while offline (25.15)
    this.logger.debug(`device ${deviceId} connected (${client.id})`);
  }

  async handleDisconnect(client: DeviceSocket) {
    const { deviceId, groupId } = client.data;
    if (deviceId) await this.presence.deviceDisconnected(deviceId, groupId);
  }

  @SubscribeMessage('location:update')
  async onLocation(
    @MessageBody() dto: LocationUpdateDto,
    @ConnectedSocket() client: DeviceSocket,
  ): Promise<Ack> {
    // deviceId comes from the authenticated socket, NEVER from the payload
    await this.locations.ingest(client.data.deviceId, client.data.groupId, dto);
    return { ok: true };
  }

  @SubscribeMessage('heartbeat')
  async onHeartbeat(@MessageBody() dto: HeartbeatDto, @ConnectedSocket() client: DeviceSocket) {
    await this.presence.touch(client.data.deviceId, dto);   // no reply needed
  }

  @SubscribeMessage('command:ack')
  async onCommandAck(
    @MessageBody() dto: CommandAckDto,
    @ConnectedSocket() client: DeviceSocket,
  ): Promise<Ack> {
    const updated = await this.commands.markAcked(client.data.deviceId, dto);
    return updated ? { ok: true } : { ok: false, error: 'UNKNOWN_COMMAND' };
  }
}
```

```typescript
// src/devices/dto/index.ts
import { IsBoolean, IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';

export class HeartbeatDto {
  @IsOptional() @IsInt() @Min(0) @Max(100) batteryPct?: number;
  @IsString() @MaxLength(20) appVersion!: string;
}

export class CommandAckDto {
  @IsUUID() commandId!: string;
  @IsBoolean() success!: boolean;
  @IsOptional() @IsString() @MaxLength(200) detail?: string;
}
```

> **Warning:** Never trust ids that a client puts in a payload to say who it is. If `location:update` accepted `{ deviceId: '7', lat, lng }`, any enrolled phone could move any other device on the admin map. Identity comes only from `client.data`, which your middleware filled in after checking the token.

### The dashboard gateway

```typescript
// src/dashboard/dashboard.gateway.ts
import { UseFilters, UsePipes } from '@nestjs/common';
import {
  ConnectedSocket, MessageBody, OnGatewayConnection, OnGatewayInit,
  SubscribeMessage, WebSocketGateway, WebSocketServer,
} from '@nestjs/websockets';
import { IsUUID } from 'class-validator';
import { LocationsService } from '../locations/locations.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import type { Ack, LocationPayload } from '../realtime/realtime.types';
import type { DashboardNamespace, DashboardSocket } from '../realtime/realtime.types.server';
import { WsExceptionsFilter } from '../realtime/ws-exceptions.filter';
import { WsValidationPipe } from '../realtime/ws-validation.pipe';
import { DashboardAuthService } from './dashboard-auth.service';

class WatchGroupDto {
  @IsUUID() groupId!: string;
}

@UseFilters(WsExceptionsFilter)
@UsePipes(WsValidationPipe)
@WebSocketGateway({ namespace: '/dashboard' })
export class DashboardGateway implements OnGatewayInit, OnGatewayConnection {
  @WebSocketServer() nsp!: DashboardNamespace;

  constructor(
    private readonly auth: DashboardAuthService,
    private readonly publisher: RealtimePublisher,
    private readonly prisma: PrismaService,
    private readonly locations: LocationsService,
  ) {}

  afterInit(nsp: DashboardNamespace) {
    nsp.use(this.auth.middleware());
    this.publisher.attachDashboard(nsp);
  }

  handleConnection(client: DashboardSocket) {
    client.join(`user:${client.data.user.id}`);   // for "log out everywhere" and personal alerts

    // End the session when the access token expires (section 25.7)
    const msLeft = client.data.tokenExp * 1000 - Date.now();
    const timer = setTimeout(() => {
      client.emit('auth:expired');
      client.disconnect(true);
    }, Math.max(msLeft, 0));
    client.once('disconnect', () => clearTimeout(timer));
  }

  @SubscribeMessage('group:watch')
  async watch(
    @MessageBody() { groupId }: WatchGroupDto,
    @ConnectedSocket() client: DashboardSocket,
  ): Promise<Ack<{ devices: LocationPayload[] }>> {
    const { id, role } = client.data.user;
    const member = role === 'ADMIN' || (await this.prisma.groupMember.findUnique({
      where: { userId_groupId: { userId: id, groupId } },
    }));
    if (!member) return { ok: false, error: 'FORBIDDEN' };       // authorise before join

    await client.join(`group:${groupId}`);
    // Send the current picture straight away; live updates follow as events
    const devices = await this.locations.lastKnownForGroup(groupId);
    return { ok: true, data: { devices } };
  }

  @SubscribeMessage('group:unwatch')
  async unwatch(@MessageBody() { groupId }: WatchGroupDto, @ConnectedSocket() client: DashboardSocket) {
    await client.leave(`group:${groupId}`);
  }
}
```

> **Key idea:** A client that subscribes to live data needs two things: the **current state** (a snapshot) and then the **changes** (events). `group:watch` returns the snapshot in the ack and joins the room for the changes. Without the snapshot, a freshly opened map stays empty until every device happens to move.

### Wiring the modules

```typescript
// src/devices/devices.module.ts
import { Module } from '@nestjs/common';
import { CommandsModule } from '../commands/commands.module';
import { LocationsModule } from '../locations/locations.module';
import { PresenceModule } from '../presence/presence.module';
import { DeviceAuthService } from './device-auth.service';
import { DevicesGateway } from './devices.gateway';

@Module({
  imports: [LocationsModule, PresenceModule, CommandsModule],
  providers: [DevicesGateway, DeviceAuthService],
})
export class DevicesModule {}
```

```typescript
// src/app.module.ts (imports)
imports: [
  ConfigModule.forRoot({ isGlobal: true /* validation: section 24.19 */ }),
  PrismaModule,
  RealtimeModule,       // @Global RealtimePublisher
  AuthModule,
  DevicesModule,
  DashboardModule,
  CommandsModule,
],
```

> **Common mistake:** Setting different server options (`pingInterval`, `maxHttpBufferSize`, `cors`, `transports`) on several gateways and expecting each to apply. All gateways on the same port and path share **one** Socket.IO server, created by whichever gateway Nest sets up first; later gateways only add namespaces to it, and their server-level options are silently ignored. Put server-wide options in one place, a custom `IoAdapter` (section 25.16), and keep only `namespace` in the decorators.

> **Common mistake:** Reading `process.env.ALLOWED_ORIGINS` inside the `@WebSocketGateway()` decorator. Decorators run when the file is imported, before `ConfigModule` has loaded `.env`, so the value is often `undefined` and CORS silently allows nothing (or, worse, you fall back to `*`). Configure CORS in the custom adapter, which runs after configuration is loaded.

> **Real-world example:** The first NOX prototype had one namespace and one `connection` handler that checked "is this a device or a user?" with `if` statements, and every gateway method began with role checks. Splitting it into `/devices` and `/dashboard`, each with its own middleware and its own event types, removed most of those checks, and made an entire class of bugs impossible: a dashboard socket simply has no `location:update` handler to abuse.

> **In one line:** Thin typed gateways per namespace, connection middleware registered in `afterInit`, identity only from `client.data`, authorisation before every `join`, and a publisher so the rest of the app can push events.

## 25.11 The Flutter client with `socket_io_client`

The NOX agent app on each phone is a Flutter app (Chapters 19 to 21). It connects to `/devices`, sends locations and heartbeats, and listens for commands. The Dart package **`socket_io_client`** is a port of the JavaScript client; version 3.x speaks the protocol of Socket.IO 4.7 and later.

```bash
flutter pub add socket_io_client
```

```yaml
# pubspec.yaml (the relevant part)
dependencies:
  flutter:
    sdk: flutter
  socket_io_client: ^3.1.6     # 3.x for Socket.IO servers 4.7+
  geolocator: ^14.0.0          # GPS positions (section 25.14)
  flutter_secure_storage: ^9.2.0  # device token storage (Chapter 21)
```

> **Note:** Check pub.dev for the newest versions when you add these; the caret (`^`) accepts newer minor versions automatically. The table on the `socket_io_client` page maps client versions to server versions. A 2.x client cannot talk to a modern server, which shows up as endless reconnect attempts.

### A socket service

Keep all socket code in one class, outside the widget tree, and expose **streams** that widgets and state management (Riverpod or Bloc, Chapter 20) can listen to.

```dart
// lib/realtime/nox_socket.dart
import 'dart:async';

import 'package:socket_io_client/socket_io_client.dart' as io;

class NoxSocket {
  NoxSocket({required this.baseUrl, required this.readDeviceToken});

  final String baseUrl;                              // e.g. https://api.nox.example.com
  final Future<String?> Function() readDeviceToken;  // from secure storage

  io.Socket? _socket;
  final _connected = StreamController<bool>.broadcast();
  final _commands = StreamController<Map<String, dynamic>>.broadcast();

  Stream<bool> get connected => _connected.stream;
  Stream<Map<String, dynamic>> get commands => _commands.stream;
  bool get isConnected => _socket?.connected ?? false;

  void connect() {
    if (_socket != null) return;                     // never create two sockets

    final socket = io.io(
      '$baseUrl/devices',
      io.OptionBuilder()
          .setTransports(['websocket'])              // required on Android/iOS
          .disableAutoConnect()                      // we call connect() below
          .enableForceNew()                          // do not reuse a cached old socket
          .enableReconnection()
          .setReconnectionDelay(1000)                // first retry after ~1 s
          .setReconnectionDelayMax(15000)            // back off up to 15 s
          // Called before EVERY connection attempt, so reconnects use a fresh token
          .setAuthFn((send) async => send({'token': await readDeviceToken() ?? ''}))
          .build(),
    );

    socket.onConnect((_) => _connected.add(true));

    socket.onDisconnect((reason) {
      _connected.add(false);
      // A server-side disconnect is deliberate: the client will not retry by itself
      if (reason == 'io server disconnect') {
        Future.delayed(const Duration(seconds: 5), () => socket.connect());
      }
    });

    socket.onConnectError((err) {
      // 'UNAUTHORIZED' means the token was revoked: stop and ask for re-enrolment
      if (err is Map && err['message'] == 'UNAUTHORIZED') {
        socket.disconnect();
      }
    });

    socket.on('command', (data) {
      _commands.add(Map<String, dynamic>.from(data as Map));
    });

    socket.connect();
    _socket = socket;
  }

  /// Sends one location and waits up to 5 s for the server's ack.
  Future<bool> sendLocation(Map<String, dynamic> point) async {
    final socket = _socket;
    if (socket == null || !socket.connected) return false;   // caller buffers it (25.15)
    try {
      final res = await socket.timeout(5000).emitWithAckAsync('location:update', point);
      return res is Map && res['ok'] == true;
    } catch (_) {
      return false;                                          // timed out
    }
  }

  void sendHeartbeat({int? batteryPct, required String appVersion}) {
    _socket?.emit('heartbeat', {'batteryPct': batteryPct, 'appVersion': appVersion});
  }

  Future<void> ackCommand(String commandId, {required bool success, String? detail}) async {
    await _socket?.timeout(5000).emitWithAckAsync('command:ack', {
      'commandId': commandId,
      'success': success,
      if (detail != null) 'detail': detail,
    });
  }

  /// Close the connection and free native resources.
  void dispose() {
    _socket?.dispose();          // dispose(), not just disconnect(), avoids iOS leaks
    _socket = null;
    _connected.close();
    _commands.close();
  }
}
```

| Option builder method | Purpose |
|---|---|
| `setTransports(['websocket'])` | Use WebSocket only; polling does not work on Flutter mobile |
| `disableAutoConnect()` | Create the socket now, connect when you call `connect()` |
| `enableForceNew()` | Always create a new connection; the package caches sockets by host and would otherwise reuse an old one with old options |
| `setAuth({...})` / `setAuthFn(fn)` | The `auth` payload; the function form runs before every attempt |
| `enableReconnection()`, `setReconnectionDelay`, `setReconnectionDelayMax`, `setReconnectionAttempts` | Automatic reconnect with back-off |
| `setAckTimeout(ms)` | A default timeout for every `emitWithAck` |
| `setExtraHeaders({...})` | HTTP headers on the handshake (native platforms only) |

### Using it in the app

```dart
// lib/realtime/realtime_controller.dart (a plain class; wrap in a Riverpod provider if you use one)
import 'dart:async';

import 'package:flutter/widgets.dart';

import 'nox_socket.dart';

class RealtimeController {
  RealtimeController(this.socket);

  final NoxSocket socket;
  StreamSubscription<Map<String, dynamic>>? _commandsSub;
  AppLifecycleListener? _lifecycle;

  void start() {
    socket.connect();
    _commandsSub = socket.commands.listen(_handleCommand);

    // Reconnect promptly when the user returns to the app
    _lifecycle = AppLifecycleListener(
      onResume: () { if (!socket.isConnected) socket.connect(); },
    );
  }

  Future<void> _handleCommand(Map<String, dynamic> cmd) async {
    final id = cmd['commandId'] as String;
    try {
      switch (cmd['type']) {
        case 'LOCK':
          await DeviceControl.lock();        // platform channel to native code (Chapter 21)
        case 'UNLOCK':
          await DeviceControl.unlock();
        case 'RING':
          await DeviceControl.ring();
      }
      await socket.ackCommand(id, success: true);
    } catch (e) {
      await socket.ackCommand(id, success: false, detail: e.toString());
    }
  }

  void stop() {
    _commandsSub?.cancel();
    _lifecycle?.dispose();
    socket.dispose();
  }
}
```

```dart
// A widget that shows the connection state
StreamBuilder<bool>(
  stream: realtime.socket.connected,
  initialData: realtime.socket.isConnected,
  builder: (context, snap) => Icon(
    snap.data == true ? Icons.cloud_done : Icons.cloud_off,
    color: snap.data == true ? Colors.green : Colors.grey,
  ),
)
```

> **Common mistake:** Creating the socket inside a widget's `build()` method or in `initState()` of a screen that is rebuilt or revisited. Each visit opens another connection, every event handler is registered again, and commands are executed two or three times. Create the socket once, in a service owned by the app (or a Riverpod provider that is kept alive), and dispose it only on logout or app shutdown.

> **Common mistake:** Calling `socket.connect()` while `autoConnect` is still enabled (the default). The package then connects twice and registers handlers twice. Either disable auto-connect and call `connect()` yourself, as above, or never call it.

> **Warning:** A Flutter app in the background may be paused by Android or iOS, which kills the socket. Long-running background location requires a **foreground service** with a visible notification on Android and the background location capability on iOS (Chapter 21). Even then, the operating system may stop the app. Never rely on the socket alone for critical commands; section 25.15 adds an FCM fallback.

> **Tip:** When testing on an Android emulator, the host machine is `10.0.2.2`, not `localhost`: use `http://10.0.2.2:3000`. On a real phone, use your laptop's LAN IP and make sure the NestJS app listens on `0.0.0.0` (`app.listen(3000, '0.0.0.0')`).

> **In one line:** In Flutter, create one `socket_io_client` socket in a service with WebSocket transport, an `auth` function, reconnection and streams for events, and `dispose()` it when you are done.

## 25.12 The React and Next.js client

The NOX admin panel is a Next.js app (Chapter 17). The official JavaScript client is `socket.io-client`.

```bash
npm install socket.io-client
```

```ini
# .env.local (Next.js): public because the browser needs it
NEXT_PUBLIC_API_URL=http://localhost:3000
```

### One socket per app, created on demand

```typescript
// src/lib/dashboard-socket.ts
import { io, type Socket } from 'socket.io-client';
import type {
  DashboardClientToServer, DashboardServerToClient,
} from '@/realtime/realtime.types';      // the shared file from 25.9
import { getAccessToken } from '@/lib/auth-client';   // refreshes when needed (24.6)

// Client-side generics are reversed: <events I receive, events I send>
export type DashboardClientSocket = Socket<DashboardServerToClient, DashboardClientToServer>;

let socket: DashboardClientSocket | null = null;

export function getDashboardSocket(): DashboardClientSocket {
  if (!socket) {
    socket = io(`${process.env.NEXT_PUBLIC_API_URL}/dashboard`, {
      transports: ['websocket'],
      autoConnect: false,                          // connect when a component needs it
      auth: async (cb) => cb({ token: await getAccessToken() }),
    });

    socket.on('connect_error', (err) => {
      if (!socket?.active) console.warn('dashboard socket refused:', err.message);
    });
    socket.on('auth:expired', () => {
      socket?.once('disconnect', () => socket?.connect());   // auth() fetches a new token
    });
  }
  return socket;
}

export function closeDashboardSocket() {          // call on logout
  socket?.disconnect();
  socket = null;
}
```

### A hook for live group data

```tsx
// src/hooks/use-live-group.ts
'use client';

import { useEffect, useState } from 'react';
import { getDashboardSocket } from '@/lib/dashboard-socket';
import type { LocationPayload } from '@/realtime/realtime.types';

type DeviceMap = Record<string, LocationPayload>;

export function useLiveGroup(groupId: string) {
  const [devices, setDevices] = useState<DeviceMap>({});
  const [online, setOnline] = useState<Record<string, boolean>>({});
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = getDashboardSocket();

    // Rooms are lost when a connection is replaced, so (re)subscribe on EVERY connect
    const subscribe = async () => {
      try {
        const res = await socket.timeout(5000).emitWithAck('group:watch', { groupId });
        if (res.ok) {
          setDevices(Object.fromEntries(res.data.devices.map((d) => [d.deviceId, d])));
        }
      } catch {
        /* timed out; the next reconnect will try again */
      }
    };

    const onConnect = () => { setConnected(true); void subscribe(); };
    const onDisconnect = () => setConnected(false);

    const onLocation = (p: LocationPayload) =>
      setDevices((prev) => {
        const old = prev[p.deviceId];
        // Ignore stale or out-of-order updates (both are UTC ISO strings)
        if (old && old.recordedAt >= p.recordedAt) return prev;
        return { ...prev, [p.deviceId]: p };
      });

    const onStatus = (s: { deviceId: string; status: 'online' | 'offline' }) =>
      setOnline((prev) => ({ ...prev, [s.deviceId]: s.status === 'online' }));

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('device:location', onLocation);
    socket.on('device:status', onStatus);

    if (socket.connected) onConnect();
    else socket.connect();

    // Cleanup: remove exactly these listeners, and leave the room
    return () => {
      socket.emit('group:unwatch', { groupId });
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('device:location', onLocation);
      socket.off('device:status', onStatus);
    };
  }, [groupId]);

  return { devices, online, connected };
}
```

```tsx
// src/app/(admin)/groups/[groupId]/live-map.tsx
'use client';

import { useLiveGroup } from '@/hooks/use-live-group';

export function LiveMap({ groupId }: { groupId: string }) {
  const { devices, online, connected } = useLiveGroup(groupId);

  return (
    <section>
      <p className={connected ? 'text-green-600' : 'text-amber-600'}>
        {connected ? 'Live' : 'Reconnecting…'}
      </p>
      <ul>
        {Object.values(devices).map((d) => (
          <li key={d.deviceId}>
            {d.deviceId}: {d.lat.toFixed(5)}, {d.lng.toFixed(5)}{' '}
            {online[d.deviceId] === false ? '(offline)' : ''}
          </li>
        ))}
      </ul>
    </section>
  );
}
```

> **Common mistake:** Calling `socket.off('device:location')` without the handler in a cleanup function. That removes **every** listener for the event, including those of other components that share the socket, so another panel silently stops updating. Pass the same function you registered, as in the hook above.

> **Common mistake:** Using the socket in a Server Component or at the top level of a module that Next.js renders on the server. There is no browser and no long-lived process per user there. Socket code belongs in files marked `'use client'`, inside `useEffect`, which runs only in the browser.

> **Difference:** **React Strict Mode in development vs production.** In development, React 19 mounts every component, unmounts it and mounts it again, so effects run twice. With a shared socket and a correct cleanup, the second run simply re-registers the listeners; without cleanup, every event is handled twice. Production runs effects once. If something only happens twice in development, check your cleanup.

> **Tip:** Show the connection state in the UI ("Live" / "Reconnecting…"). Users trust a dashboard far more when it admits it is reconnecting than when it silently shows old positions.

> **In one line:** In React, keep one shared socket in a module, subscribe inside `useEffect` with matching `off` calls in the cleanup, and re-request the snapshot on every `connect`.

## 25.13 Presence and online status

**Presence** means knowing who or what is connected right now: green dots next to names in a chat, "online" badges on NOX devices. It sounds trivial ("online while the socket is open") and is not, because:

- One user or device can have **several sockets** (phone and laptop, two browser tabs, an old socket not yet timed out alongside a new one).
- Phones **flap**: switching from Wi-Fi to 4G drops the socket for a few seconds and reconnects.
- Servers **crash** without running any `disconnect` handlers.
- With several servers, no single process sees every socket.

### Rooms as the source of truth, with a grace period

Each device's sockets are in the room `device:<id>`. The device is online if that room is not empty. On disconnect, wait a short **grace period** before announcing "offline", then check the room again. `fetchSockets()` works across servers once the Redis adapter is installed.

```typescript
// src/presence/presence.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import type { HeartbeatDto } from '../devices/dto';

const OFFLINE_GRACE_MS = 15_000;          // ignore short network flaps

@Injectable()
export class PresenceService {
  private readonly pendingOffline = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: RealtimePublisher,
  ) {}

  async deviceConnected(deviceId: string, groupId: string) {
    const pending = this.pendingOffline.get(deviceId);
    if (pending) {                          // it came back within the grace period
      clearTimeout(pending);
      this.pendingOffline.delete(deviceId);
    }
    await this.prisma.device.update({ where: { id: deviceId }, data: { lastSeenAt: new Date() } });
    this.announce(deviceId, groupId, 'online');
  }

  async deviceDisconnected(deviceId: string, groupId: string) {
    clearTimeout(this.pendingOffline.get(deviceId));
    const timer = setTimeout(async () => {
      this.pendingOffline.delete(deviceId);
      // Still no socket for this device on ANY server?
      const sockets = await this.publisher.devices.in(`device:${deviceId}`).fetchSockets();
      if (sockets.length === 0) this.announce(deviceId, groupId, 'offline');
    }, OFFLINE_GRACE_MS);
    this.pendingOffline.set(deviceId, timer);
  }

  async touch(deviceId: string, hb: HeartbeatDto) {
    await this.prisma.device.update({ where: { id: deviceId }, data: { lastSeenAt: new Date() } });
    // battery level and app version could be stored here as well
  }

  private announce(deviceId: string, groupId: string, status: 'online' | 'offline') {
    this.publisher.dashboard
      .to(`group:${groupId}`)
      .emit('device:status', { deviceId, status, at: new Date().toISOString() });
  }
}
```

### Covering crashes: last seen plus a sweeper

If a server process crashes, its grace-period timers die with it, and no one announces that its devices went offline. The backstop is **`lastSeenAt`**, updated on connect and on every heartbeat (every 60 seconds from the app), plus a scheduled job (section 24.11) that marks devices whose `lastSeenAt` is older than, say, 3 minutes as offline. The dashboard can also compute "last seen 4 minutes ago" from the same column, which is often more useful to an operator than a binary dot.

```typescript
// src/presence/presence.sweeper.ts
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PresenceSweeper {
  constructor(private readonly prisma: PrismaService) {}

  // Run in ONE process only (a dedicated scheduler or a BullMQ job, section 24.12)
  @Cron(CronExpression.EVERY_MINUTE)
  async markStale() {
    const cutoff = new Date(Date.now() - 3 * 60_000);
    const stale = await this.prisma.device.findMany({
      where: { lastSeenAt: { lt: cutoff, gt: new Date(Date.now() - 10 * 60_000) } },
      select: { id: true, groupId: true },
    });
    // emit 'device:status' offline for each (via RealtimePublisher), as in announce()
    return stale.length;
  }
}
```

> **Difference:** **connected vs online vs active.** **Connected** means a socket exists right now. **Online** is your product's decision, usually "connected, or disconnected for less than the grace period". **Active** means the user or device is actually doing something (moving, typing, sending heartbeats). Decide which one each badge in the UI shows, and name it accordingly.

> **Common mistake:** Keeping presence in a `Map<userId, socketId>` in one process. It breaks with two tabs (the second overwrites the first; closing either makes the user "offline"), and it breaks completely with two servers. Use rooms (with the Redis adapter) or a Redis set of socket ids per user, never a single in-memory map.

> **Real-world example:** In NOX, field phones often pass through areas with weak signal. Before the 15-second grace period was added, the admin map showed devices blinking between online and offline several times a minute, and operators were paged for "device offline" alerts that fixed themselves. With the grace period and a "last seen" label, the blinking disappeared and real outages (a phone switched off) still appeared within 15 to 60 seconds.

> **In one line:** Presence is "is there any socket in this entity's room?", checked after a grace period, backed by a `lastSeenAt` column and a sweeper for crashes.

## 25.14 Live location tracking for NOX

Location tracking is the feature NOX is built around, and it shows every real-time trade-off at once: battery against freshness, bandwidth against detail, speed against durability.

```text
NOX location pipeline

  Phone (Flutter)
  ┌───────────────────────────────┐
  │ GPS stream (geolocator)       │
  │ client throttle:              │
  │   moved ≥ 25 m, or            │
  │   ≥ 60 s since the last send  │
  │ offline buffer (25.15)        │
  └──────────────┬────────────────┘
                 │ WSS: location:update      ▲ ack { ok: true }
                 ▼                           │
  NestJS, namespace /devices
  ┌───────────────────────────────┐
  │ 1. auth: deviceId from token  │
  │ 2. validate the DTO           │
  │ 3. server throttle            │
  │ 4. upsert last location ──────┼──► PostgreSQL
  │ 5. buffer history, flush 5 s ─┼──► PostgreSQL
  │ 6. fan out to dashboards      │
  └──────────────┬────────────────┘
                 │ volatile emit to group:<id>
                 ▼
  Next.js admin map (namespace /dashboard)
```

### Throttling on the phone

A GPS chip can report a position every second. Sending all of them would drain the battery (the radio stays awake), use mobile data, and flood the server. Throttle on the phone first, by **distance** and by **time**.

```dart
// lib/realtime/location_reporter.dart
import 'dart:async';

import 'package:geolocator/geolocator.dart';

import 'nox_socket.dart';

class LocationReporter {
  LocationReporter(this.socket);

  final NoxSocket socket;
  StreamSubscription<Position>? _sub;
  Timer? _keepAlive;
  Position? _lastSent;
  DateTime _lastSentAt = DateTime.fromMillisecondsSinceEpoch(0);

  static const minInterval = Duration(seconds: 5);   // never more often than this
  static const maxSilence = Duration(seconds: 60);   // send at least this often

  void start() {
    // The OS only wakes us when the phone has moved 25 m (saves battery)
    const settings = LocationSettings(accuracy: LocationAccuracy.high, distanceFilter: 25);
    _sub = Geolocator.getPositionStream(locationSettings: settings).listen(_onPosition);

    // A stationary phone still reports once a minute, so the map shows it as fresh
    _keepAlive = Timer.periodic(maxSilence, (_) async {
      if (DateTime.now().difference(_lastSentAt) >= maxSilence) {
        _onPosition(await Geolocator.getCurrentPosition());
      }
    });
  }

  Future<void> _onPosition(Position p) async {
    final now = DateTime.now();
    if (now.difference(_lastSentAt) < minInterval) return;   // time throttle
    if (p.accuracy > 200) return;                             // too inaccurate to show

    _lastSent = p;
    _lastSentAt = now;
    await socket.sendLocation({
      'lat': p.latitude,
      'lng': p.longitude,
      'accuracyM': p.accuracy,
      'speedMps': p.speed < 0 ? null : p.speed,
      'recordedAt': p.timestamp.toUtc().toIso8601String(),  // the GPS fix time
    });
    // If sendLocation returns false, the offline buffer (25.15) keeps the point
  }

  void stop() {
    _sub?.cancel();
    _keepAlive?.cancel();
  }
}
```

> **Tip:** Make the rates **server-controlled**. The `config:update` event in section 25.9 lets the API tell a device "send every 5 s" while an admin is watching its group on the live map, and "every 60 s" otherwise. Most of the time nobody is watching, so most of the battery and bandwidth is saved, and the map is still smooth when it matters.

### Throttling and checking on the server

Never trust the client to throttle. A buggy app version or an attacker can send hundreds of updates a second. The server keeps the last accepted point per device and ignores updates that are both too soon and too close. It also rejects timestamps that are impossible.

```typescript
// src/locations/geo.ts
// Great-circle distance between two points in metres (haversine formula)
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6_371_000;                                   // Earth's radius in metres
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
```

### Storing the last known location

The most common question is "where is device 7 **now**?". Answering it from a history table with millions of rows (`ORDER BY recordedAt DESC LIMIT 1` per device) gets slow. Keep a separate table with **exactly one row per device**, and **upsert** into it. Because updates can arrive out of order (a buffered point from 10 minutes ago arriving after a fresh one), the upsert must only move forward in time. Prisma's `upsert` cannot express "update only if newer", so this uses a parameterised raw query (Chapter 28 covers `ON CONFLICT`, Chapter 31 covers `$executeRaw`).

```typescript
// src/locations/locations.service.ts
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import type { LocationPayload } from '../realtime/realtime.types';
import { LocationUpdateDto } from './dto/location-update.dto';
import { distanceM } from './geo';

const MIN_INTERVAL_MS = 4_000;
const MIN_DISTANCE_M = 10;
const MAX_FUTURE_MS = 60_000;              // allow small clock differences
const MAX_AGE_MS = 24 * 60 * 60_000;       // ignore points older than a day

@Injectable()
export class LocationsService implements OnModuleDestroy {
  private readonly logger = new Logger(LocationsService.name);
  private readonly lastAccepted = new Map<string, { t: number; lat: number; lng: number }>();
  private buffer: Prisma.LocationPointCreateManyInput[] = [];
  private readonly flushTimer = setInterval(() => void this.flush(), 5_000);

  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: RealtimePublisher,
  ) {}

  /** Returns true if the point was used, false if it was deliberately ignored. */
  async ingest(deviceId: string, groupId: string, dto: LocationUpdateDto): Promise<boolean> {
    const t = dto.recordedAt.getTime();
    const now = Date.now();
    if (t > now + MAX_FUTURE_MS || t < now - MAX_AGE_MS) return false;   // impossible time

    // Server-side throttle: drop points that are both too soon and too close
    const prev = this.lastAccepted.get(deviceId);
    if (prev && t - prev.t < MIN_INTERVAL_MS && distanceM(prev, dto) < MIN_DISTANCE_M) {
      return false;
    }
    this.lastAccepted.set(deviceId, { t, lat: dto.lat, lng: dto.lng });

    // 1. Last known location: insert, or update ONLY if this point is newer
    const changed = await this.prisma.$executeRaw`
      INSERT INTO "DeviceLastLocation"
        ("deviceId", "lat", "lng", "accuracyM", "speedMps", "batteryPct", "recordedAt", "updatedAt")
      VALUES
        (${deviceId}, ${dto.lat}, ${dto.lng}, ${dto.accuracyM ?? null}, ${dto.speedMps ?? null},
         ${dto.batteryPct ?? null}, ${dto.recordedAt}, now())
      ON CONFLICT ("deviceId") DO UPDATE SET
        "lat" = EXCLUDED."lat", "lng" = EXCLUDED."lng",
        "accuracyM" = EXCLUDED."accuracyM", "speedMps" = EXCLUDED."speedMps",
        "batteryPct" = EXCLUDED."batteryPct", "recordedAt" = EXCLUDED."recordedAt",
        "updatedAt" = now()
      WHERE "DeviceLastLocation"."recordedAt" < EXCLUDED."recordedAt"`;

    // 2. History: buffered and written in batches (cheaper than one INSERT per point)
    this.buffer.push({
      deviceId, lat: dto.lat, lng: dto.lng, accuracyM: dto.accuracyM, recordedAt: dto.recordedAt,
    });
    if (this.buffer.length >= 500) void this.flush();

    // 3. Fan out to dashboards, but only if this became the newest position
    if (changed === 1) {
      const payload: LocationPayload = {
        deviceId, lat: dto.lat, lng: dto.lng, accuracyM: dto.accuracyM,
        speedMps: dto.speedMps, batteryPct: dto.batteryPct,
        recordedAt: dto.recordedAt.toISOString(),
      };
      // volatile: if a dashboard cannot receive right now, skip it; a newer point follows
      this.publisher.dashboard.to(`group:${groupId}`).volatile.emit('device:location', payload);
    }
    return true;
  }

  async lastKnownForGroup(groupId: string): Promise<LocationPayload[]> {
    const rows = await this.prisma.deviceLastLocation.findMany({
      where: { device: { groupId } },
    });
    return rows.map((r) => ({
      deviceId: r.deviceId, lat: r.lat, lng: r.lng,
      accuracyM: r.accuracyM ?? undefined, speedMps: r.speedMps ?? undefined,
      batteryPct: r.batteryPct ?? undefined, recordedAt: r.recordedAt.toISOString(),
    }));
  }

  private async flush() {
    if (this.buffer.length === 0) return;
    const batch = this.buffer;
    this.buffer = [];
    try {
      await this.prisma.locationPoint.createMany({ data: batch });
    } catch (err) {
      this.logger.error(`lost ${batch.length} history points`, err as Error);
    }
  }

  async onModuleDestroy() {          // graceful shutdown (section 24.16): write what is left
    clearInterval(this.flushTimer);
    await this.flush();
  }
}
```

> **Note:** `$executeRaw` returns the number of affected rows. With `ON CONFLICT ... DO UPDATE ... WHERE`, an older point affects 0 rows, so the code knows not to broadcast it. All values are passed as parameters by the tagged template, so this is safe from SQL injection (Chapter 28).

> **Warning:** The in-memory history buffer loses up to 5 seconds of points if the process crashes. That is acceptable for a movement trail. It is **not** acceptable for data with legal or financial weight. For those, write synchronously or put each point on a durable queue (BullMQ, section 24.12) before acknowledging it.

> **Difference:** **last known location vs location history.** The last known location is **current state**: one row per device, overwritten, read constantly by the map. History is an **append-only log**: many rows per device, rarely read, used for trails and reports, and grows forever. Store them separately, index history by `(deviceId, recordedAt)`, and plan retention (for example, delete or archive points older than 90 days with a scheduled job, or use PostgreSQL partitioning by month, Chapter 29).

> **Difference:** **`emit` vs `volatile.emit`.** A normal emit is buffered if the receiver's connection is not ready, and sent later. A volatile emit is dropped instead. Use volatile for data that is replaced by the next message anyway (positions, sensor readings, typing indicators), so a slow dashboard is not flooded with stale points when it catches up. Never use volatile for commands, alerts or chat messages.

### Rooms for tracking

| Room | Members | Used for |
|---|---|---|
| `device:<id>` | The device's own sockets (`/devices`) | Commands to one device; presence checks |
| `group:<id>` in `/devices` | All devices in a group | Group-wide device messages (`config:update`) |
| `group:<id>` in `/dashboard` | Admins watching that group | Live locations, status, alerts |
| `user:<id>` in `/dashboard` | One admin's tabs and devices | Personal notifications, forced logout |

The same room name in two namespaces is two different rooms, so `group:<id>` can safely exist in both.

> **Real-world example:** Once NOX had a few thousand active devices, sending every point to every admin made the dashboard tab slow, because one country-wide view received hundreds of updates a second. The fix was the room design above (admins watch only the groups they open), server-controlled rates through `config:update`, and **coalescing** on the client: the hook keeps only the newest point per device and the map redraws at most every 500 ms. Server load fell, and the map became smoother.

> **In one line:** Throttle on the phone and again on the server, upsert one "last location" row only when the point is newer, batch the history, and fan out with volatile emits to the rooms that are watching.

## 25.15 Delivery guarantees and offline handling

Networks fail, phones sleep and servers restart. Every real-time design must answer: if a message is sent while something is broken, what happens to it?

### The three delivery guarantees

| Guarantee | Meaning | How you get it |
|---|---|---|
| **At most once** | Delivered once or not at all; never duplicated | Socket.IO's default `emit` |
| **At least once** | Never lost (while retries last), but may be duplicated | Ack + retry until acknowledged |
| **Exactly once (in effect)** | Each message's effect happens once | At least once + an **idempotency key** the receiver de-duplicates on |

> **Key idea:** True exactly-once delivery over an unreliable network is not achievable, because a lost ack looks identical to a lost message, so the sender must resend and the receiver may see a duplicate. What you can build is **exactly-once processing**: send at least once, give each message a unique id, and make the receiver ignore ids it has already handled.

> **Analogy:** The dispatcher in the control room repeats "unit 7, return to base" until she hears "copy that". Unit 7 might hear it twice. Because each instruction has a reference number, unit 7 knows "I already did instruction 91" and does not drive back to base twice.

### What Socket.IO already does

- **Client buffering.** Events emitted while the client is disconnected are kept in memory and sent after reconnection (unless they are volatile). This buffer disappears if the app is killed, and after a long outage it can send a burst of stale events.
- **Client retries.** With the `retries` and `ackTimeout` options, the JavaScript client (and `setRetries`/`setAckTimeout` in Dart) resends an event until it is acknowledged, which gives at-least-once delivery from client to server.
- **Server to client: nothing by default.** If the server emits to a socket that has just disconnected, the event is lost. When the client reconnects, it is a new socket with no rooms.

```typescript
// JavaScript client: at-least-once from client to server
const socket = io(url, {
  ackTimeout: 10_000,   // wait up to 10 s for each ack
  retries: 3,           // then resend, up to 3 times; every emit now needs an ack handler
});
```

### Connection state recovery

Since Socket.IO 4.6, the server can **recover** a connection that dropped briefly: when the client reconnects within a time limit, it gets the same `socket.id`, the same rooms and `socket.data`, and the server replays the packets it missed.

```typescript
const io = new Server(httpServer, {
  connectionStateRecovery: {
    maxDisconnectionDuration: 2 * 60_000,   // recover drops of up to 2 minutes
    skipMiddlewares: true,                  // do not re-run auth on a successful recovery
  },
});

io.on('connection', (socket) => {
  if (socket.recovered) {
    // rooms, socket.data and missed events were restored
  } else {
    // a new session (or recovery failed): join rooms, send a snapshot
  }
});
```

```typescript
// client
socket.on('connect', () => {
  if (!socket.recovered) requestSnapshot();   // only resync when recovery did not happen
});
```

> **Common mistake:** Treating connection state recovery as a delivery guarantee. It only works for short drops, it keeps missed packets in server memory (or in the adapter's storage), and it is **not supported by the classic Redis adapter**; with several servers you need an adapter that stores sessions, such as the Redis Streams adapter (`@socket.io/redis-streams-adapter`). It is a nice optimisation for brief network flaps. Correctness must still come from the snapshot-plus-events pattern and from durable storage.

### Durable delivery: the outbox pattern for commands

For anything that must not be lost, such as a remote lock, the **database is the source of truth**, and the socket is only the fast path. This is often called the **outbox** pattern: write the message to a table first, deliver it from there, and mark it delivered only when the receiver confirms.

```text
Remote LOCK: durable delivery

  Admin web ──POST /devices/7/commands──► API
                                          │ 1. INSERT DeviceCommand (PENDING)
                                          │ 2. device online?
                              ┌───────────┴────────────┐
                           yes│                        │no
                              ▼                        ▼
               emit 'command' to device:7     FCM data message: "wake up"
               status = SENT                          │
                              │                       │ app wakes, connects
                              │◄──────────────────────┘
                              │ handleConnection → deliverPending(7)
                              ▼
               device executes LOCK (once per commandId)
               emits 'command:ack' {commandId, success}
                              │
                              ▼
               UPDATE status = ACKED, device.isLocked = true
               emit 'command:updated' to dashboard rooms
```

```typescript
// src/commands/commands.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandStatus, CommandType } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimePublisher } from '../realtime/realtime.publisher';
import { PushService } from '../notifications/push.service';   // FCM (Chapter 21)

const COMMAND_TTL_MS = 10 * 60_000;     // a lock request older than 10 minutes is stale

@Injectable()
export class CommandsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publisher: RealtimePublisher,
    private readonly push: PushService,
  ) {}

  async create(deviceId: string, type: CommandType, createdById: string) {
    const device = await this.prisma.device.findUnique({ where: { id: deviceId } });
    if (!device) throw new NotFoundException();

    // 1. The database first: the command now survives restarts and disconnects
    const cmd = await this.prisma.deviceCommand.create({
      data: { deviceId, type, createdById, expiresAt: new Date(Date.now() + COMMAND_TTL_MS) },
    });

    // 2. Fast path if the device is connected to any server, wake-up path if not
    const sockets = await this.publisher.devices.in(`device:${deviceId}`).fetchSockets();
    if (sockets.length > 0) await this.send(cmd);
    else await this.push.wakeDevice(deviceId);   // high-priority FCM data message

    return cmd;
  }

  /** Called from DevicesGateway.handleConnection: deliver what was missed. */
  async deliverPending(deviceId: string) {
    const pending = await this.prisma.deviceCommand.findMany({
      where: {
        deviceId,
        status: { in: [CommandStatus.PENDING, CommandStatus.SENT] },  // SENT but never acked
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'asc' },             // LOCK then UNLOCK must stay in order
    });
    for (const cmd of pending) await this.send(cmd);
  }

  private async send(cmd: { id: string; deviceId: string; type: CommandType; createdAt: Date }) {
    this.publisher.devices.to(`device:${cmd.deviceId}`).emit('command', {
      commandId: cmd.id,                          // the idempotency key
      type: cmd.type,
      issuedAt: cmd.createdAt.toISOString(),
    });
    await this.prisma.deviceCommand.update({
      where: { id: cmd.id },
      data: { status: CommandStatus.SENT, sentAt: new Date() },
    });
  }

  /** Called when the device reports the result. Returns false for unknown ids. */
  async markAcked(deviceId: string, ack: { commandId: string; success: boolean; detail?: string }) {
    // deviceId in the WHERE clause: a device can only ack ITS OWN commands (IDOR, 24.8)
    const { count } = await this.prisma.deviceCommand.updateMany({
      where: {
        id: ack.commandId,
        deviceId,
        status: { in: [CommandStatus.PENDING, CommandStatus.SENT] },
      },
      data: {
        status: ack.success ? CommandStatus.ACKED : CommandStatus.FAILED,
        ackedAt: new Date(),
        detail: ack.detail,
      },
    });
    if (count === 0) return false;              // duplicate ack or not this device's command

    const cmd = await this.prisma.deviceCommand.findUniqueOrThrow({
      where: { id: ack.commandId },
      include: { device: { select: { groupId: true } } },
    });
    if (ack.success && (cmd.type === 'LOCK' || cmd.type === 'UNLOCK')) {
      await this.prisma.device.update({
        where: { id: deviceId },
        data: { isLocked: cmd.type === 'LOCK' },
      });
    }

    this.publisher.dashboard
      .to([`group:${cmd.device.groupId}`, `user:${cmd.createdById}`])   // union, no duplicates
      .emit('command:updated', { commandId: cmd.id, deviceId, status: cmd.status });
    return true;
  }
}
```

On the phone, the idempotency check is a small persisted set of handled command ids:

```dart
// In RealtimeController._handleCommand, before executing:
if (await handledCommands.contains(id)) {        // e.g. a small table in sqflite
  await socket.ackCommand(id, success: true);    // ack again: the first ack may have been lost
  return;
}
// ... execute, then:
await handledCommands.add(id);
```

> **Common mistake:** Marking a command as delivered when the server emits it. An emit only means "handed to Socket.IO". The socket may have died a millisecond earlier, and the event is gone. Only the receiver's acknowledgement (here, `command:ack`) proves delivery. Until then, the command stays retryable.

### Offline data from the phone

The phone has the reverse problem: points recorded in a tunnel or a basement. Keep them in a small local queue (for example SQLite with `sqflite`, or Hive), and when the connection returns, upload them in **one HTTP batch request** rather than replaying hundreds of socket events. REST suits bulk uploads: one request, one status code, easy retries. The `ON CONFLICT ... WHERE recordedAt <` upsert from section 25.14 then makes sure these old points never overwrite a newer last-known location.

> **Difference:** **Socket.IO vs FCM for reaching a device.** Socket.IO reaches an app that is **running and connected**, in milliseconds, in both directions. FCM (Firebase Cloud Messaging, Chapter 21) reaches a device whose app is **closed or asleep**, through Google's or Apple's always-on connection, usually within seconds but without guarantees, and only from server to device. NOX uses both: the socket for live commands, FCM as the wake-up call when the socket is down. BloodBridge uses FCM alone for urgent requests, because donors' apps are usually closed.

> **In one line:** Default emits are at-most-once; for messages that matter, store them first, deliver over the socket, retry on reconnect, wake offline devices with FCM, and de-duplicate by id on the receiver.

> **Looking ahead:** A growing group of tools, often called **sync engines** or **local-first** libraries, keep a copy of the data on the device and sync changes in the background. Examples include Yjs and Automerge, which use CRDTs (data types that merge edits from several devices without conflicts), and products such as ElectricSQL and Replicache that sync a database to the client. Expect more apps to use one of these instead of hand-written events, acks and outbox tables for features like shared documents and offline forms. Under the hood they still use WebSockets, ids, retries and de-duplication. What to learn now: the delivery guarantees in this section, because they are exactly the problems these tools solve, and you will need them to judge whether a tool fits your app.

## 25.16 Scaling across servers: the Redis adapter and sticky sessions

One Node process can hold many thousands of idle sockets, but sooner or later you run two or more instances: for more capacity, and so a deploy or a crash does not disconnect everyone. Real-time code then breaks in a way HTTP code does not.

```text
Two API instances, no adapter

           load balancer
           /           \
     API instance A    API instance B
     ┌────────────┐    ┌────────────┐
     │ device 7   │    │ admin Sara │  watching group:lahore
     │ (group:    │    │            │
     │  lahore)   │    │            │
     └────────────┘    └────────────┘

  Device 7 sends a location to A.
  A emits to room group:lahore ... but A's room is EMPTY:
  Sara's socket lives in B's memory. Sara sees nothing.
```

Rooms live in the memory of one process. An **adapter** is the Socket.IO component that decides how broadcasts reach sockets; the default in-memory adapter only knows local sockets. The **Redis adapter** publishes every broadcast to Redis pub/sub, and every instance delivers it to its own matching sockets. It also makes `fetchSockets()`, `socketsJoin()` and `disconnectSockets()` work across instances.

```text
With the Redis adapter

     API instance A ──publish──►  Redis  ──deliver──► API instance B
     io.to('group:lahore')       pub/sub              emits to Sara
       .emit('device:location')
```

> **Analogy:** Each server is a separate control room. Without an adapter, the Lahore control room shouting into its radio cannot reach a unit tuned in at the Karachi control room. The Redis adapter is the **telephone line between control rooms**: every announcement is phoned through, and each room repeats it on its own radio to whichever of its units are in that talk group.

### The Redis adapter in NestJS

You already run Redis for BullMQ and caching (sections 24.12 and 24.13).

```bash
npm install @socket.io/redis-adapter redis
```

```typescript
// src/realtime/redis-io.adapter.ts
import { INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';
import type { Server, ServerOptions } from 'socket.io';

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapterConstructor?: ReturnType<typeof createAdapter>;

  constructor(private readonly app: INestApplication) {
    super(app);
  }

  async connectToRedis(url: string): Promise<void> {
    const pubClient = createClient({ url });
    const subClient = pubClient.duplicate();    // pub/sub needs a dedicated connection
    pubClient.on('error', (e) => this.logger.error('redis pub', e));
    subClient.on('error', (e) => this.logger.error('redis sub', e));
    await Promise.all([pubClient.connect(), subClient.connect()]);
    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  // Called ONCE for the shared server: the one place for server-wide options
  createIOServer(port: number, options?: ServerOptions): Server {
    const config = this.app.get(ConfigService);
    const server: Server = super.createIOServer(port, {
      ...options,
      cors: {
        origin: config.getOrThrow<string>('CORS_ORIGINS').split(','),  // e.g. admin URL
        credentials: true,
      },
      transports: ['websocket', 'polling'],
      pingInterval: 25_000,
      pingTimeout: 20_000,
      maxHttpBufferSize: 64 * 1024,          // 64 KB per message instead of the 1 MB default
    });
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }
}
```

```typescript
// src/main.ts (the relevant lines)
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { RedisIoAdapter } from './realtime/redis-io.adapter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const ioAdapter = new RedisIoAdapter(app);
  await ioAdapter.connectToRedis(config.getOrThrow<string>('REDIS_URL'));
  app.useWebSocketAdapter(ioAdapter);          // before listen()

  app.enableShutdownHooks();                   // close sockets cleanly on SIGTERM (24.16)
  await app.listen(config.get<number>('PORT') ?? 3000, '0.0.0.0');
}
void bootstrap();
```

```ini
# .env
REDIS_URL=redis://localhost:6379
CORS_ORIGINS=http://localhost:3001,https://admin.nox.example.com
```

> **Tip:** Run two instances locally to prove it works: `PORT=3000 npm run start:dev` and `PORT=3002 npm run start:dev` in two terminals, connect a device client to 3000 and a dashboard client to 3002, and send a location. Then stop Redis and watch the cross-instance updates stop.

### Sticky sessions

Long polling sends many separate HTTP requests for one Socket.IO session. If the load balancer sends request 1 to instance A and request 2 to instance B, B has never heard of that session and answers `400 Session ID unknown`. With polling enabled, the load balancer must use **sticky sessions** (session affinity): all requests from one client go to the same instance.

There are two ways to meet the requirement:

1. **WebSocket only.** If every client uses `transports: ['websocket']`, each session is a single connection that cannot be split, so sticky sessions are not needed. NOX's Flutter and Next.js clients both do this.
2. **Sticky load balancing.** Keep polling as a fallback and configure affinity, by client IP (`ip_hash` in Nginx) or by a cookie set by the load balancer.

```nginx
# /etc/nginx/sites-available/nox-api (Chapter 35 covers Nginx and HTTPS fully)
upstream nox_api {
    ip_hash;                          # sticky: one client IP always reaches one instance
    server 10.0.0.11:3000;
    server 10.0.0.12:3000;
}

# Send "Connection: upgrade" only when the client asked for an upgrade
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

server {
    listen 443 ssl;
    server_name api.nox.example.com;
    # ssl_certificate ... (Certbot, Chapter 35)

    location /socket.io/ {
        proxy_pass http://nox_api;
        proxy_http_version 1.1;                    # WebSocket upgrades need HTTP/1.1
        proxy_set_header Upgrade $http_upgrade;    # pass the upgrade request through
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 75s;                    # longer than pingInterval (25 s)
    }

    location / {
        proxy_pass http://nox_api;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

> **Common mistake:** Putting Socket.IO behind Nginx without the `Upgrade` and `Connection` headers. Nginx then speaks plain HTTP/1.0 to the app, the WebSocket upgrade fails, and JavaScript clients silently fall back to long polling. Everything "works", but slowly, with many requests, and it breaks entirely with Flutter clients that only allow WebSocket. Check the DevTools Network tab: you should see one `101` WebSocket connection, not a stream of `polling` requests.

> **Difference:** **Redis adapter vs sticky sessions.** They solve different problems, and with polling enabled you need both. **Sticky sessions** make sure the several HTTP requests of **one** client's session reach the **same** server. The **Redis adapter** makes sure a broadcast on one server reaches **other** clients connected to **other** servers. WebSocket-only clients remove the need for stickiness, but never the need for an adapter.

### Emitting from processes that have no sockets

A BullMQ worker (section 24.12) or a cron process may need to push an event, for example "alert created". It has no Socket.IO server. The **Redis emitter** publishes in the same format the adapter understands, so the API instances deliver it.

```bash
npm install @socket.io/redis-emitter redis
```

```typescript
// src/worker/realtime-emitter.ts (inside a worker process)
import { Emitter } from '@socket.io/redis-emitter';
import { createClient } from 'redis';

const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();
export const emitter = new Emitter(redis);

// Anywhere in the worker:
emitter.of('/dashboard').to('group:lahore').emit('alert:created', {
  alertId: 'a_19', deviceId: 'd_7', kind: 'LOW_BATTERY', at: new Date().toISOString(),
});
```

> **Note:** Top-level `await` needs an ES module or an `async` function. In the CommonJS NestJS project, create the client inside a provider's `onModuleInit()` instead.

### Capacity and operations

| Concern | What to know |
|---|---|
| Memory | Each socket costs memory for buffers, rooms and `socket.data`; measure with a load test rather than guessing, and keep `socket.data` small |
| File descriptors | Each connection is an open file on Linux; raise the limit (`ulimit -n`, `LimitNOFILE=` in systemd, Chapter 3) well above the expected connection count |
| CPU | Node is single-threaded: JSON serialisation and fan-out to big rooms cost CPU; run one instance per core |
| Redis traffic | With the classic adapter, every broadcast reaches every instance; at very large scale, use the sharded adapter (`createShardedAdapter`, Redis 7+) so instances only receive channels they need |
| Idle timeouts | Load balancers close idle connections (often after 60 s); the 25 s heartbeat keeps them active, and proxy read timeouts must be longer than `pingInterval` |
| Deploys | Restarting an instance disconnects all its sockets at once; clients reconnect with jitter. Roll instances one at a time, and keep the snapshot-on-connect pattern so nothing is lost |
| Platforms | WebSocket servers need **long-running** processes: a VPS, Railway, Render, Fly.io, containers or Kubernetes. Serverless functions (for example Vercel functions) cannot hold a Socket.IO server |

> **Common mistake:** Deploying the whole stack to Vercel and adding Socket.IO to a Next.js API route. Serverless functions start per request and stop afterwards, so they cannot keep thousands of connections open. Host the Next.js dashboard on Vercel if you like, but run the NestJS API with its gateways on a long-running host (Chapter 35).

> **In one line:** Several instances need the Redis adapter so broadcasts reach every server, sticky sessions only if polling is allowed, a proxy that forwards WebSocket upgrades, and the Redis emitter for processes without sockets.

> **From the past:** In 2012 WhatsApp's engineering team wrote that a single one of its chat servers was holding more than 2 million open TCP connections at once. They reached it with Erlang on FreeBSD and by tuning both the operating system and the Erlang runtime, measuring after each change. The company was famous for serving a huge user base with a very small engineering team. The lesson for you: the number of connections one server can hold is set by memory, kernel limits and your code, not by a fixed rule. Measure your own servers under load, as section 25.19 suggests, before you buy more of them.

> **Looking ahead:** Several platforms now offer WebSocket hosting at the edge, close to users. Cloudflare Durable Objects, for example, can hold WebSocket connections and let them "hibernate" so that an idle connection costs almost nothing. Managed real-time services such as Ably and Pusher also keep growing. Expect more teams to hand connection handling to such a service and keep their own servers stateless. The core ideas will likely stay the same: rooms, fan-out between machines and a shared source of truth. What to learn now: how the Redis adapter and sticky sessions work, because they show you what any hosted service must do for you and what to ask before you choose one.

## 25.17 Socket.IO vs raw WebSocket vs SSE vs FCM

You now know four ways to get data to a client without it asking. They are not competitors so much as tools for different jobs.

| | Raw WebSocket | Socket.IO | Server-Sent Events (SSE) | FCM push |
|---|---|---|---|---|
| Direction | Both ways | Both ways | Server → client | Server → device |
| Built into browsers | Yes (`WebSocket`) | No, needs its client | Yes (`EventSource`) | No (service worker for web) |
| Works when app is closed | No | No | No | **Yes** |
| Reconnects by itself | No | Yes | Yes (`EventSource`) | Not applicable |
| Events, acks, rooms | Build them | Built in | Event names only | Topics only |
| Runs over | Upgraded HTTP/1.1 | WebSocket or polling | Ordinary HTTP (works with HTTP/2) | Google/Apple infrastructure |
| Typical latency | Milliseconds | Milliseconds | Milliseconds | Usually seconds; not guaranteed |
| Multi-server | Build pub/sub | Adapters | Build pub/sub | Google handles it |
| Best for | Simple streams, external APIs, non-JS servers | Interactive app features | Live feeds, progress, AI token streaming | Notifications, waking apps |

### SSE in NestJS

SSE is often the simplest correct answer when data flows only from the server, such as a Pillpoint stock feed for a pharmacy dashboard or streaming an AI response in ScamShield AI (Volume 2, Chapter 6).

```typescript
// src/stock/stock-stream.controller.ts
import { Controller, MessageEvent, Param, Sse } from '@nestjs/common';
import { Observable, Subject, filter, map } from 'rxjs';

interface StockChange { pharmacyId: string; medicineId: string; quantity: number }

// In a real app this Subject is fed by StockService (and by Redis across instances)
export const stockChanges$ = new Subject<StockChange>();

@Controller('pharmacies')
export class StockStreamController {
  @Sse(':pharmacyId/stock/stream')            // GET with Accept: text/event-stream
  stream(@Param('pharmacyId') pharmacyId: string): Observable<MessageEvent> {
    return stockChanges$.pipe(
      filter((c) => c.pharmacyId === pharmacyId),
      map((c) => ({ type: 'stock', data: c })), // each item becomes one SSE message
    );
  }
}
```

```typescript
// Browser
const source = new EventSource('/api/v1/pharmacies/p_12/stock/stream');
source.addEventListener('stock', (e) => console.log(JSON.parse(e.data)));
```

```text
What travels over the wire (plain text, one event per blank-line block):

event: stock
data: {"pharmacyId":"p_12","medicineId":"m_3","quantity":41}

```

> **Note:** `EventSource` cannot set an `Authorization` header either. For protected SSE streams, rely on a session cookie, or use `fetch()` with a streaming body reader (which can set headers), as Volume 2, Chapter 6 does for AI streaming.

### Choosing

- The data flows **only from server to client**, the app is open, and you want the simplest thing: **SSE**.
- The user must be told **even when the app is closed**: **FCM** (and APNs underneath on iOS).
- Two-way, interactive, many event types, rooms, acks, mobile and web clients: **Socket.IO**.
- You talk to a system that speaks plain WebSocket, or you need the smallest possible overhead and will build reconnects yourself: **raw WebSocket**.
- Updates every few minutes are fine: **polling**, honestly. It is the cheapest to build and operate.

> **Difference:** **SSE vs WebSocket.** SSE is one-way, text-only, ordinary HTTP, with automatic reconnection and resume (`Last-Event-ID`) built into the browser, and it passes through proxies and HTTP/2 without special configuration. WebSocket is two-way, supports binary, and needs an upgrade-aware proxy. If the client only listens, SSE is simpler; if the client also talks often, WebSocket wins.

> **Difference:** **push notification vs real-time message.** A push notification (FCM) is a short message delivered by the **operating system**, even to a closed app, often shown to the user, with no delivery-time guarantee and size limits (about 4 KB for FCM). A real-time message (Socket.IO) is delivered to **your running code**, instantly, with any size and any frequency, but only while connected. Notifications are for getting attention; sockets are for live interaction.

> **Real-world example:** BloodBridge's "urgent O-negative needed within 10 km" alert goes through **FCM**, because most donors' apps are closed. Once a donor opens the request and taps "I can donate", the hospital's dashboard, if open, gets "donor accepted" over **Socket.IO**, and the donor's screen updates live as the request status changes. Pillpoint's pharmacist dashboard uses **SSE** for stock changes because the browser only listens. ScamShield AI streams the explanation of a scam message with **SSE** from FastAPI.

> **In one line:** SSE for one-way live feeds, FCM for reaching closed apps, Socket.IO for interactive two-way features, raw WebSocket for simple or external protocols, and polling when nobody needs it to be instant.

> **Looking ahead:** **WebTransport** is a newer browser API that runs over HTTP/3 and QUIC. It offers several independent streams on one connection and can also send unreliable datagrams, which suit data like positions that are replaced by the next message anyway. Chrome and Firefox already support it, other browsers are still catching up, and Socket.IO has added experimental support for it as a transport. Expect WebTransport to take over some games, video and high-frequency tracking use cases first, while WebSocket and SSE stay the everyday choice for years. What to learn now: the trade-off between reliable, ordered delivery and fast, lossy delivery, because that is the main reason to choose WebTransport.

## 25.18 Security and rate limiting

Everything in Chapter 24 still applies; real-time adds a few new attack surfaces because connections are long-lived and each one can send unlimited messages.

| Risk | Defence |
|---|---|
| Eavesdropping, tampering | `wss://` only (TLS at the proxy or platform) |
| Anonymous connections | Connection middleware that verifies a token (25.7, 25.10) |
| Stale or revoked access | Disconnect on token expiry; `disconnectSockets()` on logout, password change or device revocation |
| Reading other people's data | Authorise every `join` and every event (rooms are not permissions) |
| Spoofed identity in payloads | Identity only from `socket.data`, never from the payload |
| Malformed or huge payloads | `WsValidationPipe`, `maxHttpBufferSize` (default 1 MB; NOX uses 64 KB) |
| Message floods | Per-socket rate limiting (below) |
| Connection floods | Limit connections per IP or per device; refuse duplicates |
| Cross-site WebSocket hijacking | Do not authenticate sockets with cookies alone; if you must, check `Origin` |
| Leaking internals | Map errors in the filter; never send stack traces or SQL errors to clients |

> **Warning:** CORS does **not** protect WebSocket connections. Browsers apply CORS to `fetch` and to Socket.IO's long-polling requests, but a WebSocket upgrade from any website is sent with the user's cookies and is not blocked by the browser. If a socket is authenticated only by a session cookie, a malicious page can open a socket as the logged-in user. This attack is called **cross-site WebSocket hijacking**. Token-based auth in the `auth` payload avoids it, because the other site does not have the token. If you use cookies, reject unexpected `Origin` headers in Engine.IO's `allowRequest` option.

```typescript
// Engine.IO allowRequest: runs for every HTTP request, including the WebSocket upgrade
const allowed = new Set(['https://admin.nox.example.com']);
const io = new Server(httpServer, {
  allowRequest: (req, callback) => {
    const origin = req.headers.origin;
    // Native apps (Flutter) send no Origin header; browsers always do
    callback(null, origin === undefined || allowed.has(origin));
  },
});
```

### Per-socket rate limiting

`@nestjs/throttler` (section 24.14) counts HTTP requests. A socket sends many events over one connection, so limit **events per socket**. A **token bucket** is the classic algorithm: each socket has a bucket of tokens that refills at a steady rate; each event costs one token; an empty bucket means "too fast".

```typescript
// src/realtime/ws-rate-limiter.ts
export class TokenBucket {
  private tokens: number;
  private last = Date.now();

  constructor(private readonly capacity: number, private readonly refillPerSecond: number) {
    this.tokens = capacity;                  // start full: allows a short burst
  }

  take(): boolean {
    const now = Date.now();
    const refill = ((now - this.last) / 1000) * this.refillPerSecond;
    this.tokens = Math.min(this.capacity, this.tokens + refill);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}
```

```typescript
// In DevicesGateway.handleConnection (and similarly for the dashboard)
const bucket = new TokenBucket(20, 2);        // burst of 20, then 2 events per second
let strikes = 0;

// socket.use: middleware for every INCOMING packet on this socket
client.use(([event], next) => {
  if (bucket.take()) return next();
  strikes += 1;
  if (strikes > 50) client.disconnect(true);   // persistent abuse: drop the connection
  next(new Error('RATE_LIMITED'));             // the event handler does not run
});

// A rejected packet raises 'error' on the server socket; log it, do not crash
client.on('error', (err) => this.logger.warn(`${client.data.deviceId}: ${err.message}`));
```

> **Tip:** Refuse duplicate connections for the same device. In `handleConnection`, before joining rooms, call `this.nsp.in('device:' + deviceId).disconnectSockets(true)` to close older sockets for that device. A buggy app that leaks sockets, or a stolen token used in parallel, then cannot multiply its connections.

> **Common mistake:** Logging every incoming event payload at `info` level. At 1,000 location updates per second, the logs become the most expensive part of the system, and they contain personal location data. Log connections, disconnect reasons, errors and rejected events; sample or aggregate the rest (counts per minute), and treat location data as personal data with a retention limit.

> **In one line:** Use TLS, token auth in the `auth` payload, authorisation on every join and event, small validated payloads, per-socket token buckets and connection limits, and remember that CORS does not protect WebSockets.

> **From the past:** Around 2013 the security researcher Christian Schneider described and named **cross-site WebSocket hijacking**, the attack in the warning earlier in this section. He showed that many apps authenticated their WebSocket only with the session cookie and never checked the `Origin` header. A page on another site could therefore open a socket as the logged-in user, read the private messages and send commands. Since then, the attack has appeared regularly in security audits and bug bounty reports. The lesson for you: the browser's same-origin rules that protect `fetch` do not cover WebSockets, so the server must check the token or the origin itself.

## 25.19 Debugging and testing real-time code

Real-time bugs are hard to reproduce because they depend on timing, network state and the order of events. Good tools make them visible.

### Seeing what is happening

```bash
# Server: Socket.IO and Engine.IO print detailed logs through the `debug` package
DEBUG=socket.io:* npm run start:dev          # connections, rooms, packets
DEBUG=engine,socket.io* npm run start:dev    # also transports, upgrades, heartbeats
```

```javascript
// Browser client: the same logs, enabled from the DevTools console, then reload
localStorage.debug = 'socket.io-client:*';
```

| Tool | What it shows |
|---|---|
| Browser DevTools, Network tab, filter **WS** | The `101` handshake and every frame (`42[...]` events, `2`/`3` pings and pongs) |
| `DEBUG=socket.io:*` | Server-side connections, namespace joins, packets, disconnect reasons |
| **Postman** (Socket.IO request type) | Connect with an `auth` payload, emit events, listen to events, without writing a client |
| **Socket.IO Admin UI** (`@socket.io/admin-ui`) | A web dashboard of live sockets, rooms, namespaces and events per instance |
| `socket.onAny()` / `socket.onAnyOutgoing()` | Log every event in a client during development |
| Flutter: `Logger.root` from `package:logging` | The `socket_io_client` package logs through `logging`; set the level to `FINE` to see packets |

```typescript
// Development only: the Admin UI (open https://admin.socket.io and enter your server URL)
import { instrument } from '@socket.io/admin-ui';
// In RedisIoAdapter.createIOServer, after creating `server`:
if (process.env.NODE_ENV !== 'production') {
  instrument(server, { auth: false, mode: 'development' });
}
```

> **Warning:** Never expose the Admin UI in production with `auth: false`. It can list every connection and disconnect any socket. If you use it in production, enable its basic authentication with a strong, bcrypt-hashed password and restrict its CORS origin.

### Common symptoms and causes

| Symptom | Likely cause |
|---|---|
| Client connects, then disconnects after ~45 s, again and again | A raw WebSocket client talking to a Socket.IO server (no pong replies), or a proxy dropping heartbeats |
| Endless `connect_error` with `xhr poll error` or `websocket error` | Wrong URL or port, server down, mixed content (`ws://` from an HTTPS page), or a client/server version mismatch |
| `400 Session ID unknown` | Several instances with polling and no sticky sessions |
| Only `polling` requests in DevTools, no `101` | The proxy does not forward `Upgrade`/`Connection` headers |
| Events received two or three times | Listeners registered more than once (socket created in `build()`, no `off()` in cleanup, `connect()` with autoconnect on) |
| Works on one server, broadcasts missing with two | No Redis adapter |
| Client never reconnects after being kicked | Server-side `disconnect()`: the client must call `connect()` |
| Gateway errors arrive as `Internal server error` | An `HttpException` thrown inside a gateway without a mapping filter |
| Connection works on emulator, not on a real phone | `localhost` points at the phone; use the LAN IP and listen on `0.0.0.0` |

### Unit testing a gateway

A gateway is a class; test its handlers by calling them directly with mocked services and a fake socket.

```typescript
// src/devices/devices.gateway.spec.ts
import { DevicesGateway } from './devices.gateway';
import type { DeviceSocket } from '../realtime/realtime.types.server';
import { LocationUpdateDto } from '../locations/dto/location-update.dto';

describe('DevicesGateway', () => {
  const locations = { ingest: jest.fn().mockResolvedValue(true) };
  const commands = { markAcked: jest.fn(), deliverPending: jest.fn() };
  const gateway = new DevicesGateway(
    {} as never,           // DeviceAuthService: not used by these handlers
    {} as never,           // RealtimePublisher
    {} as never,           // PresenceService
    locations as never,
    commands as never,
  );
  const client = { data: { deviceId: 'd1', groupId: 'g1' } } as unknown as DeviceSocket;

  it('stores locations under the authenticated device, not the payload', async () => {
    const dto = Object.assign(new LocationUpdateDto(), {
      lat: 31.52, lng: 74.35, recordedAt: new Date(),
      deviceId: 'someone-else',            // an attacker's extra field
    });
    await expect(gateway.onLocation(dto, client)).resolves.toEqual({ ok: true });
    expect(locations.ingest).toHaveBeenCalledWith('d1', 'g1', dto);
  });

  it('reports unknown command acks', async () => {
    commands.markAcked.mockResolvedValue(false);
    const res = await gateway.onCommandAck(
      { commandId: '00000000-0000-4000-8000-000000000000', success: true }, client,
    );
    expect(res).toEqual({ ok: false, error: 'UNKNOWN_COMMAND' });
  });
});
```

### End-to-end testing with a real client

The e2e test starts the real Nest app on a random port, against the test database from section 24.21, and connects with `socket.io-client`. It proves what unit tests cannot: middleware, validation, filters and acks working together.

```bash
npm install -D socket.io-client
```

```typescript
// test/devices.e2e-spec.ts
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'node:net';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module';
import { DeviceAuthService } from '../src/devices/device-auth.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('/devices namespace (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let baseUrl: string;
  let deviceId: string;
  const token = 'test-device-token-'.padEnd(64, 'x');
  const sockets: Socket[] = [];

  // Helper: connect and resolve on 'connect', reject on 'connect_error'
  const connect = (auth: object) =>
    new Promise<Socket>((resolve, reject) => {
      const s = io(`${baseUrl}/devices`, { transports: ['websocket'], auth, reconnection: false });
      sockets.push(s);
      s.once('connect', () => resolve(s));
      s.once('connect_error', reject);
    });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();   // default IoAdapter: no Redis needed in tests
    await app.listen(0);                        // 0 = any free port
    const { port } = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://localhost:${port}`;

    prisma = app.get(PrismaService);
    const group = await prisma.group.create({ data: { name: 'E2E group' } });
    const device = await prisma.device.create({
      data: { name: 'E2E phone', groupId: group.id, tokenHash: DeviceAuthService.hash(token) },
    });
    deviceId = device.id;
  });

  afterEach(() => sockets.splice(0).forEach((s) => s.close()));
  afterAll(async () => { await app.close(); });

  it('refuses a wrong token', async () => {
    await expect(connect({ token: 'wrong'.padEnd(64, 'y') })).rejects.toMatchObject({
      message: 'UNAUTHORIZED',
    });
  });

  it('acknowledges a location and stores it as the last known position', async () => {
    const socket = await connect({ token });
    const recordedAt = new Date().toISOString();
    const res = await socket.timeout(3000).emitWithAck('location:update', {
      lat: 31.5204, lng: 74.3587, recordedAt,
    });
    expect(res).toEqual({ ok: true });

    const last = await prisma.deviceLastLocation.findUnique({ where: { deviceId } });
    expect(last?.lat).toBeCloseTo(31.5204);
  });

  it('reports validation errors on the exception event', async () => {
    const socket = await connect({ token });
    const error = new Promise((resolve) => socket.once('exception', resolve));
    socket.emit('location:update', { lat: 999, lng: 74, recordedAt: 'yesterday' }, () => {});
    await expect(error).resolves.toMatchObject({
      event: 'location:update',
      error: { code: 'VALIDATION_FAILED' },
    });
  });
});
```

```bash
npm run test:e2e -- devices      # uses the test database (.env.test, section 24.21)
```

> **Tip:** Set `reconnection: false` in test clients. Otherwise a failing test leaves a client retrying in the background, and Jest reports "open handles" or hangs at the end. Close every socket in `afterEach` and the app in `afterAll`.

> **Tip:** For load testing, write a small script that opens a few thousand `socket.io-client` connections with fake device tokens and emits locations on a timer, or use a load-testing tool with Socket.IO support such as Artillery. Watch memory, CPU, event-loop delay and Redis traffic as the number grows. Measure before you tune.

> **In one line:** Debug with `DEBUG=socket.io:*`, the DevTools WS tab and Postman; unit-test gateway handlers as plain classes; e2e-test the real app on port 0 with `socket.io-client` and `reconnection: false`.

## 25.20 Putting it all together: a remote lock, end to end

Follow one action through the whole system: an admin in Lahore locks a lost phone. Every section of this chapter appears along the way.

The admin's browser is connected to API instance A and the phone to instance B, so the Redis adapter carries events between them.

```text
Remote LOCK of device 7, step by step

 1. Admin clicks "Lock" in the Next.js panel
      POST /api/v1/devices/7/commands { type: "LOCK" }
      (JWT guard, roles guard, throttler, ValidationPipe: Chapter 24)
                         │
 2. CommandsService.create (instance A)
      INSERT DeviceCommand (PENDING, expires in 10 min)
      fetchSockets('device:7') → found on instance B (Redis adapter)
                         │
 3. emit 'command' to room device:7  ──► Redis pub/sub ──► instance B
      status = SENT                                          │
                                                             ▼
 4. Phone receives { commandId, type: LOCK }
      already handled this commandId? no → lock the screen
      store commandId, emit 'command:ack' { success: true }
                         │
 5. DevicesGateway.onCommandAck (instance B)
      WsValidationPipe, rate limiter
      UPDATE ... WHERE id AND deviceId AND status IN (PENDING, SENT)
      device.isLocked = true
                         │
 6. emit 'command:updated' to group:<g> and user:<admin>
      ──► Redis ──► instance A ──► admin's socket
                         │
 7. Admin panel shows "Locked ✓" (within about a second)

 If the phone was offline at step 2:
   FCM data message wakes the app → it connects →
   handleConnection → deliverPending(7) → continue at step 4.
 If it never connects within 10 minutes: a job marks it EXPIRED,
   and the admin sees "Not delivered".
```

### The REST entry point

```typescript
// src/commands/commands.controller.ts
import { Body, Controller, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsEnum } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';  // 24.7
import { Roles } from '../common/decorators/roles.decorator';               // 24.7
import type { AuthUser } from '../auth/auth.types';
import { CommandType } from '../generated/prisma/client';
import { CommandsService } from './commands.service';

class CreateCommandDto {
  @IsEnum(CommandType) type!: CommandType;
}

@Controller('devices/:deviceId/commands')
export class CommandsController {
  constructor(private readonly commands: CommandsService) {}

  @Post()
  @Roles('ADMIN')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })     // 10 commands a minute per admin
  create(
    @Param('deviceId', ParseUUIDPipe) deviceId: string,
    @Body() dto: CreateCommandDto,
    @CurrentUser() user: AuthUser,
  ) {
    // A real version also checks the admin may manage this device's group (24.8)
    return this.commands.create(deviceId, dto.type, user.id);
  }
}
```

The response returns at step 2 with the command in state `PENDING` or `SENT`. The Next.js panel shows "Sending…" and then updates from the `command:updated` event. The HTTP request never waits for the phone, so a slow phone cannot tie up an API request.

### Running the whole stack locally

```yaml
# docker-compose.yml (the services this chapter needs; Chapter 33 explains Compose)
services:
  postgres:
    image: postgres:17
    environment:
      POSTGRES_USER: nox
      POSTGRES_PASSWORD: nox
      POSTGRES_DB: nox
    ports: ["5432:5432"]
  redis:
    image: redis:7
    ports: ["6379:6379"]
```

```bash
docker compose up -d                       # PostgreSQL and Redis
npx prisma migrate dev                     # tables from section 25.10
PORT=3000 npm run start:dev                # instance A (terminal 1)
PORT=3002 npm run start:dev                # instance B (terminal 2)
npm run dev                                # Next.js admin panel (in its own project)
flutter run                                # NOX agent app, pointing at http://<LAN-IP>:3002
npm run test && npm run test:e2e           # unit and e2e tests
```

### A production checklist for real-time features

| Area | Check |
|---|---|
| Transport | `wss://` only; proxy forwards `Upgrade`; proxy timeouts above `pingInterval` |
| Auth | Token in `auth` payload; `auth` as a function for fresh tokens; expiry and revocation disconnect sockets |
| Authorisation | Every `join` and every event checked; identity only from `socket.data` |
| Validation | DTOs with `WsValidationPipe`; `maxHttpBufferSize` set; errors mapped by a filter |
| Abuse | Per-socket token bucket; duplicate connections closed; connection limits |
| Contract | Shared event types; additive changes only; app version known to the server |
| State | Snapshot on (re)connect, then events; out-of-order updates ignored by timestamp |
| Delivery | Important messages stored first, acked, retried on reconnect, de-duplicated by id; FCM fallback |
| Scale | Redis adapter; sticky sessions or WebSocket-only; emitter for workers; long-running host |
| Operations | Disconnect reasons logged; connection count and event rates as metrics; graceful shutdown |
| Tests | Unit tests for handlers; e2e tests for auth, validation and acks |

> **Real-world example:** This exact flow is how NOX handles a lost phone. In practice, a large share of locks arrive through the FCM wake-up path rather than a live socket, because phones sit in pockets with the app asleep. Without the outbox table and `deliverPending`, those locks would have been silently lost while the admin panel showed "sent".

> **In one line:** Use REST for the command, the database as the source of truth, Socket.IO as the fast path, FCM as the wake-up, acks for proof, and Redis to join it all up across servers.

## Socket.IO cheat sheet

| Goal | Code |
|---|---|
| Create a server on an HTTP server | `new Server(httpServer, { cors: { origin: [...] } })` |
| Connect a client to a namespace | `io('https://api.example.com/devices', { transports: ['websocket'], auth })` |
| Fresh token on every reconnect | `auth: async (cb) => cb({ token: await getToken() })` / Dart `setAuthFn` |
| Authenticate connections | `nsp.use((socket, next) => ...)`, read `socket.handshake.auth` |
| Store per-connection data | `socket.data.userId = ...` |
| Send to this socket | `socket.emit('event', data)` |
| Send to a room | `io.to('room').emit(...)` |
| Send to a room except the sender | `socket.to('room').emit(...)` |
| Send to everyone except the sender | `socket.broadcast.emit(...)` |
| Drop if the client is not ready | `io.to('room').volatile.emit(...)` |
| Request with a reply | `await socket.timeout(5000).emitWithAck('event', data)` |
| Join / leave a room (server only) | `socket.join('room')` / `socket.leave('room')` |
| Sockets in a room (all servers) | `await io.in('room').fetchSockets()` |
| Kick everyone in a room | `io.in('room').disconnectSockets(true)` |
| Per-packet middleware | `socket.use(([event, ...args], next) => ...)` |
| NestJS gateway | `@WebSocketGateway({ namespace })`, `@SubscribeMessage('event')` |
| NestJS socket and payload | `@ConnectedSocket() client`, `@MessageBody() dto` |
| NestJS errors | `throw new WsException({ code })`, client listens to `exception` |
| Multi-server | `server.adapter(createAdapter(pub, sub))` in a custom `IoAdapter` |
| Emit from a worker | `new Emitter(redis).of('/nsp').to('room').emit(...)` |
| Debug logs | `DEBUG=socket.io:* npm run start:dev` |

## Chapter summary

- HTTP is request-response and cannot push. Short polling wastes requests, long polling holds requests open, **SSE** streams one way over HTTP, and **WebSocket** upgrades an HTTP connection into a two-way message channel (RFC 6455).
- The WebSocket handshake is an HTTP `GET` with `Upgrade: websocket` answered by `101 Switching Protocols`. Data then travels in small **frames** (text, binary, close, ping, pong); client frames are masked. Use `wss://` in production.
- **Socket.IO** sits on **Engine.IO**, which keeps one logical connection alive over WebSocket or long polling, with heartbeats (`pingInterval`, `pingTimeout`). Socket.IO adds named events, acknowledgements, rooms, namespaces, middleware, reconnection and adapters. It needs a Socket.IO client on the other side.
- `emit` is fire-and-forget. **Acknowledgements** (`emitWithAck` with `timeout`) give request-reply; always reply, even on errors.
- **Rooms** are server-managed groups inside a namespace; **namespaces** are client-chosen channels with their own handlers and middleware. Send to rooms such as `user:<id>` and `device:<id>`, never to stored socket ids.
- Authenticate sockets in **middleware** with a token in the `auth` payload, use an `auth` **function** so reconnects get a fresh token, disconnect when tokens expire or are revoked, and authorise every join and event.
- NestJS **gateways** are providers with `@SubscribeMessage` handlers. Register connection middleware in `afterInit`, throw `WsException` (or map errors in a filter), use `WsValidationPipe`, and push from other code through a publisher.
- Treat events as an API: `entity:action` names, small timestamped object payloads, shared TypeScript types, additive changes only.
- In **Flutter**, create one `socket_io_client` socket in a service with `setTransports(['websocket'])`, `setAuthFn`, reconnection and streams, and `dispose()` it. In **React**, share one socket, subscribe in `useEffect` with matching `off()` calls, and resubscribe on every `connect`.
- **Presence** = "any socket in this entity's room", checked after a grace period, backed by `lastSeenAt` and a sweeper.
- **NOX tracking**: throttle on the phone and the server, upsert one last-location row only when newer, batch history, fan out with volatile emits to watching rooms.
- Default delivery is **at most once**. For important messages, store first, deliver over the socket, retry on reconnect, de-duplicate by id, and wake offline devices with **FCM**. Connection state recovery helps only with short drops.
- With several servers, use the **Redis adapter**, sticky sessions if polling is allowed, a proxy that forwards upgrades, the **Redis emitter** for workers, and a long-running host (not serverless).
- Choose **SSE** for one-way feeds, **FCM** for closed apps, **Socket.IO** for interactive features, **raw WebSocket** for simple or external protocols.
- Secure sockets with TLS, token auth, authorisation, validation, size limits and per-socket rate limiting; CORS does not protect WebSockets.
- Debug with `DEBUG=socket.io:*`, DevTools and Postman; test gateway handlers as classes and the whole app with `socket.io-client`.

## Key terms

| Term | Simple meaning |
|---|---|
| Real-time | The server sends new data to clients as soon as it changes, without being asked |
| Short polling | Asking the server again and again on a timer |
| Long polling | A request the server holds open until it has news |
| Server-Sent Events (SSE) | A one-way stream of text events from server to browser over HTTP |
| WebSocket | A protocol that upgrades HTTP into a long-lived, two-way message channel |
| Upgrade handshake | The HTTP request and `101` response that switch a connection to WebSocket |
| Frame | One unit of WebSocket data: a small header plus payload |
| Opcode | The frame type: text, binary, close, ping, pong |
| Masking | XORing client frames with a random key, to protect old proxies |
| Heartbeat (ping/pong) | Regular small messages that prove a connection is still alive |
| Socket.IO | A library that adds events, acks, rooms and reconnection on top of Engine.IO |
| Engine.IO | The layer under Socket.IO that manages transports, upgrades and heartbeats |
| Transport | How bytes are carried: WebSocket, HTTP long polling or WebTransport |
| Event | A named message with arguments, sent with `emit` and received with `on` |
| Acknowledgement (ack) | A reply tied to one specific emit |
| Broadcast | Sending one event to many sockets |
| Room | A server-managed group of sockets inside a namespace |
| Namespace | A separate channel on one connection, chosen by the client, with its own handlers |
| Socket middleware | A function that runs before a connection (or packet) is accepted |
| `socket.data` | Your own per-connection information, visible across servers |
| Gateway | A NestJS class that handles socket events, like a controller for HTTP |
| `WsException` | The NestJS exception type for WebSocket errors |
| Presence | Knowing which users or devices are connected right now |
| Grace period | A short wait before declaring something offline, to ignore network flaps |
| Volatile emit | An emit that is dropped if the client cannot receive it right now |
| At-most-once / at-least-once | Never duplicated but may be lost / never lost but may be duplicated |
| Idempotency key | A unique id that lets the receiver ignore duplicates |
| Outbox pattern | Storing a message in the database first, then delivering and confirming it |
| Connection state recovery | Socket.IO restoring a briefly dropped session, its rooms and missed packets |
| Adapter | The Socket.IO component that routes broadcasts; the Redis adapter spans servers |
| Sticky sessions | A load balancer sending all of one client's requests to the same server |
| Redis emitter | A library that sends Socket.IO events from processes without a server |
| FCM | Firebase Cloud Messaging: push messages to devices, even when the app is closed |
| Token bucket | A rate-limiting algorithm: tokens refill steadily, each action spends one |
| Cross-site WebSocket hijacking | A malicious site opening a socket with the victim's cookies |

## Exercises

1. Run the raw `ws` server from section 25.2, connect from the browser console, and find the `101` handshake and the frames in DevTools. Stop the server and record which close code the browser reports.
2. Compute `Sec-WebSocket-Accept` for the key `x3JJHMbDL1EzLkh9GBhXDw==` with Node's `crypto` module, and explain in two sentences why this value is not a security feature.
3. Build the plain Socket.IO chat from section 25.4. Add a `chat:typing` event that is sent with `socket.broadcast.volatile.emit`, and explain why volatile is right for it.
4. Add an acknowledgement to `chat:send` that returns the stored message id. Use `emitWithAck` with a 3-second timeout on the client, and make the server deliberately not reply once to see the timeout error.
5. Add rooms to the chat: a `room:join` event that only allows rooms from a fixed list, and messages that go only to the sender's room. Prove with three clients that other rooms do not receive them.
6. Write Socket.IO middleware that verifies a JWT from `socket.handshake.auth.token`. Show the client receiving `connect_error` with `UNAUTHORIZED`, then make it refresh the token through an `auth` function and connect successfully.
7. Convert your chat into a NestJS gateway with a namespace, a DTO validated by `WsValidationPipe`, and the `WsExceptionsFilter`. Send an invalid payload and show the `exception` event on the client.
8. Write a Flutter screen that connects with `socket_io_client`, shows a green or grey icon from the `connected` stream, and sends a message with `emitWithAckAsync`. Turn the laptop's Wi-Fi off and on and watch it reconnect.
9. Write a `useChatRoom(roomId)` React hook that subscribes on every `connect`, removes exactly its own listeners in the cleanup, and survives React Strict Mode without duplicate messages.
10. Implement presence for the chat: an `online` list per room that handles two tabs for the same user and a 10-second grace period.
11. Implement the `DeviceLastLocation` upsert from section 25.14 and write a test that sends a point from 10:05 and then one from 10:00, and asserts that the stored location is still 10:05.
12. Run two NestJS instances on ports 3000 and 3002 with the Redis adapter, connect one client to each, and show a broadcast from one reaching the other. Then remove the adapter and show it failing.
13. Add a per-socket token bucket (burst 10, 1 event per second) to a gateway and write an e2e test that sends 30 events quickly and checks that later ones are not acknowledged.
14. Design and implement the full remote-lock flow of section 25.20 for a simplified app: a REST endpoint that stores a command, delivery over a socket, an ack that updates the status, delivery of pending commands on reconnect, and de-duplication by command id on the client.

## Interview questions

> **Interview:** What is the difference between WebSocket and Socket.IO?

WebSocket is a standard protocol (RFC 6455), built into browsers, that upgrades an HTTP connection into a persistent, full-duplex channel for text or binary messages. It provides nothing above that: no reconnection, no named events, no acknowledgements, no rooms, no fallback and no multi-server support. Socket.IO is a library and protocol on top of Engine.IO, which uses WebSocket as one transport and HTTP long polling as a fallback. Socket.IO adds named events, acknowledgements, rooms, namespaces, middleware, heartbeats, automatic reconnection with back-off, connection state recovery and adapters such as Redis for scaling. The trade-off is a few bytes of overhead and the need for a Socket.IO client on both ends; a plain WebSocket client cannot talk to a Socket.IO server.

> **Interview:** Walk me through the WebSocket handshake.

The client sends an HTTP/1.1 `GET` with `Upgrade: websocket`, `Connection: Upgrade`, `Sec-WebSocket-Version: 13`, a random Base64 `Sec-WebSocket-Key` and usually an `Origin`. If the server accepts, it replies `101 Switching Protocols` with `Sec-WebSocket-Accept`, which is the Base64 SHA-1 of the key concatenated with a fixed GUID from the RFC. That proves the server understood the WebSocket request, but it is not authentication. From then on the TCP connection carries WebSocket frames in both directions; client frames are masked, and either side can send ping, pong and close control frames. In production this all runs over TLS as `wss://`, and the proxy must forward the `Upgrade` and `Connection` headers.

> **Interview:** How do you authenticate Socket.IO connections, and what happens when the token expires?

I send the access token in the client's `auth` payload rather than the query string, and verify it in namespace middleware with `io.use` (in NestJS, registered in the gateway's `afterInit`). On success I store the user or device id in `socket.data`; on failure I call `next(new Error('UNAUTHORIZED'))`, which the client receives as `connect_error`. Because sockets outlive short access tokens, I make `auth` a function so every reconnect fetches a fresh token, I disconnect sockets when their token expires (with an event telling the client to refresh and reconnect), and I call `disconnectSockets()` on the user's room when access is revoked. Authentication is only half of it: every room join and every event is also authorised, and identity is never taken from payloads.

> **Interview:** What is the difference between rooms and namespaces?

A namespace is chosen by the client in the connection URL, for example `/devices` or `/dashboard`. Each namespace has its own event handlers, middleware and rooms, and several namespaces share one underlying connection. It is used to separate kinds of clients or permission levels. A room is a group of sockets inside a namespace that only the server manages, with `socket.join` and `socket.leave`. Rooms are cheap and dynamic, one per user, device, group or conversation, and are the main way to target broadcasts. Rooms are not a security mechanism, so the server must check permission before joining a socket to one.

> **Interview:** How would you scale a Socket.IO application across several servers?

The main problem is that rooms and sockets live in one process's memory, so a broadcast on server A misses clients on server B. I install the Redis adapter, which publishes broadcasts and room operations through Redis pub/sub so every instance delivers to its local sockets, and which also makes `fetchSockets` and `disconnectSockets` work cluster-wide. If long polling is enabled, the load balancer needs sticky sessions, because one session's polling requests must hit the same instance; using WebSocket-only clients removes that requirement. The proxy must forward upgrade headers and have timeouts longer than the heartbeat interval. Background workers emit through the Redis emitter, the servers must be long-running processes rather than serverless functions, and any in-memory state such as presence timers or throttles needs to tolerate clients moving between instances.

> **Interview:** What delivery guarantees does Socket.IO give, and how do you make a command reliable?

By default Socket.IO is at-most-once: an emit to a socket that has just disconnected is lost, and a reconnecting client is a new socket. Client-side buffering, the `retries` option and connection state recovery help with short interruptions but are not durable. For a command such as a remote lock, I store it in the database first with a status, emit it over the socket as a fast path, and only mark it delivered when the device sends an acknowledgement. Pending commands are re-sent when the device reconnects, and an FCM data message wakes the app if it is offline. The command id is an idempotency key: the device ignores ids it has already executed and simply acks again. That gives at-least-once delivery with exactly-once effect.

> **Interview:** When would you choose SSE or FCM instead of WebSockets?

SSE is the better choice when data flows only from server to client while the page is open, such as live feeds, progress updates or streaming AI responses. It uses ordinary HTTP, works through proxies and HTTP/2, and the browser's `EventSource` reconnects automatically. FCM is the choice when the user must be reached while the app is closed or in the background, because the operating system holds that connection; it is not instant or guaranteed, and payloads are small. WebSockets or Socket.IO are for interactive two-way features while the app is open. Many real systems combine them, for example FCM to wake a device and Socket.IO once it is connected.

> **Interview:** How do you build reliable online/offline presence?

I track presence by connections, not by users, because one user or device can have several sockets. Each socket joins an entity room such as `device:<id>`, and the entity is online when that room is non-empty, which the Redis adapter lets me check across servers with `fetchSockets`. On disconnect, I wait a grace period of 10 to 30 seconds before announcing offline, so mobile network flaps do not cause flicker. Because a crashed server never runs its disconnect handlers, I also store `lastSeenAt`, updated on connect and on heartbeats, and run a single scheduled job that marks stale entities offline. The UI often shows "last seen" as well, which is more honest than a binary dot.

> **Interview:** What are the main security risks of WebSocket endpoints?

Unauthenticated connections, tokens leaking through query strings in logs, and long-lived sockets outliving expired or revoked credentials. Then authorisation: joining rooms on request without checks, or trusting ids in payloads, which leads to IDOR-style data leaks and spoofing. Resource abuse matters too: large payloads (limited with `maxHttpBufferSize`), message floods (per-socket rate limiting with something like a token bucket) and connection floods (limits per IP or device). Browsers do not apply CORS to WebSocket upgrades, so cookie-only authentication is open to cross-site WebSocket hijacking unless the `Origin` is checked. Finally, transport security with `wss://`, mapped errors that leak nothing internal, and logging that does not store sensitive payloads such as locations indefinitely.

> **Interview:** In NestJS, why does a `BadRequestException` thrown in a gateway reach the client as "Internal server error", and how do you fix it?

Gateways use a WebSocket exception filter, `BaseWsExceptionFilter`, which only understands `WsException`. Any other exception, including HTTP exceptions from a shared service or the default `ValidationPipe`, is treated as unknown, logged, and sent to the client on the `exception` event as a generic "Internal server error". The fix is to throw `WsException` in gateway code, to give `ValidationPipe` an `exceptionFactory` that returns a `WsException`, and to register a custom filter that maps `HttpException` subclasses to clean error codes. For expected business errors, I prefer returning `{ ok: false, error }` in the acknowledgement, so the client gets a typed answer through the same promise it is awaiting.
