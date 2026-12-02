# Chapter 2: How the Internet and the Web Work

Almost everything you build talks over a network. A Flutter app calls a NestJS API. The API talks to PostgreSQL. A Next.js site is downloaded by a browser from a server in another country. Socket.IO pushes live updates to thousands of phones. When any of these connections fails, the error messages, such as `ECONNREFUSED`, `CORS policy`, `502 Bad Gateway` or `ERR_CERT_AUTHORITY_INVALID`, make sense only if you understand what travels between the two computers and how.

This chapter follows a piece of data from the moment it leaves your app until it reaches the server and comes back. By the end you will be able to explain exactly what happens when someone types a web address and presses Enter, which is one of the most common interview questions in the industry.

**What you will learn in this chapter**

- The difference between the internet and the web
- How data travels in packets, and what routers, IP addresses and ports do
- The difference between TCP and UDP
- How DNS turns a name like `google.com` into an address
- Every part of a URL
- HTTP in depth: methods, status codes, headers and bodies
- How HTTPS keeps data private
- JSON and the other formats APIs use
- What an API is and how REST APIs are designed
- Cookies, sessions and tokens
- CORS, and why your browser blocks some requests
- Polling, WebSockets and other ways to get live data
- Caching and CDNs
- How to debug network problems from the terminal and the browser

> **Analogy:** In this chapter, the network is a **postal system**. An IP address is the address of a building. A port is the flat number inside the building. A packet is an envelope. A router is a sorting office that reads the address and passes the envelope closer to its destination. DNS is the phone book that turns a name into an address.

## 2.1 The internet and the web are not the same thing

People use the two words as if they meant the same thing. They do not.

> **Difference:** **internet vs web.** The **internet** is the global network of connected computers and the rules (protocols) that move data between them. It is the roads. The **World Wide Web** is one service that runs *on* the internet: pages and resources linked together and fetched with HTTP. It is one kind of traffic on those roads. Email, WhatsApp calls, online games, SSH and database connections also use the internet without being "the web".

> **The problem it solved:** In the 1960s, computers in different universities could not share data; each was an island. The United States Department of Defense funded **ARPANET**, which sent its first message between two universities on 29 October 1969. Many separate networks then grew up, each with its own rules, so they could not talk to each other. **Vint Cerf** and **Bob Kahn** designed **TCP/IP**, a common language that any network could use. On 1 January 1983 ARPANET switched to TCP/IP; this date is often called the birth of the internet. In 1989, at the CERN laboratory in Switzerland, **Tim Berners-Lee** proposed a way to link documents across the internet so scientists could share research. By 1991 he had built the first web browser, the first web server, HTML, URLs and HTTP: the **World Wide Web**.

> **In one line:** The internet is the network; the web is the pages and APIs we reach through it using HTTP.

## 2.2 How data travels: packets and routers

### Packet switching

When you send a 5 MB photo, it does not travel as one big piece. It is cut into thousands of small pieces called **packets**, usually around 1,500 bytes each. Every packet carries a small label (the **header**) with the sender's address, the receiver's address and its position in the sequence. Packets travel independently, can take different routes, and are put back together in the right order at the other end.

> **The problem it solved:** Telephone networks used **circuit switching**: when you made a call, one continuous line was reserved between you and the other person for the whole call, even during silence. This wasted capacity, and if one link was cut, the call dropped. In the early 1960s **Paul Baran** and **Donald Davies** independently proposed **packet switching**: cut data into small blocks and let each block find its own way. Lines are shared by everyone, nothing is reserved, and if one route breaks, packets simply go around it. This is why the internet keeps working even when cables are damaged.

> **Analogy:** Sending a book by post. Circuit switching is hiring a private truck that drives your book from door to door and waits. Packet switching is tearing the book into numbered pages, posting each page in its own envelope, and letting the post office route each one however it likes. The receiver sorts the pages by number and rebuilds the book.

### The devices on the path

| Device | What it does | Analogy |
|---|---|---|
| **Network card (NIC)** / Wi-Fi chip | Turns data into electrical, light or radio signals | The postbox at your door |
| **Switch** | Connects devices inside one local network and delivers each packet to the right device | The building's internal mail room |
| **Router** | Connects different networks and chooses where to send each packet next | A regional sorting office |
| **Modem** / ONT | Converts signals between your home network and your ISP's line (DSL, cable, fibre) | The road from your street to the highway |
| **ISP** (Internet Service Provider) | The company that connects you to the rest of the internet, such as PTCL, Nayatel, Jazz or Zong | The national postal service |

Your home "router" box usually combines a router, a switch, a Wi-Fi access point and sometimes a modem in one device.

> **Difference:** **LAN vs WAN.** A **LAN** (local area network) is a small network in one place: your home Wi-Fi or an office. A **WAN** (wide area network) connects places far apart. The internet is the largest WAN of all, a network of networks.

### Following the route

```bash
ping google.com           # is the host reachable, and how long does a round trip take?
traceroute google.com     # every router a packet passes on the way (sudo apt install traceroute)
mtr google.com            # ping + traceroute live (sudo apt install mtr)
```

`ping` reports the **latency** (delay) in milliseconds. Remember from Chapter 1: a calculation takes nanoseconds, a trip across the world takes about 150 milliseconds, which is millions of times longer.

> **Difference:** **latency vs bandwidth.** **Latency** is how long one packet takes to arrive (the length of the road). **Bandwidth** is how much data can travel per second (the number of lanes). A satellite link can have high bandwidth but terrible latency. For chat messages and API calls, latency matters most; for downloading a movie, bandwidth matters most.

> **From the past:** On 24 February 2008 the Pakistani government ordered internet providers to block YouTube inside the country. **Pakistan Telecom** did this by announcing a route for YouTube's addresses so that local traffic would go nowhere. That announcement leaked to its upstream provider, which passed it on to the rest of the world. Routers everywhere trust these announcements through a protocol called **BGP**, and because the fake route was more specific than YouTube's own, much of the world's YouTube traffic was sent to Pakistan for about two hours. The lesson for you: the routers between you and your server work largely on trust, so one wrong message far away can make your site disappear for users who did nothing wrong.

## 2.3 IP addresses: where a computer lives

Every device on a network needs an address so packets can find it. This is its **IP address** (Internet Protocol address).

### IPv4

An **IPv4** address is 32 bits, written as four numbers from 0 to 255 separated by dots: `142.250.181.46`. Each number is one byte (Chapter 1). 32 bits give about **4.3 billion** possible addresses.

### IPv6

> **The problem it solved:** 4.3 billion addresses seemed endless in 1981. But then every person got a laptop, a phone, a smart TV and a smart watch. In February 2011 the global pool of unassigned IPv4 addresses officially ran out. **IPv6** uses 128 bits, enough for about 3.4 × 10³⁸ addresses, more than enough to give an address to every grain of sand on Earth many times over. It is written in hex: `2a00:1450:4018:80a::200e`.

Both versions are used today, side by side.

> **Looking ahead:** Google's public statistics show the share of its users reaching it over IPv6 rising slowly but steadily for more than a decade, and mobile networks are often ahead of home broadband. Cloud providers have started charging for public IPv4 addresses, with AWS doing so since 2024, which pushes companies to use fewer of them. Expect IPv6 to become the normal way phones and servers connect, with IPv4 kept alive behind translation layers for a long time. What to learn now: be able to read an IPv6 address, make sure your servers listen on IPv6 as well as IPv4, and add AAAA records for your domains.

### Public and private addresses

Your home has only **one public IP address**, given by your ISP. Your phone, laptop and TV each get a **private address** that only works inside your home, usually starting with `192.168.`, `10.` or `172.16.`–`172.31.`. Your router uses **NAT** (Network Address Translation) to share the single public address between all of them, rewriting each packet as it goes in or out.

> **Analogy:** The public IP is the address of an office building. Private IPs are the extension numbers inside. People outside call the building's main number; the receptionist (NAT) connects them to the right extension.

```bash
ip addr                   # your private addresses (look for 'inet 192.168...')
hostname -I               # a shorter version
curl ifconfig.me          # your public address, as the internet sees you
```

### Special addresses every developer uses

| Address | Meaning |
|---|---|
| `127.0.0.1` / `localhost` / `::1` | **This computer itself.** Traffic never leaves the machine. |
| `0.0.0.0` (when a server listens on it) | "Accept connections on **every** network interface of this machine" |
| `192.168.x.x`, `10.x.x.x` | Private addresses inside a local network |
| `10.0.2.2` | Inside the **Android emulator**, this means "the computer running the emulator" |

> **Difference:** **`127.0.0.1` vs `0.0.0.0`.** A server listening on `127.0.0.1` accepts connections only from the same computer. A server listening on `0.0.0.0` accepts connections from other devices too, such as your phone on the same Wi-Fi. NestJS's `app.listen(3000)` listens on all interfaces by default, but FastAPI's `uvicorn main:app` listens only on `127.0.0.1` unless you add `--host 0.0.0.0`.

