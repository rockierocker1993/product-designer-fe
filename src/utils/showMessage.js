const DEFAULT_DURATION = 5000;
const MAX_TIMEOUT = 2147483647;
const TYPES = new Set(["warning", "info", "error"]);
const listeners = new Set();
const timers = new Map();
let messages = [];
let nextId = 0;

const notify = () => listeners.forEach((listener) => listener());

export function dismissMessage(id) {
  const timer = timers.get(id);
  if (timer !== undefined) {
    clearTimeout(timer);
    timers.delete(id);
  }
  const remaining = messages.filter((message) => message.id !== id);
  if (remaining.length === messages.length) return;
  messages = remaining;
  notify();
}

export function showMessage(type, text, { duration = DEFAULT_DURATION } = {}) {
  if (!TYPES.has(type)) throw new TypeError(`Unsupported message type: ${type}`);
  if (typeof text !== "string" || !text.trim()) {
    throw new TypeError("Message text must be a non-empty string.");
  }
  if (!Number.isFinite(duration) || duration < 0 || duration > MAX_TIMEOUT) {
    throw new RangeError(`Message duration must be between 0 and ${MAX_TIMEOUT} milliseconds.`);
  }

  const id = ++nextId;
  messages = [...messages, { id, type, text, duration, createdAt: Date.now() }];
  if (duration > 0) timers.set(id, setTimeout(() => dismissMessage(id), duration));
  notify();
  return id;
}

showMessage.warning = (text, options) => showMessage("warning", text, options);
showMessage.info = (text, options) => showMessage("info", text, options);
showMessage.error = (text, options) => showMessage("error", text, options);
showMessage.dismiss = dismissMessage;

export function subscribeToMessages(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getMessages = () => messages;
