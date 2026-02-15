# SIP Client/Server (Browser + Java PJSUA2)

A **SIP client/server** setup that runs in the **browser** (SIP.js) and on the **server** (Java with **PJSUA2**). Both connect to a SIP registrar (e.g. Asterisk or FreeSWITCH) that supports **SIP over WebSocket** for the browser.

## Architecture

```
┌─────────────────┐     WSS (SIP + WebRTC)      ┌──────────────────────┐
│  Browser client │ ◄──────────────────────────► │  SIP server           │
│  (SIP.js)       │     wss://host:8089/ws      │  (Asterisk/FreeSWITCH)│
└─────────────────┘                              │  + WebSocket transport│
                                                 └───────────┬──────────┘
                                                             │ SIP (UDP/TCP)
┌─────────────────┐     SIP (UDP/TCP)            ┌───────────▼──────────┐
│  Java server    │ ◄──────────────────────────► │  Same SIP server     │
│  (PJSUA2)       │     register + calls        │  (registrar, proxy)  │
└─────────────────┘                              └──────────────────────┘
```

- **Browser**: [SIP.js](https://sipjs.com/) — SIP over WebSocket (RFC 7118) + WebRTC for media. Runs in the browser; no plugins.
- **Java server**: [PJSUA2](https://docs.pjsip.org/en/latest/pjsua2/) — PJSIP Java bindings. Registers and handles calls over standard SIP (UDP/TCP).
- **SIP server**: Asterisk or FreeSWITCH with WebSocket support. Browsers connect via WSS; the Java server connects via UDP/TCP. Both register as SIP endpoints and can call each other.

## Repo layout

| Path | Description |
|------|--------------|
| `browser-client/` | Vite + TypeScript + SIP.js app. Register, make/receive calls from the browser. |
| `sip-server/` | Java (Gradle) app using PJSUA2. Registers with the SIP server and handles calls. |
| `config/` | Sample config for Asterisk (WebSocket, SIP endpoints). |

## Quick start

### 1. SIP server (Asterisk) with WebSocket

You need a SIP server that:

- Listens for **SIP over WebSocket** (for the browser), e.g. `wss://your-host:8089/ws`
- Listens for **normal SIP** (UDP/TCP) for the Java server

Example for **Asterisk**:

- Enable HTTP/WebSocket: load `res_http_websocket.so` and configure `http.conf` / `pjsip.conf` (or the older `chan_sip` + a WebSocket module if you use one).
- Create two endpoints: one for the browser (transport WS) and one for the Java server (UDP).

See `config/asterisk-websocket.conf.example` for a minimal PJSIP/WebSocket example.

### 2. Browser client

```bash
cd browser-client
npm install
npm run dev
```

Open http://localhost:5173. Set:

- **WebSocket URL**: `wss://<your-asterisk-host>:8089/ws` (or your WSS URL)
- **Username** / **Password**: a SIP extension configured on Asterisk

Then click **Register**, then **Call** with a destination like `sip:1002@<domain>`.

### 3. Java server (PJSUA2)

First build PJSUA2 from [pjproject](https://github.com/pjsip/pjproject) and copy the Java JAR + native library into `sip-server/native/java/` (see `sip-server/README.md`).

Then:

```bash
cd sip-server
./gradlew run \
  -Dsip.registrar=sip:<asterisk-ip> \
  -Dsip.idUri=sip:server@<asterisk-ip> \
  -Dsip.user=server \
  -Dsip.password=secret
```

Use the same Asterisk (or FreeSWITCH) as for the browser. You can then call the Java server extension from the browser and vice versa.

## Requirements

- **Browser client**: Node 18+, npm. Modern browser with WebRTC.
- **Java server**: JDK 17+. PJSUA2 built from pjproject (see `sip-server/README.md`).
- **SIP server**: Asterisk or FreeSWITCH with WebSocket support for SIP (e.g. Asterisk res_http_websocket + PJSIP).

## License

Use and adapt as needed. SIP.js, PJSIP/pjproject, and Asterisk/FreeSWITCH have their own licenses.