> **Common mistake:** Your Flutter app on a real phone calls `http://localhost:3000` and gets "Connection refused". On the phone, `localhost` means *the phone itself*, not your laptop. Use your laptop's private IP instead (for example `http://192.168.1.5:3000`, found with `hostname -I`), make sure the server listens on `0.0.0.0`, and connect both devices to the same Wi-Fi. In the Android emulator, use `http://10.0.2.2:3000`. In the iOS simulator, `localhost` does work because the simulator shares the Mac's network.

## 2.4 Ports: which program gets the packet

An IP address finds the **computer**. But one computer runs many programs that use the network at the same time: a web server, PostgreSQL, SSH, a Next.js dev server. A **port** number (0 to 65,535) says which program a packet is for.

> **Analogy:** The IP address is the building; the port is the flat number. A letter addressed to "Building 142.250.181.46, Flat 443" goes to the web server living in flat 443.

A full network address is therefore **IP + port**, written `192.168.1.5:3000`. A program that waits for connections on a port is said to be **listening** on it.

### Ports you will meet constantly

| Port | Used by |
|---|---|
| 22 | SSH (remote terminal login) |
| 80 | HTTP |
| 443 | HTTPS |
| 3000 | Common default for Node.js, NestJS and Next.js dev servers |
| 5173 | Vite dev server |
| 8000 | Common default for FastAPI / uvicorn and Django |
| 8080 | A common alternative HTTP port |
| 5432 | PostgreSQL |
| 3306 | MySQL |
| 27017 | MongoDB |
| 6379 | Redis |

Ports below 1024 are **privileged** on Linux: a normal user cannot listen on them. This is one reason production apps run on a port like 3000 behind a web server such as Nginx (or a platform like Vercel or Railway) that listens on 80 and 443.

```bash
ss -tulpn                 # every port that is listening, and which program owns it
lsof -i :5432             # who is using port 5432?
nc -zv localhost 5432     # can I connect to port 5432? (netcat)
```

> **Real-world example:** In your `.env` file, `DATABASE_URL="postgresql://user:password@localhost:5432/bloodbridge"` contains a host (`localhost`), a port (`5432`) and a database name. Prisma reads it and opens a TCP connection to that exact IP and port.

## 2.5 TCP and UDP: two ways to send packets

IP delivers packets on a "best effort" basis. Packets can be lost, duplicated or arrive in the wrong order. Two protocols sit on top of IP and decide how to handle this.

### TCP: reliable delivery

**TCP** (Transmission Control Protocol) guarantees that all data arrives, in order, without errors. It numbers every packet, waits for acknowledgements, and re-sends anything that went missing. Before sending data, TCP opens a **connection** with a **three-way handshake**:

```text
Client                                  Server
  │ ─────── SYN  ("can we talk?") ───────►  │
  │ ◄────── SYN-ACK ("yes, can you?") ────  │
  │ ─────── ACK  ("yes, let's go") ──────►  │
  │                                         │
  │ ═══════ data flows both ways ═════════  │
```

The handshake costs one full round trip before any real data moves, which is why opening a new connection for every request is slow. HTTP, HTTPS, SSH, WebSockets and database connections all use TCP.

### UDP: fast, no guarantees

**UDP** (User Datagram Protocol) just sends packets and hopes. No connection, no acknowledgements, no re-sending. It is faster and lighter. Voice and video calls, online games, live streaming and DNS lookups use UDP, because a late packet is useless anyway: in a video call, it is better to skip a frame than to freeze while waiting for it.

> **Analogy:** **TCP** is a registered letter: you get a receipt, and if it gets lost, it is sent again. **UDP** is shouting across a crowded market: very quick, but if the other person misses a word, you do not repeat it.

> **Difference:** **TCP vs UDP.** TCP is connection-based, reliable and ordered, but slower to start. UDP is connectionless, unreliable and unordered, but has very low delay. Choose TCP when every byte matters (web pages, payments, files); choose UDP when speed matters more than perfection (calls, games, live video).

> **Real-world example:** A ride-hailing app like Careem could use both protocols. The fare, the booking and the payment travel over TCP inside HTTPS, because a missing byte would mean a wrong price. An in-app voice call between rider and driver could use a UDP-based protocol such as WebRTC, because a sound packet that arrives half a second late is useless; it is better to skip it and play the next one.

The newest version of HTTP, **HTTP/3**, runs over **QUIC**, a protocol built on top of UDP. QUIC adds its own reliability but avoids some of TCP's delays, especially on mobile networks that switch between Wi-Fi and 4G.

## 2.6 Layers: how all of this fits together

Networking is split into **layers**. Each layer solves one problem and relies on the layer below it. This idea lets each part change independently: Wi-Fi can be replaced by fibre without changing HTTP.

The practical model, used by the internet itself, is the **TCP/IP model**:

| Layer | Job | Examples |
|---|---|---|
| **Application** | The meaning of the data | HTTP, HTTPS, WebSocket, DNS, SSH, SMTP (email), the PostgreSQL protocol |
| **Transport** | Delivery between two programs (ports, reliability) | TCP, UDP, QUIC |
| **Internet** | Delivery between two computers across networks (IP addresses, routing) | IPv4, IPv6 |
| **Link** | Delivery across one physical connection | Ethernet, Wi-Fi, 4G/5G, fibre |

When your app sends a request, each layer wraps the data from the layer above in its own envelope with its own label. This is called **encapsulation**:

```text
[ Wi-Fi frame [ IP header [ TCP header [ HTTP request: GET /donors ] ] ] ]
   link layer   internet    transport    application
```

The receiving computer unwraps the envelopes in reverse order.

> **Difference:** **TCP/IP model vs OSI model.** The **OSI model** is a seven-layer teaching model from the 1980s (Physical, Data Link, Network, Transport, Session, Presentation, Application). The **TCP/IP model** has four layers and describes how the internet actually works. Interviewers sometimes ask about OSI; engineers mostly think in TCP/IP layers. When someone says "a layer 7 load balancer", they mean one that understands HTTP (OSI layer 7, the application layer).

## 2.7 DNS: the internet's phone book

People remember names like `google.com`. Computers need IP addresses. **DNS** (Domain Name System) translates one into the other.

> **The problem it solved:** In the early ARPANET, every computer's name and address was kept in one text file called `HOSTS.TXT`, maintained by hand at the Stanford Research Institute. Every computer downloaded the whole file regularly. As the network grew to thousands of machines, the file became too large, too slow to update and full of conflicts. In 1983 **Paul Mockapetris** designed **DNS**, a distributed system in which no single place knows everything; each organisation manages its own names. A small remnant of the old system still exists on your computer as `/etc/hosts`.

### Reading a domain name

Domain names are read from **right to left**, from the most general to the most specific:

```text
         api.bloodbridge.com.pk
          │      │       │   │
          │      │       │   └── country-code top-level domain (.pk)
          │      │       └────── second level under .pk (.com.pk)
          │      └────────────── the domain you register
          └───────────────────── a subdomain you create yourself
```

### How a lookup works

When your phone needs the address of `api.bloodbridge.com.pk`:

1. **Local cache.** The phone checks whether it looked up this name recently. If yes, done.
2. **Recursive resolver.** If not, it asks a **resolver**, usually run by your ISP or a public one such as Google (`8.8.8.8`) or Cloudflare (`1.1.1.1`).
3. **Root server.** If the resolver does not know, it asks one of the **root servers**: "who handles `.pk`?"
4. **TLD server.** The `.pk` server answers: "ask the servers for `.com.pk`", and they answer: "ask the name servers for `bloodbridge.com.pk`".
5. **Authoritative server.** The domain's own name server, often at your domain registrar, Cloudflare or Vercel, gives the final answer: "`api.bloodbridge.com.pk` is `76.76.21.21`".
6. **Caching.** The resolver and the phone remember the answer for a time set by the record's **TTL** (time to live), so the next lookup is instant.

> **Analogy:** You want to call a shop in Lahore. You first check your own contacts (local cache). If it is not there, you ask a friend who knows a lot of numbers (the resolver). If the friend does not know, they call national directory enquiries (the root), who give the Lahore directory (the TLD), who give the shop's own number (the authoritative server). Your friend then writes it down so next time they know immediately (caching).

### DNS record types

| Record | Points a name to… | Example use |
|---|---|---|
| **A** | An IPv4 address | `bloodbridge.com.pk → 76.76.21.21` |
| **AAAA** | An IPv6 address | `bloodbridge.com.pk → 2606:4700::6810:84e5` |
| **CNAME** | Another name (an alias) | `www → cname.vercel-dns.com` |
| **MX** | The mail server for the domain | Where email to `@bloodbridge.com.pk` is delivered |
| **TXT** | Any text | Proving domain ownership to Google, email security (SPF, DKIM) |
| **NS** | The name servers responsible for the domain | Moving a domain's DNS to Cloudflare |

