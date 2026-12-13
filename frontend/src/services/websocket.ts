import type { ChatContextResponse } from "../interface";
import type { EvalScore } from "../types/types";

const protocol = window.location.protocol === "https:" ? "wss" : "ws";
export const WS_BASE_URL = (import.meta.env.VITE_WS_URL || `${protocol}://${window.location.host}`).replace(/\/$/, "");
const MAX_RECONNECT_ATTEMPTS = 3;

export type ChatStream = { close: () => void };
export type ChatStreamMessages = {
  connectionFailed: string;
  connectionTimedOut: string;
  answerTimedOut: string;
  invalidResponse: string;
  answerMissing: string;
  queryFailed: string;
  reconnecting: (attempt: number, max: number) => string;
  connectionLost: string;
};

const ENGLISH_MESSAGES: ChatStreamMessages = {
  connectionFailed: "Could not connect to chat. Check the WebSocket address.",
  connectionTimedOut: "Connection timed out. Please try again.",
  answerTimedOut: "The answer timed out. Please try again.",
  invalidResponse: "The server sent an invalid response. Please try again.",
  answerMissing: "The server returned no answer.",
  queryFailed: "The query failed. Please try again.",
  reconnecting: (attempt, max) => `Reconnecting (${attempt}/${max})…`,
  connectionLost: "Connection lost before the answer arrived. Please try again.",
};

export type ChatResult = {
  answer: string;
  conversation_id?: number;
  context?: ChatContextResponse[];
  evaluation?: EvalScore;
  notices?: string[];
  degraded?: string[];
};

/** Retry connection setup only: resending an accepted query can bill the user twice. */
export const generateChatStream = (
  query: string,
  username: string,
  onStatus: (message: string) => void,
  onResult: (data: ChatResult) => void,
  onError: (message: string) => void,
  config?: Record<string, unknown>,
  keys?: Record<string, unknown>,
  locale = "en",
  messages: Partial<ChatStreamMessages> = {},
): ChatStream => {
  const copy: ChatStreamMessages = {
    connectionFailed: messages.connectionFailed ?? ENGLISH_MESSAGES.connectionFailed,
    connectionTimedOut: messages.connectionTimedOut ?? ENGLISH_MESSAGES.connectionTimedOut,
    answerTimedOut: messages.answerTimedOut ?? ENGLISH_MESSAGES.answerTimedOut,
    invalidResponse: messages.invalidResponse ?? ENGLISH_MESSAGES.invalidResponse,
    answerMissing: messages.answerMissing ?? ENGLISH_MESSAGES.answerMissing,
    queryFailed: messages.queryFailed ?? ENGLISH_MESSAGES.queryFailed,
    reconnecting: messages.reconnecting ?? ENGLISH_MESSAGES.reconnecting,
    connectionLost: messages.connectionLost ?? ENGLISH_MESSAGES.connectionLost,
  };
  let attempt = 0;
  let stopped = false;
  let sent = false;
  let socket: WebSocket | undefined;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let connectionTimer: ReturnType<typeof setTimeout> | undefined;

  const close = () => {
    stopped = true;
    clearTimeout(retryTimer);
    clearTimeout(connectionTimer);
    socket?.close(1000);
  };
  const fail = (message: string) => {
    if (stopped) return;
    close();
    onError(message);
  };
  const connect = () => {
    if (stopped) return;
    try {
      socket = new WebSocket(`${WS_BASE_URL}/ws/query/stream/`);
    } catch {
      fail(copy.connectionFailed);
      return;
    }
    const ws = socket;
    connectionTimer = setTimeout(() => fail(copy.connectionTimedOut), 15_000);
    ws.onopen = () => {
      if (stopped) { ws.close(1000); return; }
      clearTimeout(connectionTimer);
      connectionTimer = setTimeout(() => fail(copy.answerTimedOut), 330_000);
      const payload: Record<string, unknown> = { USER: username, QUERY: query, LOCALE: locale };
      if (config) payload.CONFIG = config;
      if (keys && Object.keys(keys).length) payload.KEYS = keys;
      ws.send(JSON.stringify(payload));
      sent = true;
    };
    ws.onmessage = (event) => {
      if (stopped) return;
      let message;
      try { message = JSON.parse(event.data); }
      catch { fail(copy.invalidResponse); return; }
      if (!message || typeof message !== "object") {
        fail(copy.invalidResponse); return;
      }
      if (message.stage === "result") {
        if (typeof message.answer !== "string") { fail(copy.answerMissing); return; }
        close();
        onResult(message);
      } else if (message.stage === "error") {
        fail(message.message || copy.queryFailed);
      } else if (typeof message.message === "string") {
        onStatus(message.message);
      }
    };
    ws.onerror = () => { /* onclose handles connection failure */ };
    ws.onclose = () => {
      clearTimeout(connectionTimer);
      if (stopped) return;
      if (!sent && attempt < MAX_RECONNECT_ATTEMPTS) {
        attempt += 1;
        onStatus(copy.reconnecting(attempt, MAX_RECONNECT_ATTEMPTS));
        retryTimer = setTimeout(connect, 1000 * 2 ** (attempt - 1));
      } else {
        fail(copy.connectionLost);
      }
    };
  };
  connect();
  return { close };
};
