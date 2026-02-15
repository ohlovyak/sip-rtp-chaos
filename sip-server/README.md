# SIP Server (Java + PJSUA2)

Java SIP server using **PJSUA2** (PJSIP Java bindings). It registers with a SIP registrar (e.g. Asterisk or FreeSWITCH) and handles incoming/outgoing calls.

## Prerequisites

- **JDK 17+**
- **PJSUA2** built from [pjproject](https://github.com/pjsip/pjproject) (Java SWIG bindings + native library)

## Building PJSUA2 (Java)

1. Clone and build pjproject:

   ```bash
   git clone https://github.com/pjsip/pjproject.git
   cd pjproject
   ./configure CFLAGS="-fPIC"
   make dep && make
   ```

2. Build the Java SWIG module:

   ```bash
   cd pjsip-apps/src/swig/java
   make
   make install
   ```

3. Copy the built artifacts into this project:

   - From `pjsip-apps/src/swig/java` you get:
     - `java/pjsua2.jar`
     - `java/libpjsua2.so` (Linux), `java/libpjsua2.jnilib` (macOS), or `java/pjsua2.dll` (Windows)
   - Create `sip-server/native/java/` and copy:
     - `pjsua2.jar` → `sip-server/native/java/pjsua2.jar`
     - The native library → `sip-server/native/java/`

   Example (from pjproject repo root):

   ```bash
   SRC=pjsip-apps/src/swig/java
   DST=/path/to/sip-client-multichannel/sip-server/native/java
   mkdir -p "$DST"
   cp "$SRC/java/pjsua2.jar" "$DST/"
   cp "$SRC/java"/libpjsua2.* "$DST/" 2>/dev/null || cp "$SRC/java"/pjsua2.dll "$DST/" 2>/dev/null || true
   ```

   Or set the path when building:

   ```bash
   ./gradlew run -Ppjsua2Dir=/path/to/pjproject/pjsip-apps/src/swig/java
   ```

## Build and run

From `sip-server/` (with `native/java/` populated):

If you don't have a Gradle wrapper JAR yet, generate it once (requires [Gradle](https://gradle.org) installed):

```bash
gradle wrapper
```

Then:

```bash
./gradlew run
```

Or use your installed Gradle: `gradle run`.

Or with custom SIP settings:

```bash
./gradlew run --args="" \
  -Dsip.registrar=sip:192.168.1.10 \
  -Dsip.idUri=sip:server@192.168.1.10 \
  -Dsip.user=server \
  -Dsip.password=secret
```

System properties:

| Property        | Default                   | Description           |
|----------------|---------------------------|-----------------------|
| `sip.registrar`| `sip:asterisk.local`      | Registrar URI         |
| `sip.idUri`    | `sip:server@asterisk.local` | Account AOR        |
| `sip.user`     | `server`                  | Auth username         |
| `sip.password` | `secret`                  | Auth password         |

## Architecture

- This server runs as a **SIP User Agent** (UA). It registers with a SIP registrar (Asterisk/FreeSWITCH).
- **Browser clients** connect to the same registrar via **WebSocket** (WSS); the registrar must support SIP over WebSocket (e.g. Asterisk `res_http_websocket`, FreeSWITCH `mod_sofia`).
- Both the Java server and the browser client register as different extensions; they can call each other through the same SIP server.

See the project root **README.md** for the full architecture and Asterisk/FreeSWITCH WebSocket setup.