> **Real-world example:** To connect a domain to a site hosted on Vercel, you add the records Vercel shows you in its dashboard, typically an **A** record for the root domain and a **CNAME** record for `www`. Changes can take from a few minutes to a few hours to be visible everywhere, because old answers stay cached until their TTL runs out. This waiting period is called **DNS propagation**.

```bash
dig google.com              # full DNS answer (sudo apt install dnsutils)
dig +short google.com       # only the IP addresses
dig google.com MX           # mail servers
dig @1.1.1.1 example.com    # ask a specific resolver
nslookup google.com         # an older, simpler tool
cat /etc/hosts              # local overrides, checked before DNS
```

> **Tip:** You can point any name to any address on your own machine by adding a line to `/etc/hosts`, for example `127.0.0.1 bloodbridge.local`. This is useful for testing; it affects only your computer.

> **Common mistake:** `getaddrinfo ENOTFOUND api.example.com` in Node.js means the **DNS lookup failed**: the name does not exist, is misspelled, or there is no internet connection. It is not a problem with your server. Check the spelling and run `dig +short api.example.com`.

> **In one line:** DNS turns a name that people remember, such as `bloodbridge.com.pk`, into the IP address that computers need, and caches the answer so the next lookup is fast.

> **From the past:** On 4 October 2021 **Facebook**, Instagram and WhatsApp disappeared from the internet for about six hours. During routine maintenance, a command accidentally cut the connections between Facebook's data centres. Facebook's DNS servers were designed to stop announcing their routes if they could not reach the data centres, so they did exactly that, and the rest of the world could no longer find Facebook's names. Many of the company's internal tools depended on the same systems, so engineers had to reach the servers physically to fix them. The lesson for you: when DNS fails, everything that depends on names fails with it, so keep a way to reach your systems that does not depend on the systems you are trying to repair.

## 2.8 URLs: the full address of a resource

A **URL** (Uniform Resource Locator) tells a program exactly where a resource is and how to get it.

```text
https://api.bloodbridge.com.pk:443/v1/donors/search?group=O%2B&radius=10#results
└─┬─┘   └─────────┬──────────┘ └┬┘└───────┬───────┘ └────────┬─────────┘ └──┬──┘
scheme           host         port      path               query        fragment
```

| Part | Meaning |
|---|---|
| **Scheme** | Which protocol to use: `http`, `https`, `ws`, `wss`, `postgresql`, `mailto` |
| **Host** | The domain name or IP address of the server |
| **Port** | Optional. If missing, the default is used: 80 for `http`, 443 for `https` |
| **Path** | Which resource on the server: `/v1/donors/search` |
| **Query string** | Extra parameters after `?`, as `key=value` pairs joined by `&` |
| **Fragment** | After `#`. Used only by the browser (for example, scroll to a section). **Never sent to the server.** |

### URL encoding

URLs may contain only a limited set of characters. Anything else, such as spaces, `+`, `&`, `#` or Urdu text, must be **percent-encoded**: written as `%` followed by its UTF-8 bytes in hex. A space becomes `%20`, `+` becomes `%2B`, and `ا` becomes `%D8%A7` (the two UTF-8 bytes from Chapter 1).

> **Common mistake:** Searching for blood group `O+` with `?group=O+`. In a query string, `+` is read as a **space**, so the server receives `"O "`. You must encode it as `O%2B`. Never build query strings by joining strings by hand; use the tools below.

```typescript
// TypeScript: build URLs safely
const url = new URL("https://api.bloodbridge.com.pk/v1/donors/search");
url.searchParams.set("group", "O+");
url.searchParams.set("radius", "10");
console.log(url.toString());
// https://api.bloodbridge.com.pk/v1/donors/search?group=O%2B&radius=10

encodeURIComponent("Need blood in Gujrat"); // "Need%20blood%20in%20Gujrat"
```

```dart
// Dart
final uri = Uri.https('api.bloodbridge.com.pk', '/v1/donors/search', {
  'group': 'O+',
  'radius': '10',
});
print(uri); // https://api.bloodbridge.com.pk/v1/donors/search?group=O%2B&radius=10
```

```python
# Python
from urllib.parse import urlencode
print(urlencode({"group": "O+", "radius": 10}))   # group=O%2B&radius=10
```

> **Real-world example:** Your portfolio's contact form builds a WhatsApp link like `https://wa.me/923295323581?text=...`. The message the visitor types must be passed through `encodeURIComponent`; otherwise a `&` or `#` in their message would cut the text short.

> **Difference:** **URL vs URI vs domain.** A **domain** is only the name part (`bloodbridge.com.pk`). A **URL** is a full address including how to reach it (`https://bloodbridge.com.pk/donors`). A **URI** is the general term for any identifier of a resource; every URL is a URI. In daily work, people say URL.

## 2.9 HTTP: the language of the web

**HTTP** (HyperText Transfer Protocol) is the set of rules browsers, apps and servers use to request and send resources. Every API call your Flutter app makes, every page your browser loads and every `fetch` in React is an HTTP **request** followed by an HTTP **response**.

### HTTP versions

| Version | Year | What changed |
|---|---|---|
| HTTP/0.9 | 1991 | Only `GET`, only HTML, no headers |
| HTTP/1.0 | 1996 | Headers, status codes, other file types (images) |
| HTTP/1.1 | 1997 | Keep connections open for many requests, the `Host` header (many websites on one server) |
| HTTP/2 | 2015 | Many requests at once over one connection, compressed headers, binary format |
| HTTP/3 | 2022 | Runs over QUIC (UDP) for faster connections, especially on mobile |

The meaning of requests and responses (methods, status codes, headers) has stayed the same across all versions. Only the way they travel has improved, so everything below applies to all of them.

> **From the past:** HTTP/2 and HTTP/3 both started as experiments at Google. In 2009 Google announced **SPDY**, a faster way to carry HTTP that sent many requests over one connection and compressed headers, and it tested SPDY on real users through Chrome and its own sites. The IETF, the group that writes internet standards, used SPDY as the starting point for HTTP/2, and Google then retired SPDY. Google's next experiment, **QUIC**, went through the same process and became the base of HTTP/3. The lesson for you: web standards often begin as one company's working code, and they change shape when the wider community reviews them.

> **Looking ahead:** Major browsers, Cloudflare and other big CDNs already support HTTP/3, and a large share of traffic to big sites uses it. Many backend frameworks and load balancers still speak only HTTP/1.1 and HTTP/2, so HTTP/3 usually ends at the CDN or proxy in front of your app. Expect HTTP/3 to become the default between users and the edge, especially on mobile, while traffic inside data centres stays on older versions for a while. What to learn now: know that HTTP methods, headers and status codes do not change between versions, and learn how to check which version a request used in the browser's Network tab.

### The structure of a request

An HTTP/1.1 request is plain text. Here is a real one:

```text
POST /v1/donors HTTP/1.1       ← request line: method, path, version
Host: api.bloodbridge.com.pk   ← headers start here
Content-Type: application/json
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
User-Agent: Dart/3.5 (dart:io)
Content-Length: 58
                               ← an empty line ends the headers
{"name":"Ayesha","bloodGroup":"O+","city":"Gujrat"}   ← the body
```

### The structure of a response

```text
HTTP/1.1 201 Created           ← status line: version, code, reason
Content-Type: application/json; charset=utf-8
Location: /v1/donors/482
Cache-Control: no-store
Content-Length: 71

{"id":482,"name":"Ayesha","bloodGroup":"O+","city":"Gujrat","available":true}
```

> **Key idea:** Every HTTP exchange has the same four parts: a **method** (what to do), a **URL** (to what), **headers** (extra information about the message) and an optional **body** (the data itself). The response has a **status code** (what happened), headers and a body.

### HTTP is stateless

Each request is independent. The server does not automatically remember that the same user sent a request one second ago. Anything that must be remembered, such as who is logged in, has to be sent again with every request, usually in a cookie or an `Authorization` header (section 2.13).

> **Analogy:** HTTP is a shop assistant with no memory. Every time you come to the counter, you must show your membership card again, even if you were there a minute ago.

### HTTP methods

| Method | Purpose | Has a body? | Safe? | Idempotent? |
|---|---|---|---|---|
| **GET** | Read a resource | No | Yes | Yes |
| **POST** | Create a resource or trigger an action | Yes | No | No |
| **PUT** | Replace a resource completely | Yes | No | Yes |
| **PATCH** | Change part of a resource | Yes | No | Not guaranteed |
| **DELETE** | Delete a resource | Usually no | No | Yes |
| **HEAD** | Like GET, but only the headers | No | Yes | Yes |
| **OPTIONS** | Ask which methods are allowed (used by CORS) | No | Yes | Yes |

