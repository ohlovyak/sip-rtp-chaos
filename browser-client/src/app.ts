import {
  initSip,
  startSip,
  registerSip,
  stopSip,
  makeCall,
  answerCall,
  rejectCall,
  hangup,
  isRegistered,
  type SipConfig,
  type CallState,
} from "./sip";
import type { Invitation } from "sip.js";
import type { Session } from "sip.js";

const DEFAULT_WS = "wss://your-sip-server.example.com:8089/ws";
const DEFAULT_USER = "1001";
const DEFAULT_PASS = "secret";

let currentSession: Session | null = null;
let pendingInvitation: Invitation | null = null;

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Element #${id} not found`);
  return el as T;
}

export function renderClient(root: HTMLElement): void {
  root.innerHTML = `
    <div class="app">
      <header>
        <h1>SIP Client</h1>
        <p class="subtitle">Browser client — connect to your SIP server (WebSocket)</p>
      </header>

      <section class="config card">
        <h2>Server &amp; account</h2>
        <p>
          <label>WebSocket URL</label>
          <input id="wsUrl" type="text" value="${DEFAULT_WS}" placeholder="wss://host:port/ws" />
        </p>
        <p>
          <label>Username</label>
          <input id="username" type="text" value="${DEFAULT_USER}" />
        </p>
        <p>
          <label>Password</label>
          <input id="password" type="password" value="${DEFAULT_PASS}" />
        </p>
        <p>
          <button id="btnRegister" type="button">Register</button>
          <button id="btnUnregister" type="button" disabled>Unregister</button>
        </p>
        <p id="regStatus" class="status" aria-live="polite"></p>
      </section>

      <section class="call card">
        <h2>Call</h2>
        <p>
          <label>Destination (SIP URI)</label>
          <input id="targetUri" type="text" placeholder="sip:1002@domain" />
        </p>
        <p>
          <button id="btnCall" type="button" disabled>Call</button>
          <button id="btnHangup" type="button" disabled>Hang up</button>
        </p>
        <p id="callStatus" class="status" aria-live="polite"></p>
      </section>

      <section id="incomingSection" class="incoming card" hidden>
        <h2>Incoming call</h2>
        <p id="incomingFrom"></p>
        <p>
          <button id="btnAnswer" type="button">Answer</button>
          <button id="btnReject" type="button">Reject</button>
        </p>
      </section>
    </div>
  `;

  const wsUrl = getEl<HTMLInputElement>("wsUrl");
  const username = getEl<HTMLInputElement>("username");
  const password = getEl<HTMLInputElement>("password");
  const btnRegister = getEl<HTMLButtonElement>("btnRegister");
  const btnUnregister = getEl<HTMLButtonElement>("btnUnregister");
  const regStatus = getEl<HTMLParagraphElement>("regStatus");
  const targetUri = getEl<HTMLInputElement>("targetUri");
  const btnCall = getEl<HTMLButtonElement>("btnCall");
  const btnHangup = getEl<HTMLButtonElement>("btnHangup");
  const callStatus = getEl<HTMLParagraphElement>("callStatus");
  const incomingSection = getEl<HTMLElement>("incomingSection");
  const incomingFrom = getEl<HTMLParagraphElement>("incomingFrom");
  const btnAnswer = getEl<HTMLButtonElement>("btnAnswer");
  const btnReject = getEl<HTMLButtonElement>("btnReject");

  function setRegStatus(msg: string, isError = false): void {
    regStatus.textContent = msg;
    regStatus.className = "status " + (isError ? "error" : "");
  }

  function setCallStatus(msg: string, isError = false): void {
    callStatus.textContent = msg;
    callStatus.className = "status " + (isError ? "error" : "");
  }

  function updateCallButtons(state: CallState): void {
    const registered = isRegistered();
    btnCall.disabled = !registered || state !== "idle";
    btnHangup.disabled = state !== "connecting" && state !== "connected";
  }

  function showIncoming(invitation: Invitation, from: string): void {
    pendingInvitation = invitation;
    incomingFrom.textContent = `From: ${from}`;
    incomingSection.hidden = false;
  }

  function hideIncoming(): void {
    pendingInvitation = null;
    incomingSection.hidden = true;
  }

  const config = (): SipConfig => ({
    server: wsUrl.value.trim(),
    username: username.value.trim(),
    password: password.value.trim(),
  });

  initSip(config(), {
    onRegistered: () => {
      setRegStatus("Registered.");
      btnRegister.disabled = true;
      btnUnregister.disabled = false;
      updateCallButtons("idle");
    },
    onUnregistered: (reason) => {
      setRegStatus(reason ? `Unregistered: ${reason}` : "Unregistered.");
      btnRegister.disabled = false;
      btnUnregister.disabled = true;
      updateCallButtons("idle");
    },
    onCallState: (state, session) => {
      if (state === "connected" || state === "connecting") {
        currentSession = session ?? null;
      } else {
        currentSession = null;
      }
      setCallStatus(
        state === "idle" ? "" : state === "connected" ? "Call connected." : state === "connecting" ? "Connecting…" : state === "ended" ? "Call ended." : "Error."
      );
      updateCallButtons(state);
    },
    onIncomingCall: (invitation) => {
      const from = invitation.remoteIdentity?.uri?.toString() ?? "Unknown";
      showIncoming(invitation, from);
    },
  });

  btnRegister.addEventListener("click", async () => {
    setRegStatus("Connecting…");
    try {
      await startSip();
      await registerSip();
    } catch (e) {
      setRegStatus("Failed: " + (e instanceof Error ? e.message : String(e)), true);
    }
  });

  btnUnregister.addEventListener("click", async () => {
    try {
      await stopSip();
      setRegStatus("Disconnected.");
      btnRegister.disabled = false;
      btnUnregister.disabled = true;
      updateCallButtons("idle");
    } catch (e) {
      setRegStatus("Error: " + (e instanceof Error ? e.message : String(e)), true);
    }
  });

  btnCall.addEventListener("click", async () => {
    const uri = targetUri.value.trim();
    if (!uri) {
      setCallStatus("Enter a SIP URI (e.g. sip:1002@domain).", true);
      return;
    }
    setCallStatus("Calling…");
    try {
      await makeCall(uri);
    } catch (e) {
      setCallStatus("Call failed: " + (e instanceof Error ? e.message : String(e)), true);
      updateCallButtons("ended");
    }
  });

  btnHangup.addEventListener("click", async () => {
    if (currentSession) {
      try {
        await hangup(currentSession);
      } catch {
        // ignore
      }
      currentSession = null;
      setCallStatus("Call ended.");
      updateCallButtons("ended");
    }
  });

  btnAnswer.addEventListener("click", async () => {
    if (!pendingInvitation) return;
    const inv = pendingInvitation;
    hideIncoming();
    try {
      await answerCall(inv);
      currentSession = inv;
      setCallStatus("Call connected.");
      updateCallButtons("connected");
    } catch (e) {
      setCallStatus("Answer failed: " + (e instanceof Error ? e.message : String(e)), true);
    }
  });

  btnReject.addEventListener("click", () => {
    if (pendingInvitation) {
      rejectCall(pendingInvitation);
      hideIncoming();
    }
  });
}
