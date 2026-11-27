const DEFAULT_BACKEND_PORT = "8080";
const DEFAULT_TUNNEL_BACKEND_URL = "https://1l64wt3k-8080.inc1.devtunnels.ms";
const FETCH_TIMEOUT_MS = 8000;
const STREAM_CONNECT_TIMEOUT_MS = 20000;

function normalizeBaseUrl(url) {
  return (url || "").trim().replace(/\/+$/, "");
}

function isLocalHostname(hostname) {
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1";
}

export function getDirectBackendUrl() {
  const envUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
  if (envUrl) return envUrl;
  const host = typeof window !== "undefined" ? window.location.hostname || "127.0.0.1" : "127.0.0.1";
  if (typeof window !== "undefined" && (window.location.protocol === "file:" || isLocalHostname(host))) {
    return `http://${isLocalHostname(host) ? host : "127.0.0.1"}:${DEFAULT_BACKEND_PORT}`;
  }
  return normalizeBaseUrl(DEFAULT_TUNNEL_BACKEND_URL);
}

export function resolveInitialApiBase() {
  if (typeof window === "undefined") return "";
  try {
    const params = new URLSearchParams(window.location.search);
    const apiOverride = params.get("api");
    if (apiOverride) {
      if (apiOverride === "same") return "";
      if (apiOverride === "local") return `http://127.0.0.1:${DEFAULT_BACKEND_PORT}`;
      if (apiOverride === "tunnel") return normalizeBaseUrl(DEFAULT_TUNNEL_BACKEND_URL);
      return normalizeBaseUrl(apiOverride);
    }
  } catch {
    // Ignore URLSearchParams errors on non-standard URLs.
  }

  const envUrl = normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
  if (envUrl) return envUrl;

  // In Vite dev (with /api proxy) or same-origin hosting, relative '' works first;
  // apiFetch automatically falls back to direct backend URL if needed.
  return "";
}

let apiBaseUrl = resolveInitialApiBase();

async function fetchWithTimeout(url, options, timeoutMs) {
  const controller = new AbortController();
  const externalSignal = options?.signal;
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener("abort", () => controller.abort(), { once: true });
    }
  }

  const timerId = window.setTimeout(() => controller.abort(), timeoutMs || FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...(options || {}), signal: controller.signal });
  } finally {
    window.clearTimeout(timerId);
  }
}

export async function apiFetch(path, options = {}, config = {}) {
  const retries = typeof config.retries === "number" ? config.retries : 1;
  const timeoutMs = typeof config.timeoutMs === "number" ? config.timeoutMs : FETCH_TIMEOUT_MS;
  let lastErr = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetchWithTimeout(apiBaseUrl + path, options, timeoutMs);
      if (
        (res.status === 404 || res.status === 502 || res.status === 503) &&
        apiBaseUrl === "" &&
        typeof window !== "undefined" &&
        window.location.port !== DEFAULT_BACKEND_PORT &&
        !path.startsWith("/api/sessions/")
      ) {
        apiBaseUrl = getDirectBackendUrl();
        return await fetchWithTimeout(apiBaseUrl + path, options, timeoutMs);
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt === 0 && apiBaseUrl === "" && typeof window !== "undefined") {
        apiBaseUrl = getDirectBackendUrl();
      }
    }
  }

  throw lastErr || new Error("Network request failed");
}

export async function fetchHealth() {
  const res = await apiFetch("/api/health", {}, { retries: 1, timeoutMs: FETCH_TIMEOUT_MS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchModels() {
  const res = await apiFetch("/api/models", {}, { retries: 1, timeoutMs: FETCH_TIMEOUT_MS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchSessions() {
  const res = await apiFetch("/api/sessions", {}, { retries: 1, timeoutMs: FETCH_TIMEOUT_MS });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fetchSessionMessages(sessionId) {
  const res = await apiFetch(
    `/api/sessions/${encodeURIComponent(sessionId)}/messages`,
    {},
    { retries: 1, timeoutMs: FETCH_TIMEOUT_MS }
  );
  if (res.status === 404) return { notFound: true, messages: [] };
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return { notFound: false, ...data };
}

export async function deleteSessionById(sessionId) {
  const res = await apiFetch(
    `/api/sessions/${encodeURIComponent(sessionId)}`,
    { method: "DELETE" },
    { retries: 0, timeoutMs: FETCH_TIMEOUT_MS }
  );
  if (!res.ok && res.status !== 404) throw new Error(`HTTP ${res.status}`);
  return res.ok;
}

export async function streamChat(payload, { onMeta, onDelta, onDone, signal } = {}) {
  const res = await apiFetch(
    "/api/chat/stream",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    },
    { retries: 1, timeoutMs: STREAM_CONNECT_TIMEOUT_MS }
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  if (!res.body || typeof res.body.getReader !== "function") {
    const fallbackRes = await apiFetch(
      "/api/chat",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal,
      },
      { retries: 1, timeoutMs: STREAM_CONNECT_TIMEOUT_MS }
    );
    if (!fallbackRes.ok) throw new Error(`HTTP ${fallbackRes.status}`);
    const data = await fallbackRes.json();
    onMeta?.(data);
    onDone?.(data);
    return data;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let donePayload = null;

  const processLine = (rawLine) => {
    const line = rawLine.trim();
    if (!line) return;
    try {
      const evt = JSON.parse(line);
      if (evt.type === "meta") {
        onMeta?.(evt);
      } else if (evt.type === "delta") {
        onDelta?.(evt);
      } else if (evt.type === "done") {
        donePayload = evt;
        onDone?.(evt);
      }
    } catch (err) {
      console.warn("Skipping malformed stream line:", err);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      processLine(line);
    }
  }

  if (buffer.trim()) {
    processLine(buffer);
  }

  return donePayload;
}