- **Safe** means the request does not change anything on the server.
- **Idempotent** means sending the same request once or ten times leaves the server in the same state. Deleting donor 482 ten times still leaves donor 482 deleted. Sending the same POST ten times may create ten donors.

> **Key idea:** Idempotency matters because networks fail. If a phone loses signal after sending a request but before receiving the answer, the app does not know if the request worked. It is safe to retry an idempotent request automatically. Retrying a POST such as "make payment" can charge the user twice, which is why payment APIs use an **idempotency key** header.

> **Difference:** **PUT vs PATCH.** `PUT /users/7` with `{"name":"Sara"}` *replaces* user 7 with exactly that body, so fields you did not send may be cleared. `PATCH /users/7` with `{"name":"Sara"}` changes *only* the name and leaves everything else. Most "edit profile" screens should use PATCH.

> **Difference:** **GET vs POST.** GET reads data and puts its parameters in the URL, so they appear in browser history, server logs and bookmarks; never put passwords in a GET URL. POST sends data in the body and is used to create things or send sensitive data. GET responses can be cached; POST responses normally are not.

### Status codes

Every response starts with a three-digit **status code**. The first digit tells you the category:

| Range | Meaning | Think of it as |
|---|---|---|
| **1xx** | Information, keep going | "Hold on" |
| **2xx** | Success | "Done" |
| **3xx** | Redirection, look somewhere else | "It moved" |
| **4xx** | Client error: the request was wrong | "Your fault" |
| **5xx** | Server error: the server failed | "Our fault" |

The codes you will use and see most:

| Code | Name | When to use it / what it means |
|---|---|---|
| 200 | OK | General success with a body |
| 201 | Created | A POST created a new resource |
| 204 | No Content | Success with no body, common for DELETE |
| 301 | Moved Permanently | The URL changed for good (search engines update their links) |
| 302 / 307 | Found / Temporary Redirect | Temporarily go to another URL, for example after login |
| 304 | Not Modified | Your cached copy is still fresh; nothing re-downloaded |
| 400 | Bad Request | The request is malformed or fails validation |
| 401 | Unauthorized | Not logged in, or the token is missing, invalid or expired |
| 403 | Forbidden | Logged in, but not allowed to do this |
| 404 | Not Found | The resource does not exist |
| 405 | Method Not Allowed | For example, DELETE on a route that only supports GET |
| 409 | Conflict | The request conflicts with current data, such as an email already registered |
| 422 | Unprocessable Content | Well-formed, but the values are invalid (FastAPI uses this for validation errors) |
| 429 | Too Many Requests | Rate limit exceeded; slow down |
| 500 | Internal Server Error | An unhandled error (a bug) in the server code |
| 502 | Bad Gateway | A proxy (Nginx, Vercel, Railway) could not get a valid response from your app, often because the app crashed or is not listening |
| 503 | Service Unavailable | The server is overloaded or down for maintenance |
| 504 | Gateway Timeout | A proxy waited too long for your app to answer |

> **Difference:** **401 vs 403.** **401** means "I don't know who you are": log in, or send a valid token. **403** means "I know exactly who you are, and you are not allowed": a normal user trying to open an admin route. If logging in again would fix it, it is 401.

> **Difference:** **400 vs 422 vs 500.** **400** and **422** mean the *client* sent something wrong, and the client must change the request. **500** means the *server* broke; the same request might work after the bug is fixed. A well-built API never returns 500 for bad user input; it validates input and returns 400 or 422 with a clear message.

> **Common mistake:** Returning `200 OK` with a body like `{"success": false, "error": "Not found"}`. Clients, monitoring tools, caches and retry logic all rely on the status code. Return the correct code.

### Headers

Headers are `Name: value` lines that carry information *about* the message. Names are case-insensitive.

| Header | Direction | Purpose |
|---|---|---|
| `Host` | Request | Which website on the server is wanted |
| `Content-Type` | Both | The format of the body: `application/json`, `text/html`, `multipart/form-data` |
| `Content-Length` | Both | The size of the body in bytes |
| `Accept` | Request | Formats the client can understand |
| `Authorization` | Request | Credentials, usually `Bearer <token>` |
| `Cookie` / `Set-Cookie` | Request / Response | Send stored cookies / ask the browser to store a cookie |
| `User-Agent` | Request | Which client is calling (browser, Dart, curl) |
| `Cache-Control` | Both | How long and where the response may be cached |
| `Location` | Response | Where a redirect points, or the URL of a newly created resource |
| `Origin` | Request | The site that made a browser request (used by CORS) |
| `Access-Control-Allow-Origin` | Response | Which sites may read this response (CORS) |

### Seeing HTTP with curl

`curl` sends HTTP requests from the terminal. It is the fastest way to test an API without a frontend.

```bash
curl https://api.github.com/users/octocat                 # simple GET
curl -i https://api.github.com/users/octocat              # include response headers
curl -v https://example.com                               # verbose: see the whole conversation

curl -X POST http://localhost:3000/v1/donors \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name":"Ayesha","bloodGroup":"O+","city":"Gujrat"}'

curl -X DELETE http://localhost:3000/v1/donors/482 -i
curl -F "photo=@./avatar.jpg" http://localhost:3000/v1/upload   # file upload (multipart)
```

> **Tip:** Tools such as **Postman**, **Insomnia**, **Bruno** and the **Thunder Client** VS Code extension do the same thing with a visual interface and let you save collections of requests. In the browser, the **Network** tab of DevTools (F12) shows every request a page makes, with its headers, body, status and timing.

## 2.10 HTTPS: keeping data private and genuine

### The problem with plain HTTP

> **The problem it solved:** Plain HTTP sends everything as readable text. On public Wi-Fi in a café, anyone on the same network could read passwords, cookies and messages, or even change a page while it was being downloaded. In 1994 Netscape created **SSL** to encrypt web traffic; its modern successor is **TLS** (Transport Layer Security). For years HTTPS was used mainly by banks because certificates cost money. In 2015–2016 the free certificate authority **Let's Encrypt** launched, making HTTPS free and automatic. Today the large majority of web traffic is encrypted, and browsers label plain HTTP sites "Not secure".

**HTTPS** is simply HTTP sent inside an encrypted TLS connection. The methods, headers and status codes are exactly the same.

HTTPS gives three guarantees:

1. **Confidentiality:** nobody in the middle can read the data.
2. **Integrity:** nobody in the middle can change the data without being detected.
3. **Authentication:** you are really talking to `bloodbridge.com.pk`, not to an impostor.

### Two kinds of encryption

| Kind | How it works | Strength | Weakness |
|---|---|---|---|
| **Symmetric** | One shared secret key both locks and unlocks | Very fast | Both sides must somehow get the same key secretly |
| **Asymmetric** (public-key) | A **public key** locks; only the matching **private key** unlocks | No shared secret needed in advance | Much slower |

> **Analogy:** **Asymmetric** encryption is a padlock you hand out freely: anyone can snap it shut on a box (encrypt with the public key), but only you have the key that opens it (the private key). **Symmetric** encryption is a single house key: fast and simple, but you have to give a copy to the other person safely first.

TLS combines both. It uses asymmetric cryptography to agree on a shared secret safely, then uses fast symmetric encryption for the actual data.

### Certificates

How does your phone know that the public key really belongs to `bloodbridge.com.pk` and not to an attacker? Through a **certificate**: a document that says "this public key belongs to this domain", digitally signed by a trusted **Certificate Authority (CA)** such as Let's Encrypt or DigiCert. Every operating system and browser ships with a list of CAs it trusts.

> **From the past:** In 2011 an attacker broke into **DigiNotar**, a Dutch certificate authority, and issued fake certificates for well-known domains, including one for Google. The fake Google certificate was used to spy on Gmail users in Iran, because browsers trusted anything DigiNotar signed. It was noticed partly because Chrome had a built-in list of the certificates Google really used, and it warned users when it saw a different one. Browser makers removed DigiNotar from their trusted lists, and the company went bankrupt within weeks. The lesson for you: HTTPS is only as trustworthy as the certificate authorities behind it, which is why public logs of every issued certificate (Certificate Transparency) are now required by major browsers.

### The TLS handshake, simplified

1. **Client hello.** The client says which TLS versions and encryption methods it supports.
2. **Server hello + certificate.** The server picks the settings and sends its certificate.
3. **Verification.** The client checks that the certificate is signed by a trusted CA, is not expired, and matches the domain name.
4. **Key exchange.** Both sides use public-key maths to agree on a shared secret key that was never sent over the network.
5. **Encrypted traffic.** All HTTP data now flows encrypted with that key.

TLS 1.3 (2018) does all of this in a single round trip.

> **Difference:** **HTTP vs HTTPS.** HTTP sends readable text on port 80. HTTPS sends the same HTTP messages encrypted with TLS on port 443, and proves the server's identity with a certificate. There is no reason to use plain HTTP for anything public.

