/**
 * SIP.js wrapper: UserAgent, registration, and outgoing/incoming calls.
 * Connects to a SIP server over WebSocket (WSS). Configure server URL in app.
 */
import {
  UserAgent,
  Registerer,
  Inviter,
  Invitation,
  SessionState,
  Session,
  type UserAgentOptions,
  type RegistererRegisterOptions,
  type InviterInviteOptions,
} from "sip.js";

export type SipConfig = {
  server: string;
  username: string;
  password: string;
  displayName?: string;
};

export type CallState = "idle" | "connecting" | "connected" | "ended" | "error";

export type SipCallbacks = {
  onRegistered?: () => void;
  onUnregistered?: (reason?: string) => void;
  onCallState?: (state: CallState, session?: Session) => void;
  onIncomingCall?: (invitation: Invitation) => void;
};

let userAgent: UserAgent | null = null;
let registerer: Registerer | null = null;
let callbacks: SipCallbacks = {};

function getUri(config: SipConfig): string {
  const domain = new URL(config.server).hostname;
  return `sip:${config.username}@${domain}`;
}

export function initSip(config: SipConfig, cb: SipCallbacks): void {
  callbacks = cb;

  const uri = getUri(config);
  const options: UserAgentOptions = {
    uri: UserAgent.makeURI(uri) ?? undefined,
    authorizationUsername: config.username,
    authorizationPassword: config.password,
    displayName: config.displayName ?? config.username,
    transportOptions: {
      server: config.server,
    },
    delegate: {
      onInvite: (invitation: Invitation) => {
        callbacks.onIncomingCall?.(invitation);
      },
    },
  };

  userAgent = new UserAgent(options);
  registerer = new Registerer(userAgent);

  registerer.stateChange.addListener((state) => {
    if (state === "Registered") {
      callbacks.onRegistered?.();
    } else if (state === "Unregistered") {
      callbacks.onUnregistered?.();
    }
  });
}

export async function startSip(): Promise<void> {
  if (!userAgent) throw new Error("SIP not initialized");
  await userAgent.start();
}

export async function registerSip(options?: RegistererRegisterOptions): Promise<void> {
  if (!registerer) throw new Error("SIP not initialized");
  await registerer.register(options);
}

export async function unregisterSip(): Promise<void> {
  if (!registerer) throw new Error("SIP not initialized");
  await registerer.unregister();
}

export async function stopSip(): Promise<void> {
  if (registerer) {
    await registerer.unregister().catch(() => {});
    registerer = null;
  }
  if (userAgent) {
    userAgent.stop();
    userAgent = null;
  }
}

export async function makeCall(targetUri: string): Promise<Session | null> {
  if (!userAgent) throw new Error("SIP not initialized");

  const target = UserAgent.makeURI(targetUri);
  if (!target) throw new Error("Invalid target URI");

  const inviter = new Inviter(userAgent, target, {} as InviterInviteOptions);
  callbacks.onCallState?.("connecting", inviter);

  inviter.stateChange.addListener((state: SessionState) => {
    if (state === "Establishing") {
      callbacks.onCallState?.("connecting", inviter);
    } else if (state === "Established") {
      callbacks.onCallState?.("connected", inviter);
    } else if (state === "Terminated") {
      callbacks.onCallState?.("ended", inviter);
    }
  });

  try {
    await inviter.invite();
    return inviter;
  } catch (e) {
    callbacks.onCallState?.("error", inviter);
    throw e;
  }
}

export function answerCall(invitation: Invitation): Promise<void> {
  return invitation.accept();
}

export function rejectCall(invitation: Invitation): void {
  invitation.reject();
}

export function hangup(session: Session): Promise<void> {
  return session.bye().then(() => undefined);
}

export function isRegistered(): boolean {
  return registerer?.state === "Registered";
}
