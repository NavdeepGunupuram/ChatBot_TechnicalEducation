import { useState, useRef, useEffect, useCallback, useId } from "react";
import { useLocation, useOutletContext } from "react-router-dom";
import {
  Send,
  Bot,
  Sparkles,
  Globe,
  Plus,
  RefreshCw,
  Copy,
  Check,
  Code2,
  BookOpen,
  MessageSquare,
  Trash2,
  PanelLeftOpen,
  PanelLeftClose,
  Cpu,
  Layers,
  Search,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { supportedLanguages, suggestedPrompts, currentUser } from "../data/mockData";
import { useCourses } from "../context/CourseContext";
import {
  fetchHealth,
  fetchModels,
  fetchSessions,
  fetchSessionMessages,
  deleteSessionById,
  streamChat,
} from "../services/kaizenApi";

const SESSION_STORAGE_KEY = "kaizen_session_id";
const SESSIONS_LIST_KEY = "kaizen_sessions_list";
const PROVIDER_STORAGE_KEY = "kaizen_provider";
const MODEL_STORAGE_KEY = "kaizen_model";

let messageSeq = 100;
const createMsgId = (prefix) => `${prefix}-${Date.now()}-${++messageSeq}`;

function loadStorageItem(key, fallback = "") {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveStorageItem(key, value) {
  try {
    if (value) {
      window.localStorage.setItem(key, value);
    } else {
      window.localStorage.removeItem(key);
    }
  } catch (err) {
    console.warn("Unable to access localStorage:", err);
  }
}

function loadCachedSessionList() {
  try {
    const raw = window.localStorage.getItem(SESSIONS_LIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveCachedSessionList(items) {
  try {
    window.localStorage.setItem(SESSIONS_LIST_KEY, JSON.stringify(items.slice(0, 25)));
  } catch {
    // ignore storage quota errors
  }
}

function formatSessionTime(raw) {
  if (!raw) return "";
  let ms = typeof raw === "number" ? raw : NaN;
  if (Number.isNaN(ms) && typeof raw === "string") {
    const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
    ms = Date.parse(normalized);
  }
  if (Number.isNaN(ms)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ms) / 60000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  return `${diffDay}d ago`;
}

function splitContentSegments(text) {
  if (!text) return [];
  const segments = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      const prose = text.slice(lastIdx, match.index).trim();
      if (prose) segments.push({ type: "text", content: prose });
    }
    segments.push({
      type: "code",
      lang: match[1] || "code",
      content: match[2].trimEnd(),
    });
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < text.length) {
    const tail = text.slice(lastIdx).trim();
    if (tail) segments.push({ type: "text", content: tail });
  }
  return segments;
}

function renderInlineFormatting(line) {
  // Render **bold** and `inline code` safely as React elements without dangerouslySetInnerHTML
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-semibold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={i}
          className="font-mono text-[12px] px-1.5 py-0.5 rounded bg-slate-800/90 text-blue-300 border border-slate-700/70"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return tok;
  });
}

function FormattedProse({ text }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2.5 text-[14px] leading-relaxed text-slate-200">
      {blocks.map((block, bIdx) => {
        const lines = block.split("\n").filter((l) => l.trim() !== "");
        const isBulletList =
          lines.length > 0 && lines.every((l) => /^\s*[-*•]\s+/.test(l));
        const isNumberList =
          lines.length > 0 && lines.every((l) => /^\s*\d+[.)]\s+/.test(l));

        if (isBulletList) {
          return (
            <ul key={bIdx} className="list-disc pl-5 space-y-1">
              {lines.map((l, lIdx) => (
                <li key={lIdx}>
                  {renderInlineFormatting(l.replace(/^\s*[-*•]\s+/, ""))}
                </li>
              ))}
            </ul>
          );
        }

        if (isNumberList) {
          return (
            <ol key={bIdx} className="list-decimal pl-5 space-y-1">
              {lines.map((l, lIdx) => (
                <li key={lIdx}>
                  {renderInlineFormatting(l.replace(/^\s*\d+[.)]\s+/, ""))}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={bIdx} className="whitespace-pre-wrap">
            {lines.map((l, lIdx) => (
              <span key={lIdx}>
                {lIdx > 0 && <br />}
                {renderInlineFormatting(l)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

export default function Chat() {
  const outletContext = useOutletContext();
  const location = useLocation();
  const selectedLang = outletContext?.selectedLang || "te";

  const {
    courses,
    activeCourseId,
    setActiveCourseId,
    activeConceptId,
    setActiveConceptId,
    buildModelCourseContext,
    buildWebsiteContext,
  } = useCourses();

  const providerSelectId = useId();
  const modelSelectId = useId();
  const courseSelectId = useId();
  const conceptSelectId = useId();
  const langSelectId = useId();
  const chatInputId = useId();

  const [chatLangOverride, setChatLangOverride] = useState(null);
  const chatLang = chatLangOverride || selectedLang;
  const [provider, setProvider] = useState(() => {
    const saved = loadStorageItem(PROVIDER_STORAGE_KEY, "auto");
    return ["auto", "ollama", "inception"].includes(saved) ? saved : "auto";
  });
  const [selectedModel, setSelectedModel] = useState(() => loadStorageItem(MODEL_STORAGE_KEY, ""));
  const [modelCatalog, setModelCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(false);
  const [healthStatus, setHealthStatus] = useState({ state: "connecting", text: "connecting…" });
  const [isRefreshingModels, setIsRefreshingModels] = useState(false);

  const [currentSessionId, setCurrentSessionId] = useState(() =>
    loadStorageItem(SESSION_STORAGE_KEY, "") || null
  );
  const [sessionsList, setSessionsList] = useState(() => loadCachedSessionList());
  const [historyOpen, setHistoryOpen] = useState(false);
  const [desktopHistoryOpen, setDesktopHistoryOpen] = useState(false);
  const [sessionSearch, setSessionSearch] = useState("");

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(() => location.state?.starterPrompt || "");
  const [isSending, setIsSending] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const isSendingRef = useRef(false);

  useEffect(() => {
    const navState = location.state;
    if (!navState) return;
    if (navState.courseId !== undefined) {
      setActiveCourseId(navState.courseId);
    }
    if (navState.conceptId !== undefined) {
      setActiveConceptId(navState.conceptId);
    }
    if (navState.starterPrompt) {
      window.setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [location.state, setActiveCourseId, setActiveConceptId]);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending, scrollToBottom]);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(el.scrollHeight, 144);
    el.style.height = `${next}px`;
    el.style.overflowY = el.scrollHeight > 144 ? "auto" : "hidden";
  }, []);

  useEffect(() => {
    resizeTextarea();
  }, [input, resizeTextarea]);

  const upsertSessionEntry = useCallback((sessionId, titleText) => {
    if (!sessionId) return;
    setSessionsList((prev) => {
      const existing = prev.find((s) => s.id === sessionId);
      const rest = prev.filter((s) => s.id !== sessionId);
      const cleanTitle =
        (titleText || "").trim().slice(0, 52) ||
        (existing?.title && existing.title !== "New conversation"
          ? existing.title
          : "Conversation");
      const entry = {
        id: sessionId,
        title:
          existing?.title && existing.title !== "New conversation"
            ? existing.title
            : cleanTitle,
        updatedAt: Date.now(),
      };
      const next = [entry, ...rest];
      saveCachedSessionList(next);
      return next;
    });
  }, []);

  const removeSessionEntry = useCallback((sessionId) => {
    setSessionsList((prev) => {
      const next = prev.filter((s) => s.id !== sessionId);
      saveCachedSessionList(next);
      return next;
    });
  }, []);

  const persistSessionId = useCallback((sessionId) => {
    setCurrentSessionId(sessionId);
    saveStorageItem(SESSION_STORAGE_KEY, sessionId || "");
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      const ollamaCount = Array.isArray(data.ollama_models) ? data.ollama_models.length : 0;
      const ollamaPart = data.ollama_available ? `Ollama (${ollamaCount})` : "Ollama off";
      const inceptionPart = data.inception_configured ? "Inception ready" : "Inception off";
      setHealthStatus({ state: "online", text: `${ollamaPart} · ${inceptionPart}` });
    } catch {
      setHealthStatus({ state: "offline", text: "Backend offline" });
    }
  }, []);

  const loadModels = useCallback(async () => {
    try {
      const data = await fetchModels();
      setModelCatalog(data);
      setCatalogError(false);

      const savedProvider = loadStorageItem(PROVIDER_STORAGE_KEY, "auto");
      const savedModel = loadStorageItem(MODEL_STORAGE_KEY, "");
      if (savedProvider !== "auto" && data?.providers?.[savedProvider]) {
        const info = data.providers[savedProvider];
        const models = Array.isArray(info.models) ? info.models : [];
        if (savedModel && models.includes(savedModel)) {
          setSelectedModel(savedModel);
        } else if (info.default_model && models.includes(info.default_model)) {
          setSelectedModel(info.default_model);
          saveStorageItem(MODEL_STORAGE_KEY, info.default_model);
        } else {
          setSelectedModel("");
        }
      }
    } catch (err) {
      console.warn("Could not load model catalog:", err);
      setModelCatalog(null);
      setCatalogError(true);
    }
  }, []);

  const loadSessionsFromBackend = useCallback(async () => {
    try {
      const data = await fetchSessions();
      if (Array.isArray(data.sessions)) {
        const mapped = data.sessions.map((s) => ({
          id: s.id,
          title: s.title || "Conversation",
          updatedAt: s.updated_at || s.created_at,
          messageCount: s.message_count || 0,
        }));
        setSessionsList(mapped);
        saveCachedSessionList(mapped);
      }
    } catch {
      // Keep localStorage cached sessions if backend is offline
    }
  }, []);

  const restoreSession = useCallback(
    async (sessionIdToLoad) => {
      if (!sessionIdToLoad) {
        setMessages([]);
        return;
      }
      try {
        const res = await fetchSessionMessages(sessionIdToLoad);
        if (res.notFound) {
          removeSessionEntry(sessionIdToLoad);
          if (sessionIdToLoad === currentSessionId) {
            persistSessionId(null);
          }
          setMessages([]);
          return;
        }
        const restored = (Array.isArray(res.messages) ? res.messages : []).map((m, idx) => ({
          id: `restored-${sessionIdToLoad}-${idx}`,
          sender: m.role === "user" ? "user" : "ai",
          text: m.content,
          timestamp: m.created_at
            ? new Date(m.created_at + "Z").toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
        }));
        setMessages(restored);
      } catch (err) {
        console.warn("Could not restore chat history:", err);
      }
    },
    [currentSessionId, persistSessionId, removeSessionEntry]
  );

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await Promise.all([
        checkHealth(),
        loadModels(),
        loadSessionsFromBackend(),
        currentSessionId ? restoreSession(currentSessionId) : Promise.resolve(),
      ]);
    })();
    return () => {
      active = false;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleProviderChange = (nextProvider) => {
    setProvider(nextProvider);
    saveStorageItem(PROVIDER_STORAGE_KEY, nextProvider);

    let nextModel = "";
    if (nextProvider !== "auto" && modelCatalog?.providers?.[nextProvider]) {
      const info = modelCatalog.providers[nextProvider];
      const models = Array.isArray(info.models) ? info.models : [];
      if (info.default_model && models.includes(info.default_model)) {
        nextModel = info.default_model;
      } else if (models.length > 0) {
        nextModel = models[0];
      }
    }
    setSelectedModel(nextModel);
    saveStorageItem(MODEL_STORAGE_KEY, nextModel);
  };

  const handleModelChange = (nextModel) => {
    setSelectedModel(nextModel);
    saveStorageItem(MODEL_STORAGE_KEY, nextModel);
  };

  const handleRefreshModels = async () => {
    setIsRefreshingModels(true);
    await Promise.all([checkHealth(), loadModels(), loadSessionsFromBackend()]);
    setIsRefreshingModels(false);
  };

  const handleNewChat = () => {
    if (isSendingRef.current) return;
    persistSessionId(null);
    setMessages([]);
    setHistoryOpen(false);
    setDesktopHistoryOpen(false);
    textareaRef.current?.focus();
  };

  const handleSelectSession = async (sessionId) => {
    if (isSendingRef.current || !sessionId) return;
    persistSessionId(sessionId);
    await restoreSession(sessionId);
    setHistoryOpen(false);
    setDesktopHistoryOpen(false);
  };

  const handleDeleteSession = async (e, sessionId) => {
    e.stopPropagation();
    if (isSendingRef.current) return;
    try {
      await deleteSessionById(sessionId);
    } catch {
      // remove locally regardless
    }
    removeSessionEntry(sessionId);
    if (currentSessionId === sessionId) {
      persistSessionId(null);
      setMessages([]);
    }
  };

  const resolveSelectionPayload = () => {
    if (provider === "auto" && selectedModel.includes("::")) {
      const idx = selectedModel.indexOf("::");
      return {
        provider: selectedModel.slice(0, idx),
        model: selectedModel.slice(idx + 2),
      };
    }
    return {
      provider: provider || "auto",
      model: selectedModel || "",
    };
  };

  const handleCopy = (id, text) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const sendPromptText = async (rawText) => {
    const text = (rawText || "").trim();
    if (!text || isSendingRef.current) return;

    isSendingRef.current = true;
    setIsSending(true);

    const userMsgId = createMsgId("usr");
    const botMsgId = createMsgId("ai");
    const nowLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: "user", text, timestamp: nowLabel },
      {
        id: botMsgId,
        sender: "ai",
        text: "",
        streaming: true,
        timestamp: nowLabel,
        meta: null,
      },
    ]);
    setInput("");

    try {
      const selection = resolveSelectionPayload();
      const payload = {
        message: text,
        provider: selection.provider,
        language: chatLang,
        course_context: buildModelCourseContext(activeCourseId, activeConceptId),
        website_context: buildWebsiteContext(chatLang),
      };
      if (currentSessionId) {
        payload.session_id = currentSessionId;
      }
      if (selection.model) {
        payload.model = selection.model;
      }

      let started = false;
      let doneReceived = false;

      await streamChat(payload, {
        onMeta: (evt) => {
          if (evt.session_id) {
            persistSessionId(evt.session_id);
            upsertSessionEntry(evt.session_id, text);
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                    ...m,
                    meta: {
                      sources: evt.sources || [],
                      grounded: Boolean(evt.grounded),
                      provider: evt.provider,
                      model: evt.model,
                      mode: evt.mode,
                    },
                  }
                : m
            )
          );
        },
        onDelta: (evt) => {
          if (!evt.delta) return;
          started = true;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? { ...m, text: m.text + evt.delta }
                : m
            )
          );
        },
        onDone: (evt) => {
          doneReceived = true;
          if (evt.session_id) {
            persistSessionId(evt.session_id);
            upsertSessionEntry(evt.session_id, text);
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === botMsgId
                ? {
                    ...m,
                    text: evt.reply || (started ? m.text : "(no reply)"),
                    streaming: false,
                    meta: {
                      sources: evt.sources || [],
                      grounded: Boolean(evt.grounded),
                      provider: evt.provider,
                      model: evt.model,
                      mode: evt.mode,
                    },
                  }
                : m
            )
          );
        },
      });

      if (!doneReceived) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === botMsgId
              ? { ...m, text: m.text || "(no reply)", streaming: false }
              : m
          )
        );
      }
    } catch (err) {
      console.error("Chat error:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === botMsgId
            ? {
                ...m,
                text:
                  "Sorry — the Kaizen backend service (http://127.0.0.1:8080) is unavailable right now. Start the backend (`npm run backend`) and click ↻ to retry.",
                streaming: false,
                meta: null,
              }
            : m
        )
      );
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    sendPromptText(input);
  };

  const handleTextareaKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (e.isComposing || e.keyCode === 229) return;
      sendPromptText(input);
    }
  };

  const ollamaInfo = modelCatalog?.providers?.ollama;
  const inceptionInfo = modelCatalog?.providers?.inception;
  const ollamaCount = Array.isArray(ollamaInfo?.models) ? ollamaInfo.models.length : 0;
  const inceptionCount = Array.isArray(inceptionInfo?.models) ? inceptionInfo.models.length : 0;

  const ollamaLabel = ollamaInfo
    ? ollamaInfo.available
      ? `Ollama (${ollamaCount})`
      : "Ollama (Offline)"
    : "Ollama";

  const inceptionLabel = inceptionInfo
    ? inceptionInfo.available
      ? `Inception (${inceptionCount})`
      : inceptionInfo.configured
      ? "Inception (Error)"
      : "Inception (Offline)"
    : "Inception Labs";

  const activeCourse = courses.find((c) => c.id === Number(activeCourseId)) || null;
  const enrolledCount = courses.filter((c) => c.isEnrolled).length;
  const filteredSessions = sessionsList.filter((s) =>
    !sessionSearch.trim() ||
    (s.title || "Conversation")
      .toLowerCase()
      .includes(sessionSearch.trim().toLowerCase())
  );

  const renderModelOptions = () => {
    if (catalogError) {
      return <option value="">Backend offline — retry</option>;
    }
    if (!modelCatalog?.providers) {
      return (
        <option value="">
          {provider === "auto" ? "Auto (best)" : "Loading /models…"}
        </option>
      );
    }

    if (provider === "auto") {
      const ollamaModels = Array.isArray(ollamaInfo?.models) ? ollamaInfo.models : [];
      const inceptionModels = Array.isArray(inceptionInfo?.models) ? inceptionInfo.models : [];
      return (
        <>
          <option value="">Auto (best available)</option>
          {ollamaModels.length > 0 && (
            <optgroup label="Ollama (Local)">
              {ollamaModels.map((name) => (
                <option key={`ollama::${name}`} value={`ollama::${name}`}>
                  {name}
                </option>
              ))}
            </optgroup>
          )}
          {inceptionModels.length > 0 && (
            <optgroup label="Inception Labs (/models)">
              {inceptionModels.map((name) => (
                <option key={`inception::${name}`} value={`inception::${name}`}>
                  {name}
                </option>
              ))}
            </optgroup>
          )}
        </>
      );
    }

    const info = modelCatalog.providers[provider];
    const models = Array.isArray(info?.models) ? info.models : [];
    if (models.length === 0) {
      let emptyText = "No models available";
      if (provider === "ollama") {
        emptyText = info?.available ? "No local models" : "Ollama offline";
      } else if (!info?.configured) {
        emptyText = "Set INCEPTION_API_KEY";
      } else if (info?.error) {
        emptyText = "Error loading models";
      }
      return <option value="">{emptyText}</option>;
    }

    return models.map((name) => (
      <option key={name} value={name}>
        {name}
      </option>
    ));
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-transparent">
      {/* Chat Sessions Side Rail */}
      <aside
        aria-label="Recent chat sessions"
        className={`${
          historyOpen ? "flex fixed inset-y-0 left-0 z-50 w-72 shadow-2xl" : "hidden"
        } ${
          desktopHistoryOpen ? "lg:flex lg:w-72" : "lg:hidden"
        } flex-col bg-[var(--theme-bg-rail)] border-r border-slate-800/80 shrink-0`}
      >
        {/* Cool Chat Sidebar Header */}
        <div className="p-3.5 border-b border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs shrink-0"
                style={{ background: "var(--theme-gradient)" }}
              >
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">Kaizen Chats</span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">
                    {sessionsList.length}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 truncate">Persistent SQLite memory</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setHistoryOpen(false);
                setDesktopHistoryOpen(false);
              }}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition-colors cursor-pointer"
              aria-label="Hide chat sidebar"
              title="Hide chat sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl text-xs font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer shadow-xs"
            style={{ background: "var(--theme-gradient)" }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Conversation</span>
          </button>

          <div className="relative">
            <label htmlFor="chat-session-search" className="sr-only">
              Filter chat history
            </label>
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
            <input
              id="chat-session-search"
              type="search"
              value={sessionSearch}
              onChange={(e) => setSessionSearch(e.target.value)}
              placeholder="Filter past chats…"
              className="w-full bg-slate-950/80 text-xs text-slate-200 placeholder-slate-500 rounded-lg pl-8 pr-2.5 py-1.5 border border-slate-800/80 focus:outline-none focus:border-[var(--theme-primary)]"
            />
          </div>
        </div>

        {/* Rich Session Cards List */}
        <div className="app-scroll flex-1 overflow-y-auto p-2.5 space-y-1.5">
          <div className="flex items-center justify-between px-2 py-1">
            <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              Recent Sessions
            </p>
            {sessionSearch && (
              <span className="text-[10px] text-slate-500">
                {filteredSessions.length} match{filteredSessions.length === 1 ? "" : "es"}
              </span>
            )}
          </div>

          {filteredSessions.length === 0 ? (
            <div className="mx-1 p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 text-center space-y-1.5">
              <MessageSquare className="w-5 h-5 text-slate-500 mx-auto" />
              <p className="text-xs font-medium text-slate-300">
                {sessionSearch ? "No matching chats" : "No saved chats yet"}
              </p>
              <p className="text-[11px] text-slate-500">
                {sessionSearch
                  ? "Try a different keyword."
                  : "Ask a question to start a session."}
              </p>
            </div>
          ) : (
            filteredSessions.map((sess) => {
              const isActive = sess.id === currentSessionId;
              const timeLabel = formatSessionTime(sess.updatedAt);
              return (
                <div
                  key={sess.id}
                  style={
                    isActive
                      ? {
                          backgroundColor: "var(--theme-primary-light)",
                          borderColor: "var(--theme-border)",
                        }
                      : undefined
                  }
                  className={`group relative flex items-center gap-1.5 rounded-xl border transition-all ${
                    isActive
                      ? "shadow-xs"
                      : "border-transparent hover:bg-slate-900/60 hover:border-slate-800/80"
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-0.5 rounded-r-full"
                      style={{ backgroundColor: "var(--theme-primary)" }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleSelectSession(sess.id)}
                    className="flex-1 flex items-start gap-2.5 px-2.5 py-2 text-left min-w-0 cursor-pointer"
                  >
                    <div
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border border-slate-800/70 bg-slate-900/70"
                      style={
                        isActive
                          ? { color: "var(--theme-primary)", borderColor: "var(--theme-border)" }
                          : undefined
                      }
                    >
                      <MessageSquare className="w-3 h-3" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs truncate ${
                          isActive ? "font-semibold text-white" : "font-medium text-slate-300"
                        }`}
                      >
                        {sess.title || "Conversation"}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[10px] text-slate-500">
                        {timeLabel && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {timeLabel}
                          </span>
                        )}
                        {sess.messageCount > 0 && (
                          <span>· {sess.messageCount} msgs</span>
                        )}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteSession(e, sess.id)}
                    aria-label={`Delete conversation ${sess.title || sess.id}`}
                    title="Delete chat"
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 mr-1 text-slate-500 hover:text-rose-400 rounded-lg transition-opacity cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Active Context & Engine Readiness Footer */}
        <div className="p-3 border-t border-slate-800/80 space-y-2.5">
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Grounded Context</span>
              <span className="text-emerald-400 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" />
                Active
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-300 truncate">
              {activeCourse ? activeCourse.title : `All ${courses.length} Courses · ${enrolledCount} Enrolled`}
            </p>
            <p className="text-[10px] text-slate-500 truncate">
              Admission FAQs + Website + Registration Guide
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  healthStatus.state === "online"
                    ? "bg-emerald-400"
                    : healthStatus.state === "offline"
                    ? "bg-rose-400"
                    : "bg-amber-400 animate-pulse"
                }`}
              />
              <span className="text-slate-300 font-medium truncate">{healthStatus.text}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Chat Workspace */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Compact Single-Row Control Bar: Provider & Model FIRST, then Course Context & Language */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-800/80 bg-[var(--theme-bg-rail)]/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                setHistoryOpen(true);
                setDesktopHistoryOpen(true);
              }}
              className={`${
                desktopHistoryOpen ? "lg:hidden" : "lg:inline-flex"
              } inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-300 hover:text-white border border-slate-800 text-xs font-medium cursor-pointer`}
              aria-label="Open chat history"
              title="Show chat sidebar"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Chats</span>
            </button>

            {/* Unified Provider + Model Pill (FIRST) */}
            <div className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900/90 divide-x divide-slate-800 text-xs">
              <div className="flex items-center gap-1.5 px-2.5 py-1.5">
                <Cpu className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--theme-primary)" }} />
                <label htmlFor={providerSelectId} className="sr-only">
                  AI Provider
                </label>
                <select
                  id={providerSelectId}
                  value={provider}
                  onChange={(e) => handleProviderChange(e.target.value)}
                  className="bg-transparent text-slate-200 font-medium focus:outline-none cursor-pointer"
                >
                  <option value="auto" className="bg-slate-900 text-white">
                    Auto
                  </option>
                  <option value="ollama" className="bg-slate-900 text-white">
                    {ollamaLabel}
                  </option>
                  <option value="inception" className="bg-slate-900 text-white">
                    {inceptionLabel}
                  </option>
                </select>
              </div>

              <div className="flex items-center px-2.5 py-1.5 max-w-[200px]">
                <label htmlFor={modelSelectId} className="sr-only">
                  AI Model
                </label>
                <select
                  id={modelSelectId}
                  value={selectedModel}
                  onChange={(e) => handleModelChange(e.target.value)}
                  className="bg-transparent text-slate-300 focus:outline-none cursor-pointer truncate w-full"
                >
                  {renderModelOptions()}
                </select>
              </div>

              <button
                type="button"
                onClick={handleRefreshModels}
                disabled={isRefreshingModels}
                title="Refresh available models"
                aria-label="Refresh models"
                className="px-2 py-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRefreshingModels ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>

          {/* Right Controls: Course Context + Language */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs">
              <BookOpen className="w-3.5 h-3.5 text-blue-400 shrink-0" />
              <label htmlFor={courseSelectId} className="sr-only">
                Course Context
              </label>
              <select
                id={courseSelectId}
                value={activeCourseId ?? ""}
                onChange={(e) => {
                  const val = e.target.value ? Number(e.target.value) : null;
                  setActiveCourseId(val);
                  setActiveConceptId(null);
                }}
                className="bg-transparent text-slate-200 focus:outline-none cursor-pointer max-w-[180px] truncate"
              >
                <option value="" className="bg-slate-900 text-white">
                  All 20 Courses &amp; Website
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                    {c.isEnrolled ? "✓ " : ""}
                    {c.code}: {c.title}
                  </option>
                ))}
              </select>
            </div>

            {activeCourse && activeCourse.concepts?.length > 0 && (
              <div className="flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs">
                <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <label htmlFor={conceptSelectId} className="sr-only">
                  Course Concept Context
                </label>
                <select
                  id={conceptSelectId}
                  value={activeConceptId ?? ""}
                  onChange={(e) => setActiveConceptId(e.target.value || null)}
                  className="bg-transparent text-slate-200 focus:outline-none cursor-pointer max-w-[160px] truncate"
                >
                  <option value="" className="bg-slate-900 text-white">
                    All Concepts
                  </option>
                  {activeCourse.concepts.map((con) => (
                    <option key={con.id} value={con.id} className="bg-slate-900 text-white">
                      {con.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5 bg-slate-900/90 px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs">
              <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--theme-primary)" }} />
              <label htmlFor={langSelectId} className="sr-only">
                Response Language
              </label>
              <select
                id={langSelectId}
                value={chatLang}
                onChange={(e) => setChatLangOverride(e.target.value)}
                className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
              >
                {supportedLanguages.map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900 text-white">
                    {l.native} ({l.name})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Scrollable Message Thread */}
        <div
          className="app-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-6"
          aria-live="polite"
        >
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 ? (
              <div className="py-10 sm:py-14 text-center space-y-8">
                <div className="space-y-3">
                  <div
                    className="w-11 h-11 mx-auto rounded-2xl flex items-center justify-center text-white shadow-sm"
                    style={{ background: "var(--theme-gradient)" }}
                  >
                    <Bot className="w-5 h-5" />
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                    How can Kaizen assist you today?
                  </h1>
                  <p className="text-sm text-slate-400 max-w-xl mx-auto">
                    Ask verified technical-education admission questions or explore concepts across all {courses.length} engineering courses — in any language.
                  </p>
                  {activeCourse && (
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300 text-xs font-medium">
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Focused Course: {activeCourse.title}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                  {suggestedPrompts.map((s, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => sendPromptText(s.prompt)}
                      className="surface-card p-4 rounded-2xl hover:border-slate-600/80 transition-colors text-left cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-semibold text-white group-hover:text-blue-400 transition-colors">
                          {s.label}
                        </span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-300 shrink-0">
                          {s.lang}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        {s.prompt}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => {
                if (m.sender === "user") {
                  return (
                    <div key={m.id} className="flex justify-end gap-3">
                      <div
                        className="max-w-[82%] rounded-2xl rounded-tr-sm px-4 py-3 text-sm text-white leading-relaxed shadow-xs"
                        style={{ background: "var(--theme-gradient)" }}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                      </div>
                      <img
                        src={currentUser.avatar}
                        alt={currentUser.name}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-700 shrink-0 mt-0.5"
                      />
                    </div>
                  );
                }

                const segments = splitContentSegments(m.text);

                return (
                  <div key={m.id} className="flex items-start gap-3.5">
                    <div
                      className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: "var(--theme-primary-light)",
                        color: "var(--theme-primary)",
                        borderColor: "var(--theme-border)",
                      }}
                    >
                      <Bot className="w-4 h-4" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-2.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-semibold text-white">Kaizen AI</span>
                        {m.timestamp && (
                          <span className="text-[11px] text-slate-500">{m.timestamp}</span>
                        )}
                      </div>

                      {m.streaming && !m.text ? (
                        <div className="flex items-center gap-2 text-xs text-slate-400 py-1">
                          <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
                          <span>Thinking…</span>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {segments.map((seg, sIdx) =>
                            seg.type === "code" ? (
                              <div
                                key={`${m.id}-seg-${sIdx}`}
                                className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden"
                              >
                                <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 text-xs text-slate-400 font-mono">
                                  <span className="flex items-center gap-1.5">
                                    <Code2 className="w-3.5 h-3.5 text-blue-400" />
                                    {seg.lang}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCopy(`${m.id}-code-${sIdx}`, seg.content)
                                    }
                                    className="flex items-center gap-1 text-[11px] hover:text-white transition-colors cursor-pointer"
                                  >
                                    {copiedId === `${m.id}-code-${sIdx}` ? (
                                      <>
                                        <Check className="w-3 h-3 text-emerald-400" />
                                        <span className="text-emerald-400">Copied</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3" />
                                        <span>Copy</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                                <pre className="app-scroll p-3.5 text-xs font-mono text-blue-300 overflow-x-auto">
                                  <code>{seg.content}</code>
                                </pre>
                              </div>
                            ) : (
                              <FormattedProse key={`${m.id}-seg-${sIdx}`} text={seg.content} />
                            )
                          )}
                        </div>
                      )}

                      {!m.streaming && m.text && (
                        <div className="pt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                          {m.meta?.sources?.length > 0 && (
                            <span
                              className={`px-2 py-0.5 rounded-md border ${
                                m.meta.grounded
                                  ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/25"
                                  : "bg-slate-900 border-slate-800"
                              }`}
                            >
                              Sources: {m.meta.sources.join(" · ")}
                            </span>
                          )}

                          {(m.meta?.provider || m.meta?.model) && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-900/80 border border-slate-800 text-slate-400">
                              {[
                                m.meta.provider,
                                m.meta.model,
                                m.meta.mode && m.meta.mode !== "live" ? m.meta.mode : null,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCopy(m.id, m.text)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-slate-800/80 text-slate-400 hover:text-slate-200 cursor-pointer"
                          >
                            {copiedId === m.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Sleek Floating Composer */}
        <div className="px-4 sm:px-6 pb-4 pt-2 shrink-0">
          <div className="max-w-3xl mx-auto">
            <form
              onSubmit={handleFormSubmit}
              className="surface-card rounded-2xl p-2.5 pl-4 focus-within:border-[var(--theme-primary)] transition-colors"
            >
              <div className="flex items-end gap-2.5">
                <label htmlFor={chatInputId} className="sr-only">
                  Message Kaizen AI
                </label>
                <textarea
                  id={chatInputId}
                  ref={textareaRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleTextareaKeyDown}
                  placeholder={`Ask Kaizen in ${
                    supportedLanguages.find((l) => l.id === chatLang)?.name || "any language"
                  }…`}
                  className="app-scroll flex-1 bg-transparent text-sm text-slate-100 placeholder-slate-500 py-1.5 border-0 focus:outline-none resize-none leading-6 overflow-hidden"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || isSending}
                  aria-label="Send message"
                  title="Send message"
                  className="w-9 h-9 rounded-xl disabled:opacity-35 disabled:cursor-not-allowed text-white flex items-center justify-center transition-opacity cursor-pointer shrink-0"
                  style={{ background: "var(--theme-gradient)" }}
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>

              <div className="mt-1.5 pt-1.5 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pr-1">
                <span className="flex items-center gap-1.5 truncate">
                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="truncate">
                    Context: Website + Registration Guide +{" "}
                    {activeCourse ? activeCourse.title : `${courses.length} Courses`}
                  </span>
                </span>
                <span className="font-mono text-[10px] text-slate-500 shrink-0">
                  {currentSessionId ? `Session ${currentSessionId.slice(0, 8)}` : "New session"} · Enter to send
                </span>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