> **Common mistake:** Since Android 9, apps block plain `http://` requests by default (called "cleartext traffic"). If your Flutter app works in the iOS simulator but fails on Android with a cleartext error while calling `http://192.168.1.5:3000`, this is why. For local development you can allow cleartext in the Android network security configuration, but production APIs must use HTTPS.

> **Warning:** HTTPS protects data **while it travels**. It does not protect data on the server, it does not validate input, and it does not make a site trustworthy. A phishing site can have a perfectly valid HTTPS certificate.

> **Looking ahead:** A large enough quantum computer could break the public-key maths that TLS uses today, and an attacker could record encrypted traffic now and decrypt it years later. In 2024 the US standards body NIST published its first post-quantum encryption standards, and Chrome, Firefox and Cloudflare have already turned on a hybrid key exchange that mixes the old method with a post-quantum one. Expect post-quantum key exchange to become the default in TLS over the next few years, mostly handled by browsers, CDNs and libraries for you. What to learn now: keep your TLS libraries, Node.js and Python versions up to date, and understand the handshake well enough to read what your browser's security panel reports.

## 2.11 Data formats: JSON and friends

The body of an HTTP message is just bytes. The `Content-Type` header tells the receiver how to interpret them.

### JSON

> **The problem it solved:** Around 2000, web applications started exchanging data with servers in the background. The standard format was **XML**, which is verbose and awkward to read in JavaScript. **Douglas Crockford** popularised **JSON** (JavaScript Object Notation) in the early 2000s: a tiny subset of JavaScript syntax for data. It was smaller, easier to read and easier to parse, and it quickly became the default format for APIs in every language.

JSON has only six kinds of values:

| Type | Example |
|---|---|
| String (always double quotes) | `"Gujrat"` |
| Number | `42`, `3.14`, `-7` |
| Boolean | `true`, `false` |
| Null | `null` |
| Array | `["O+", "A-"]` |
| Object (keys must be strings in double quotes) | `{"name": "Ayesha", "age": 24}` |

There is no date type, no comments, no trailing commas and no `undefined`. Dates are sent as strings, usually in **ISO 8601** format: `"2026-11-07T09:30:00Z"` (the `Z` means UTC).

```json
{
  "id": 482,
  "name": "Ayesha",
  "bloodGroup": "O+",
  "location": { "lat": 32.5731, "lng": 74.1005 },
  "lastDonation": "2026-08-01T10:00:00Z",
  "available": true,
  "phone": null
}
```

**Serialisation** means turning an in-memory object into JSON text; **parsing** (deserialisation) means turning JSON text back into an object.

```typescript
// TypeScript
const donor = { name: "Ayesha", bloodGroup: "O+" };
const text = JSON.stringify(donor);         // '{"name":"Ayesha","bloodGroup":"O+"}'
const back = JSON.parse(text);              // an object again
```

```dart
// Dart
import 'dart:convert';
final text = jsonEncode({'name': 'Ayesha', 'bloodGroup': 'O+'});
final Map<String, dynamic> back = jsonDecode(text);

// A model class with fromJson / toJson is the usual Flutter pattern
class Donor {
  final String name;
  final String bloodGroup;
  Donor({required this.name, required this.bloodGroup});

  factory Donor.fromJson(Map<String, dynamic> j) =>
      Donor(name: j['name'] as String, bloodGroup: j['bloodGroup'] as String);

  Map<String, dynamic> toJson() => {'name': name, 'bloodGroup': bloodGroup};
}
```

```python
# Python
import json
text = json.dumps({"name": "Ayesha", "bloodGroup": "O+"})
back = json.loads(text)
```

> **Common mistake:** In TypeScript, `JSON.parse(text) as Donor` does **not** check anything. If the server sends `bloodGroup: null`, your code believes it is a string and crashes later, far from the real cause. Validate data that comes from outside with a schema library such as Zod (TypeScript), `freezed`/`json_serializable` with careful types (Dart), or Pydantic (Python, used by FastAPI).

### Other body formats

| `Content-Type` | Looks like | Used for |
|---|---|---|
| `application/json` | `{"a":1}` | Almost all modern APIs |
| `application/x-www-form-urlencoded` | `name=Ayesha&city=Gujrat` | Classic HTML form submissions |
| `multipart/form-data` | Several parts separated by a boundary | **File uploads**; this is what Multer in NestJS parses |
| `text/html` | `<html>…</html>` | Web pages |
| `text/plain` | Plain text | Simple messages, logs |
| `application/octet-stream` | Raw bytes | Downloading any binary file |
| `image/png`, `image/webp`, `application/pdf` | Binary file data | Images and documents |

> **Difference:** **JSON vs XML.** Both describe structured data. JSON is shorter, maps directly to objects in TypeScript, Dart and Python, and is the default for REST APIs. XML is more verbose but supports attributes, namespaces and strict schemas; it is still used in older enterprise systems, SOAP APIs, RSS feeds, Android layout files and SVG images.

## 2.12 APIs: how programs talk to programs

An **API** (Application Programming Interface) is a defined way for one program to ask another program to do something. A **web API** is an API that is used over HTTP. Your Flutter app does not read the PostgreSQL database directly; it asks your NestJS API, and the API decides what is allowed.

> **Analogy:** An API is a restaurant **menu and waiter**. You (the client) cannot walk into the kitchen (the database). You choose from the menu (the documented endpoints), the waiter (the API) takes your order to the kitchen, and brings back exactly what you asked for, in a predictable form.

> **Key idea:** The API is also a **security boundary**. The client can be modified by anyone: a user can change your app or send requests with curl. So every rule that matters, such as "only the owner can delete this donor", must be checked on the server, never only in the app.

### REST

> **The problem it solved:** Early web services used heavy protocols such as **SOAP**, with large XML envelopes and complex specifications. In his 2000 PhD dissertation, **Roy Fielding**, one of the authors of the HTTP specification, described **REST** (Representational State Transfer): use the web's own design. Things are **resources** with URLs, and the standard HTTP methods are the actions. REST APIs were simple enough to call from a browser or with curl, and they became the most common style of web API.

The main ideas of REST:

- Everything is a **resource** identified by a URL, named with **nouns**, not verbs.
- The **HTTP method** says what to do with the resource.
- Each request is **stateless**: it contains everything the server needs.
- Responses use the correct **status codes**.
- Representations are usually **JSON**.

**Designing REST endpoints for a blood donor API:**

| Action | Method and URL | Success code |
|---|---|---|
| List donors | `GET /v1/donors` | 200 |
| Search donors | `GET /v1/donors?group=O%2B&city=Gujrat&page=2` | 200 |
| Get one donor | `GET /v1/donors/482` | 200 (404 if missing) |
| Create a donor | `POST /v1/donors` | 201 |
| Update part of a donor | `PATCH /v1/donors/482` | 200 |
| Delete a donor | `DELETE /v1/donors/482` | 204 |
| A donor's donations | `GET /v1/donors/482/donations` | 200 |
| Accept a blood request (an action) | `POST /v1/requests/91/accept` | 200 |

> **Common mistake:** URLs like `GET /getAllDonors`, `POST /createDonor` or `GET /deleteDonor?id=482`. The method already says the action, so the URL should name only the resource. And a GET must **never** change data: browsers, crawlers and link previews send GET requests on their own.

> **Tip:** Put a **version** in the URL (`/v1/`). Mobile apps cannot be updated instantly on every phone; old app versions will keep calling your API for months. When you need to make a breaking change, create `/v2/` and keep `/v1/` running.

### One request, four languages

The same API call, from each side of your stack. The server is NestJS:

```typescript
// NestJS: donors.controller.ts (the server side)
import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Query } from "@nestjs/common";
import { DonorsService } from "./donors.service";
import { CreateDonorDto } from "./dto/create-donor.dto";

@Controller("v1/donors")
export class DonorsController {
  constructor(private readonly donors: DonorsService) {}

  @Get()
  search(@Query("group") group?: string, @Query("city") city?: string) {
    return this.donors.search({ group, city });         // 200 + JSON array
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.donors.findOne(id);                      // throws NotFoundException → 404
  }

  @Post()
  @HttpCode(201)
  create(@Body() dto: CreateDonorDto) {                  // validated by ValidationPipe
    return this.donors.create(dto);
  }
}
```

```dart
// Flutter with Dio: the mobile client
import 'package:dio/dio.dart';

final dio = Dio(BaseOptions(
  baseUrl: 'https://api.bloodbridge.com.pk',
  connectTimeout: const Duration(seconds: 10),
  receiveTimeout: const Duration(seconds: 15),
));

Future<List<Donor>> searchDonors(String group, String city) async {
  final res = await dio.get('/v1/donors', queryParameters: {'group': group, 'city': city});
  return (res.data as List).map((j) => Donor.fromJson(j)).toList();
}
```

```typescript
// React / Next.js with fetch: the web client
async function searchDonors(group: string, city: string) {
  const url = new URL("/v1/donors", process.env.NEXT_PUBLIC_API_URL);
  url.searchParams.set("group", group);
  url.searchParams.set("city", city);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error ${res.status}`);  // fetch does NOT throw on 404/500
  return res.json();
}
```

```python
# FastAPI: the same endpoint in Python
from fastapi import FastAPI

app = FastAPI()

@app.get("/v1/donors")
def search_donors(group: str | None = None, city: str | None = None):
    return [{"id": 482, "name": "Ayesha", "bloodGroup": group, "city": city}]
```

> **Common mistake:** `fetch` only rejects (throws) when the network itself fails. A `404` or `500` response still resolves successfully, so you must check `res.ok` or `res.status` yourself. Dio and Axios, by contrast, throw an error for any status outside 2xx by default.

> **Difference:** **REST vs GraphQL vs WebSocket.** **REST** has many URLs, one per resource, and the server decides the shape of each response. **GraphQL** (Facebook, 2015) has one URL; the client sends a query describing exactly which fields it wants, which avoids over-fetching but adds complexity on the server. **WebSocket** is not a request-response style at all; it is a permanent two-way connection for live data (section 2.15). Many real systems use REST for normal data and WebSockets for live updates.

> **Looking ahead:** APIs are no longer called only by apps written by people. AI assistants and agents now call APIs on a user's behalf, and open protocols such as the **Model Context Protocol** (MCP), released by Anthropic in late 2024, describe how an AI model can discover and use tools. Expect more APIs to ship with machine-readable descriptions, such as OpenAPI files, so that both developers and AI agents can use them correctly. What to learn now: design clear, consistent REST endpoints with good error messages, and learn to write an OpenAPI description, because a well-described API is easier for every kind of client (Part VII covers agents).

## 2.13 Remembering users: cookies, sessions and tokens

HTTP is stateless, yet you stay logged in to websites for weeks. There are two main techniques.

### Sessions with cookies

A **cookie** is a small piece of text that a server asks the browser to store. The browser automatically sends it back with every request to the same site.

```text
1. POST /login  {email, password}
2. Server checks the password, creates a session in its database or Redis:
     session "s_8f3k2" → user 17, expires in 7 days
3. Response header:
     Set-Cookie: sid=s_8f3k2; HttpOnly; Secure; SameSite=Lax; Max-Age=604800
4. Every later request from the browser automatically includes:
     Cookie: sid=s_8f3k2
5. The server looks up "s_8f3k2" and knows it is user 17.
```

Important cookie flags:

| Flag | Effect |
|---|---|
| `HttpOnly` | JavaScript in the page cannot read the cookie, which protects it from XSS attacks |
| `Secure` | Only sent over HTTPS |
| `SameSite=Lax` or `Strict` | Not sent with most requests coming from other sites, which protects against CSRF attacks |
| `Max-Age` / `Expires` | How long the browser keeps it |

### Tokens (JWT)

A **token** is a string the server gives the client after login. The client stores it and sends it with each request, usually in the header `Authorization: Bearer <token>`. The most common format is **JWT** (JSON Web Token), which has three Base64URL-encoded parts separated by dots:

```text
Shape:  header.payload.signature

part 1, header:     eyJhbGciOiJIUzI1NiJ9
                    decodes to {"alg":"HS256"}
part 2, payload:    eyJzdWIiOjE3LCJyb2xlIjoiZG9ub3IiLCJleHAiOjE3OTk5OTk5OTl9
(the "claims")      decodes to {"sub":17,"role":"donor","exp":1799999999}
part 3, signature:  3kq9...
```

The server signs the token with a secret key. Later, it checks the signature: if anyone changed even one character of the payload, the signature no longer matches. So the server can trust the payload **without looking anything up in a database**.

> **Warning:** The payload of a JWT is **encoded, not encrypted**. Anyone can paste a token into a decoder and read it. Never put passwords, phone numbers or other secrets in a JWT.

> **Difference:** **session vs JWT.** With a **session**, the server stores who is logged in and the client holds only a random ID; logging someone out is instant (delete the session). With a **JWT**, the token itself contains the user information and the server stores nothing; it scales easily across many servers, but a stolen token stays valid until it expires. This is why JWTs use a short-lived **access token** (minutes) and a longer-lived **refresh token** to get new ones. Browsers work very well with session cookies; mobile apps usually use tokens stored in secure storage (Part IV covers both in NestJS).

> **Difference:** **cookie vs localStorage.** A **cookie** is sent automatically with every request to its site and can be made `HttpOnly` so JavaScript cannot read it. **localStorage** is never sent automatically and is always readable by JavaScript, so any XSS bug can steal a token stored there. For browser login, an `HttpOnly` cookie is the safer choice. In Flutter, store tokens with `flutter_secure_storage`, not in plain shared preferences.

> **Looking ahead:** Safari and Firefox already block third-party cookies by default, the kind set by a site other than the one in the address bar and often used to track people across the web. Google planned for years to remove them from Chrome and then changed course in 2024, but browsers keep adding limits such as cookies partitioned per site. Expect privacy laws and browser rules to keep tightening around tracking, while normal first-party login cookies keep working. What to learn now: keep your login cookie on your own domain, set `HttpOnly`, `Secure` and `SameSite` correctly, and never build a login flow that depends on third-party cookies.

## 2.14 CORS: why the browser blocks your request

Sooner or later every web developer sees this red error in the browser console:

```text
Access to fetch at 'http://localhost:3000/v1/donors' from origin
'http://localhost:5173' has been blocked by CORS policy: No
'Access-Control-Allow-Origin' header is present on the requested resource.
```

### The same-origin policy

An **origin** is the combination of **scheme + host + port**. `http://localhost:5173` and `http://localhost:3000` are **different origins**, because the port is different. `https://bloodbridge.com.pk` and `https://api.bloodbridge.com.pk` are also different origins.

Browsers enforce the **same-origin policy**: JavaScript on one origin may send requests to another origin, but it is **not allowed to read the response** unless the other server explicitly permits it.

> **The problem it solved:** Imagine you are logged in to your bank in one tab, and you open a malicious site in another. Without the same-origin policy, JavaScript on the malicious site could call `https://yourbank.com/account`, and the browser would attach your bank's login cookie automatically. The script could then read your balance and transactions. The same-origin policy stops scripts from reading responses from other sites. **CORS** (Cross-Origin Resource Sharing, standardised around 2014) was created as a safe, controlled way for a server to say: "these specific other origins are allowed to read my responses".

### How CORS works

1. The browser adds an `Origin: http://localhost:5173` header to the request.
2. For "non-simple" requests (for example, with JSON bodies, custom headers like `Authorization`, or methods like PUT, PATCH and DELETE), the browser first sends a **preflight** `OPTIONS` request asking for permission.
3. The server answers with headers such as `Access-Control-Allow-Origin: http://localhost:5173` and `Access-Control-Allow-Methods: GET, POST, PATCH, DELETE`.
4. If the answer allows it, the browser sends the real request and lets your JavaScript read the response. If not, it blocks the response and shows the CORS error.

### Fixing it on the server

```typescript
// NestJS: main.ts
const app = await NestFactory.create(AppModule);
app.enableCors({
  origin: ["http://localhost:5173", "https://bloodbridge.com.pk"],
  credentials: true,          // needed if the browser must send cookies
});
await app.listen(3000);
```

```python
# FastAPI
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "https://bloodbridge.com.pk"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

> **Key idea:** CORS is enforced **only by browsers**. Postman, curl, your NestJS server calling another API, and your **Flutter mobile app** are not affected by CORS at all. If a request works in Postman but fails in the browser, the problem is almost always CORS. Flutter **web** builds, however, do run in a browser, so they are affected.

> **Common mistake:** Using `origin: "*"` (allow everyone) together with `credentials: true`. Browsers refuse this combination. List your real frontend origins instead. Also remember that CORS is not a security wall for your API; it protects users' browsers. Your API must still check authentication on every request.

> **In one line:** CORS is the browser asking the server, through response headers, whether a page from another origin may read its responses; only the server can say yes.

## 2.15 Getting live data: polling, WebSockets and SSE

Normal HTTP is request–response: the client must ask, then the server answers. But some apps need the **server** to send data the moment something happens: a new blood request nearby, a chat message, a vehicle's position in NOX.

| Technique | How it works | Good for | Drawback |
|---|---|---|---|
| **Short polling** | The client asks "anything new?" every few seconds | Very simple; rarely changing data | Wastes requests; updates arrive late |
| **Long polling** | The client asks, and the server holds the request open until there is news | Works everywhere | Many open connections; reconnect after each message |
| **Server-Sent Events (SSE)** | One HTTP connection stays open; the server streams text events to the client | Live feeds, notifications, AI chat responses streaming word by word | One direction only (server → client) |
| **WebSocket** | An HTTP request is **upgraded** to a permanent two-way TCP connection | Chat, live tracking, multiplayer games, collaborative editing | More complex: reconnection, scaling across servers |

> **The problem it solved:** Before 2011, websites faked real-time updates with polling tricks that wasted bandwidth and battery. The **WebSocket** protocol (standardised in 2011) gave browsers a true two-way connection: after one handshake, both sides can send messages at any time with very little overhead.

A WebSocket connection starts as a normal HTTP request asking to switch protocols:

```text
GET /socket HTTP/1.1
Host: api.nox.pk
Upgrade: websocket
Connection: Upgrade

HTTP/1.1 101 Switching Protocols        ← from now on, it is a WebSocket
```

WebSocket URLs use `ws://` and, encrypted, `wss://` (always use `wss://` in production).

> **Analogy:** **Polling** is a child in the back seat asking "are we there yet?" every minute. **WebSocket** is a phone call that stays connected: either side can speak whenever there is something to say.

**Socket.IO** is a library built on top of WebSockets. It adds automatic reconnection, fallback to long polling when WebSockets are blocked, named events, acknowledgements, and **rooms** (send a message only to the users in one group, for example all donors in one city). A Socket.IO client can only talk to a Socket.IO server, not to a plain WebSocket server. Part IV builds a complete Socket.IO system with NestJS and Flutter.

> **Difference:** **WebSocket vs Socket.IO.** WebSocket is a **protocol**, a standard built into browsers and servers. Socket.IO is a **library** that uses WebSocket underneath and adds features such as reconnection, rooms and fallbacks. The relationship is like HTTP and Axios.

> **Difference:** **WebSocket vs push notification.** A WebSocket only works while your app is open and connected. To reach a phone when the app is closed or in the background, you need a **push notification** service: Firebase Cloud Messaging (FCM) for Android (and iOS through APNs). BloodBridge uses both: Socket.IO for live updates while the app is open, FCM to wake up nearby donors.

## 2.16 Caching and CDNs: making the web fast

The fastest request is the one you never send. **Caching** means keeping a copy of a response so it can be reused.

### Browser caching with headers

```text
Cache-Control: public, max-age=31536000, immutable
    ← logo-a8f3c.png: keep for a year
Cache-Control: no-store
    ← /v1/me: never store, private data
Cache-Control: no-cache
    ← store, but check with the server every time
ETag: "33a64df5"
    ← a version fingerprint of the response
```

When the browser has a copy with an `ETag`, it can ask: "I have version `33a64df5`, has it changed?" (`If-None-Match: "33a64df5"`). If not, the server replies **304 Not Modified** with no body, saving the download.

> **Tip:** Build tools such as Next.js put a hash in file names (`main.a8f3c1.js`). When the file changes, its name changes, so it can safely be cached "forever". The HTML page that refers to it is cached briefly or not at all.

### CDNs

A **CDN** (Content Delivery Network) is a large set of servers around the world that keep copies of your files close to your users. When someone in Karachi opens a site whose server is in the United States, a CDN can serve the images and scripts from a nearby city instead, cutting latency from about 250 ms to perhaps 20 ms. Vercel, Cloudflare, AWS CloudFront and Netlify all run CDNs. When you deploy a Next.js site to Vercel, its static files are automatically served from Vercel's edge network.

> **Difference:** **caching vs CDN.** **Caching** is the general idea of reusing a stored copy; it happens in browsers, phones, servers, databases (Redis) and CDNs. A **CDN** is one specific kind of cache: a worldwide network of servers that stores copies close to users.

> **Real-world example:** An online store like Daraz could serve product photos, JavaScript and CSS from a CDN with hashed file names and `Cache-Control: public, max-age=31536000, immutable`, so a shopper in Multan loads them from a nearby edge server. The cart and checkout API would send `Cache-Control: no-store`, because each shopper's cart is private and changes every few seconds.

> **From the past:** On 8 June 2021 many big websites, including Amazon, Reddit, the New York Times and the UK government's gov.uk, showed error pages at the same time for about an hour. They all used the CDN **Fastly**. A single customer had made a normal, valid change to its settings, and that change triggered a hidden bug Fastly had shipped weeks earlier, which made most of its network return errors. Fastly found the cause quickly and rolled out a fix. The lesson for you: a CDN makes your site faster, but it also becomes a part your whole site depends on, so know what happens to your users if it fails.

## 2.17 Putting it all together: what happens when you type a URL and press Enter

This is a classic interview question. Here is the full answer, using everything in this chapter. A user types `https://bloodbridge.com.pk/donors` into the browser.

1. **Parse the URL.** The browser identifies the scheme (`https`), host (`bloodbridge.com.pk`), default port (443) and path (`/donors`). If the text is not a valid URL, it is treated as a search instead.
2. **Check the caches.** If a fresh copy of the page is cached, the browser may show it without using the network at all.
3. **DNS lookup.** The browser needs the IP address. It checks its own cache, then the operating system cache and `/etc/hosts`, then asks a recursive resolver, which may query the root, `.pk` and the domain's authoritative servers. Answer: `76.76.21.21`.
4. **TCP connection.** The browser opens a TCP connection to `76.76.21.21:443` with the three-way handshake (with HTTP/3, a QUIC connection over UDP instead).
5. **TLS handshake.** The server sends its certificate; the browser checks the CA signature, expiry date and domain name; both sides agree on a secret key. From now on everything is encrypted.
6. **HTTP request.** The browser sends `GET /donors` with headers such as `Host`, `Accept`, `User-Agent` and any cookies for this site.
7. **On the server side.** The request may pass through a CDN, a load balancer and a reverse proxy before it reaches your app. Your app (for example Next.js) runs your code, which may call your NestJS API, which queries PostgreSQL. Each of those is another network request with its own round trip.
8. **HTTP response.** The server returns `200 OK`, `Content-Type: text/html; charset=utf-8`, caching headers and the HTML body.
9. **Rendering.** The browser parses the HTML into a tree (the DOM), finds links to CSS, JavaScript, fonts and images, and fetches each of them, often in parallel over the same HTTP/2 or HTTP/3 connection. It applies CSS, lays out the page, paints it and uses the GPU to display it.
10. **Interactivity.** JavaScript runs and attaches event handlers, so buttons start working. It may open a WebSocket for live updates or call more APIs with `fetch`.

> **Key idea:** Every arrow in this story is a place where things can go wrong, and each has its own typical error: DNS (`ENOTFOUND`, `DNS_PROBE_FINISHED_NXDOMAIN`), TCP (`ECONNREFUSED`, timeouts), TLS (`ERR_CERT_DATE_INVALID`), HTTP (4xx/5xx), CORS (the console error) and rendering (JavaScript errors in the console).

## 2.18 Debugging network problems

### A table of common errors

| Error | What it really means | First thing to check |
|---|---|---|
| `ENOTFOUND` / `DNS_PROBE_FINISHED_NXDOMAIN` | The domain name could not be resolved | Spelling; `dig +short <host>`; internet connection |
| `ECONNREFUSED` | The computer was reached, but nothing is listening on that port | Is the server running? Right port? `ss -tulpn` |
| `ETIMEDOUT` / connection timeout | No answer at all; a firewall may be dropping packets, or the address is wrong | Firewall rules; correct IP; server listening on `0.0.0.0`? |
| `ECONNRESET` / "socket hang up" | The other side closed the connection suddenly | Server logs: did it crash or restart? |
| `EADDRINUSE` | You tried to *listen* on a port that is already taken | `lsof -i :3000`, then stop the old process |
| CORS error in the browser console | The server did not allow your origin to read the response | Server CORS settings; works in Postman? |
| `ERR_CERT_…` | The HTTPS certificate is invalid, expired or for another domain | Certificate expiry and domain name |
| Cleartext HTTP not permitted (Android) | Plain `http://` is blocked | Use HTTPS, or allow cleartext only for development |
| `401` | Missing, invalid or expired credentials | The `Authorization` header; token expiry |
| `413 Payload Too Large` | The body (often an upload) exceeds the server's limit | Body size limits in NestJS/Multer or Nginx |
| `502` / `504` | The proxy could not reach your app, or the app was too slow | Is the app running and listening on the port the platform expects? App logs |

### A step-by-step debugging method

Work from the bottom layer up:

1. **Name:** does the name resolve? `dig +short api.example.com`
2. **Reachability:** can I reach the machine? `ping <ip>` (some servers block ping, so a failure here is not proof)
3. **Port:** is something listening and reachable? `nc -zv api.example.com 443`, and on the server `ss -tulpn`
4. **TLS:** is the certificate fine? `curl -v https://api.example.com` and read the TLS part
5. **HTTP:** does the endpoint answer correctly? `curl -i https://api.example.com/v1/health`
6. **Browser only:** does it fail only in the browser? Then check the console for CORS and the Network tab for the exact request and response.
7. **App:** read the server logs. A 500 always leaves a stack trace somewhere.

> **Tip:** Add a simple **health check** endpoint to every API, such as `GET /health` returning `{"status":"ok"}`. Hosting platforms, load balancers and monitoring tools use it to know whether your app is alive, and it gives you a quick first test when debugging.

## Chapter summary

- The **internet** is the global network; the **web** is pages and APIs fetched over it with HTTP.
- Data travels in **packets** that routers forward independently; **latency** is delay, **bandwidth** is capacity.
- An **IP address** identifies a computer; a **port** identifies a program on it. `localhost` means "this machine", and `0.0.0.0` means "listen on every interface".
- **TCP** is reliable and ordered; **UDP** is fast with no guarantees. HTTP/3 uses QUIC over UDP.
- Networking works in **layers**: application, transport, internet and link.
- **DNS** turns names into IP addresses through resolvers, root, TLD and authoritative servers, with caching controlled by TTL.
- A **URL** has a scheme, host, port, path, query and fragment. Always build query strings with URL tools so values are encoded correctly.
- **HTTP** is a stateless request–response protocol made of a method, URL, headers and body. Learn the main **methods** and **status codes**, and use them correctly.
- **HTTPS** is HTTP inside **TLS**: it provides confidentiality, integrity and server authentication using certificates from trusted CAs.
- **JSON** is the standard API format. Validate incoming data at runtime.
- A **REST API** names resources with nouns in URLs and uses HTTP methods as verbs. Every security rule must be enforced on the server.
- **Sessions** keep login state on the server behind a cookie; **JWTs** carry signed claims in the token itself.
- **CORS** is a browser rule that controls which origins may read a response. It does not affect mobile apps, Postman or servers.
- For live data, use **WebSockets** (or Socket.IO) while the app is open and **push notifications** when it is closed.
- **Caching** and **CDNs** make sites fast by reusing copies close to the user.
- Debug network problems layer by layer: DNS, reachability, port, TLS, HTTP, browser, app logs.

## Key terms

| Term | Simple meaning |
|---|---|
| Packet | A small piece of data with an address label |
| Router | A device that forwards packets between networks |
| IP address | The address of a device on a network |
| NAT | Sharing one public IP between many private devices |
| Port | A number that identifies a program on a computer |
| TCP / UDP | Reliable connection-based delivery / fast connectionless delivery |
| Latency / bandwidth | Delay / capacity |
| DNS | The system that turns domain names into IP addresses |
| TTL | How long a DNS answer may be cached |
| URL | A full address of a resource |
| Percent-encoding | Writing special characters in a URL as `%` + hex bytes |
| HTTP method | The action of a request: GET, POST, PUT, PATCH, DELETE |
| Status code | A three-digit result of a request: 2xx, 3xx, 4xx, 5xx |
| Header | A `Name: value` line of extra information about a message |
| Idempotent | Repeating the request has the same effect as sending it once |
| Stateless | Each request carries everything needed; the server remembers nothing between them |
| TLS / HTTPS | Encryption for network traffic / HTTP inside TLS |
| Certificate / CA | Proof that a public key belongs to a domain / the trusted signer of that proof |
| JSON | A simple text format for structured data |
| API / REST | A defined way for programs to talk / a style of HTTP API built on resources and methods |
| Cookie | Small data the browser stores and sends back automatically |
| JWT | A signed token containing claims about a user |
| Origin | Scheme + host + port |
| CORS | Browser rules for reading responses from other origins |
| WebSocket | A permanent two-way connection between client and server |
| CDN | Servers around the world that keep copies of content near users |

## Exercises

1. Find your private IP address with `hostname -I` and your public IP with `curl ifconfig.me`. Explain why they are different.
2. Run `dig +short google.com` and `dig google.com MX`. What do the two answers mean?
3. Run `traceroute google.com`. How many routers does your packet pass through? Where does the latency jump?
4. Break this URL into its six parts: `https://shop.example.com:8443/products/42?color=red&size=M#reviews`. Which part is never sent to the server?
5. Write TypeScript code that builds the URL `https://api.example.com/search` with the query `q = "blood O+ near Gujrat"` correctly encoded. Print the result.
6. Use `curl -v https://example.com` and identify, in the output: the DNS result, the TLS version, the request line, two request headers, the status code and two response headers.
7. Choose the correct status code: (a) a new user registered; (b) email already taken; (c) wrong password; (d) a normal user calls an admin-only route; (e) the database is down and an unhandled exception occurs; (f) a donor was deleted and nothing is returned.
8. Design REST endpoints (method + URL) for a pharmacy stock API: list pharmacies, get one pharmacy, update the stock of one medicine in one pharmacy, search medicines by name near a location.
9. Start a NestJS or Express server on port 3000. Call it from a page served on port 5173 and reproduce the CORS error. Then fix it with `enableCors`.
10. Your Flutter app works in the Android emulator with `http://10.0.2.2:3000` but fails on your real phone. List three possible causes and how to check each one.
11. Decode any JWT at a JWT debugger website. Which fields can you read? Why is this not a security problem, and what would be?
12. For a live bus-tracking app, compare short polling every 5 seconds with a WebSocket connection. Estimate the number of requests per hour for 1,000 users with polling.

## Interview questions

> **Interview:** What happens when you type a URL into a browser and press Enter?

The browser parses the URL and checks its cache. It resolves the domain to an IP address through DNS, opens a TCP connection (or QUIC for HTTP/3) to port 443, and performs a TLS handshake in which it verifies the server's certificate and agrees on encryption keys. It sends an HTTP GET request with headers and cookies. The server, possibly behind a CDN, load balancer and proxy, runs the application code, which may call other services and databases, and returns a response with a status code, headers and HTML. The browser parses the HTML into the DOM, downloads CSS, JavaScript, images and fonts, builds the layout, paints the page, and runs JavaScript to make it interactive.

> **Interview:** What is the difference between TCP and UDP?

TCP is connection-oriented: it sets up a connection with a three-way handshake and guarantees that data arrives complete, in order and without duplicates, by numbering, acknowledging and re-sending packets. UDP is connectionless and sends packets with no delivery or ordering guarantees, which makes it faster with lower latency. TCP is used for the web, APIs, file transfer and databases; UDP for DNS, voice and video calls, games and, through QUIC, HTTP/3.

> **Interview:** Explain the difference between PUT and PATCH, and what idempotency means.

PUT replaces the entire resource with the body sent; PATCH applies a partial update. An operation is idempotent if performing it many times has the same effect as performing it once. GET, PUT and DELETE are idempotent; POST is not, and PATCH is not guaranteed to be. Idempotency matters because clients retry requests after network failures; idempotent requests can be retried safely.

> **Interview:** What is the difference between 401 and 403?

401 Unauthorized means the request lacks valid authentication: the client must log in or provide a valid token. 403 Forbidden means the client is authenticated but does not have permission for the resource. Logging in again can fix a 401, not a 403.

> **Interview:** What is CORS and why does it exist?

CORS is a browser mechanism that lets a server declare which other origins (scheme, host and port) may read its responses. It relaxes the same-origin policy, which exists to stop a malicious website from using a user's logged-in cookies to read data from another site. For non-simple requests the browser sends a preflight OPTIONS request and checks the `Access-Control-Allow-*` response headers. CORS is enforced only by browsers, so it does not apply to mobile apps, servers or tools like curl.

> **Interview:** How does HTTPS work?

HTTPS is HTTP sent over a TLS-encrypted connection. During the TLS handshake the server presents a certificate signed by a trusted certificate authority, proving that its public key belongs to the domain. The client verifies it, and both sides use asymmetric cryptography to agree on a shared symmetric key, which then encrypts all traffic. This gives confidentiality, integrity and server authentication.

> **Interview:** What is the difference between sessions and JWTs for authentication?

With sessions, the server stores session data and the client holds only an opaque session ID, usually in an HttpOnly cookie. Revoking access is immediate, but the server needs shared session storage. With JWTs, the server issues a signed token containing claims; it can verify the token without a database lookup, which scales easily, but a token cannot be revoked easily before it expires, so access tokens are kept short-lived and paired with refresh tokens.

> **Interview:** How does DNS resolution work?

The client checks its local cache and hosts file, then asks a recursive resolver. If the resolver has no cached answer, it queries a root server, which refers it to the top-level domain's servers, which refer it to the domain's authoritative name servers. The authoritative server returns the record, such as an A record with an IPv4 address. The resolver and client cache the answer for its TTL.

> **Interview:** When would you choose WebSockets over REST?

When the server needs to push data to the client as soon as it changes, or when both sides exchange frequent small messages: chat, live location tracking, notifications inside an open app, multiplayer games and collaborative editing. REST is simpler and better for ordinary create, read, update and delete operations, caching and public APIs. Many systems combine REST for data and WebSockets for live events.
