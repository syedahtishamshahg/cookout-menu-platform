"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AI_LANGUAGES } from "@/lib/ai-languages";

type Message = {
  role: "user" | "assistant";
  content: string;
};

type TrayCardPart = {
  name: string;
  slug: string;
  cal: number;
  pro: number;
};

type TrayCardPayload = {
  main: TrayCardPart;
  side1: TrayCardPart;
  side2: TrayCardPart;
  drink: TrayCardPart;
  calories: number;
  protein_g: number;
  sodium_mg: number;
};

const STARTERS = [
  "I don't know what to eat today — help me pick!",
  "Auto-build a high-protein Cook Out tray",
  "Build a tray with Big Double, Cajun fries & Hushpuppies",
  "Top Cook Out milkshake flavors & mixes",
];

interface SpeechRecResult {
  transcript: string;
  isFinal?: boolean;
}
interface SpeechRecEvent {
  results: ArrayLike<ArrayLike<SpeechRecResult> & { isFinal?: boolean }>;
}
interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecCtor = new () => BrowserSpeechRecognition;

function getSpeechCtor(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function stripForSpeech(markdown: string): string {
  return markdown
    .replace(/\[\[TRAY_CARD:[\s\S]*?\]\]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*_`👉•]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*)/g);
  return tokens.map((part, idx) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const label = linkMatch[1];
      const href = linkMatch[2];
      if (href.startsWith("/")) {
        return (
          <Link key={idx} href={href} className="ai-inline-link">
            {label}
          </Link>
        );
      }
      return (
        <a key={idx} href={href} target="_blank" rel="noreferrer" className="ai-inline-link">
          {label}
        </a>
      );
    }
    const boldMatch = part.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return <strong key={idx}>{boldMatch[1]}</strong>;
    }
    return <span key={idx}>{part}</span>;
  });
}

function TrayVisualCard({ payload }: { payload: TrayCardPayload }) {
  const rows = [
    { role: "Main", part: payload.main },
    { role: "Side 1", part: payload.side1 },
    { role: "Side 2", part: payload.side2 },
    { role: "Drink", part: payload.drink },
  ];

  return (
    <div className="ai-tray-card">
      <div className="ai-tray-head">
        <span>Automated Cook Out Tray</span>
        <strong>{payload.calories} cal</strong>
      </div>
      <div className="ai-tray-rows">
        {rows.map((r) => (
          <div key={r.role} className="ai-tray-row">
            <span>
              <em>{r.role}:</em>{" "}
              <Link href={`/menu/${r.part.slug}`} className="ai-inline-link">
                {r.part.name}
              </Link>
            </span>
            <small>{r.part.cal} cal</small>
          </div>
        ))}
      </div>
      <div className="ai-tray-foot">
        <span>{payload.protein_g}g Protein</span>
        <span>{payload.sodium_mg}mg Sodium</span>
        <Link href="/tools/tray-builder/" className="ai-inline-link">Customize →</Link>
      </div>
    </div>
  );
}

function FormattedMessage({ content }: { content: string }) {
  let remaining = content;
  let trayPayload: TrayCardPayload | null = null;

  const trayMatch = content.match(/\[\[TRAY_CARD:([\s\S]*?)\]\]/);
  if (trayMatch) {
    try {
      trayPayload = JSON.parse(trayMatch[1]) as TrayCardPayload;
      remaining = content.replace(trayMatch[0], "").trim();
    } catch {
      trayPayload = null;
    }
  }

  const lines = remaining.split("\n");
  return (
    <div style={{ display: "grid", gap: 6 }}>
      {trayPayload && <TrayVisualCard payload={trayPayload} />}
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} style={{ height: 4 }} />;
        if (trimmed.startsWith("### ")) {
          return (
            <strong key={i} style={{ fontSize: 14, display: "block", marginTop: 4 }}>
              {renderInlineFormatting(trimmed.slice(4))}
            </strong>
          );
        }
        return <div key={i}>{renderInlineFormatting(line)}</div>;
      })}
    </div>
  );
}

export default function AIAssistant({ embedded = false }: { embedded?: boolean }) {
  const [open, setOpen] = useState(embedded);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Hello! I am your **Cook Out AI Assistant**. Ask me anything about our **140 menu items**, **40+ milkshakes**, nutrition, or let me build your **Cook Out Tray** in seconds. You can type, dictate with the mic, or start a live voice conversation in 140+ languages!",
    },
  ]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("auto");
  const [activeVoiceMode, setActiveVoiceMode] = useState<"none" | "dictate" | "voicechat">("none");
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const recRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  function stopSpeaking() {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingIdx(null);
  }

  function speakText(text: string, idx: number, autoListenNext = false) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    stopSpeaking();
    const clean = stripForSpeech(text);
    if (!clean) return;

    const utter = new SpeechSynthesisUtterance(clean);
    const selected = AI_LANGUAGES.find((l) => l.code === language);
    utter.lang = selected ? selected.speechLang : "en-US";
    utter.rate = 1.03;
    utter.onend = () => {
      setSpeakingIdx(null);
      if (autoListenNext) {
        startRecognition("voicechat");
      }
    };
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  }

  async function send(text = input, fromVoiceChat = false) {
    const question = text.trim();
    if (!question || busy) return;

    stopSpeaking();
    const userMessage: Message = { role: "user", content: question };
    const history = [...messages, userMessage];
    const assistantIndex = history.length;

    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    let accumulated = "";

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-8), language }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Stream unavailable");
      }

      const contentType = response.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        const raw = (await response.json()) as { answer?: string; error?: string };
        const jsonReply = raw.answer || raw.error || "Unable to respond right now.";
        accumulated = jsonReply;
        setMessages((curr) =>
          curr.map((m, i) => (i === assistantIndex ? { ...m, content: jsonReply } : m))
        );
      } else {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n");
          buffer = parts.pop() || "";

          for (const line of parts) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload) as {
                response?: string;
                choices?: Array<{ delta?: { content?: string } }>;
                delta?: { text?: string };
              };
              const piece =
                parsed.response ??
                parsed.choices?.[0]?.delta?.content ??
                parsed.delta?.text ??
                "";
              if (piece) {
                accumulated += piece;
                const snapshot = accumulated;
                setMessages((curr) =>
                  curr.map((m, i) => (i === assistantIndex ? { ...m, content: snapshot } : m))
                );
              }
            } catch {
              // ignore partial SSE chunk
            }
          }
        }
      }

      if (!accumulated.trim()) {
        const emptyReply = "I am ready to help! Ask about any Cook Out burger, tray, shake, calories, or price.";
        accumulated = emptyReply;
        setMessages((curr) =>
          curr.map((m, i) => (i === assistantIndex ? { ...m, content: emptyReply } : m))
        );
      }

      const finalSpoken = accumulated;
      if (fromVoiceChat) {
        speakText(finalSpoken, assistantIndex, false);
      }
    } catch {
      const fallbackText =
        "I am ready to help! Try asking about [Big Double Burger](/menu/big-double), [Tray Calculator](/tools/tray-builder/), or [40+ Milkshakes](/shakes/).";
      setMessages((curr) =>
        curr.map((m, i) => (i === assistantIndex ? { ...m, content: fallbackText } : m))
      );
      if (fromVoiceChat) speakText(fallbackText, assistantIndex, false);
    } finally {
      setBusy(false);
    }
  }

  function startRecognition(mode: "dictate" | "voicechat") {
    if (activeVoiceMode !== "none" && recRef.current) {
      recRef.current.stop();
      setActiveVoiceMode("none");
      return;
    }

    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setMessages((curr) => [
        ...curr,
        {
          role: "assistant",
          content: "Voice microphone requires Chrome, Edge, or Safari with microphone access allowed.",
        },
      ]);
      return;
    }

    stopSpeaking();
    const rec = new Ctor();
    const selected = AI_LANGUAGES.find((l) => l.code === language);
    rec.lang = selected ? selected.speechLang : "en-US";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    const initialInput = mode === "dictate" && input.trim() ? input.trim() + " " : "";
    let latestTranscript = "";

    rec.onresult = (event: SpeechRecEvent) => {
      let spoken = "";
      for (let i = 0; i < event.results.length; i++) {
        spoken += event.results[i][0].transcript;
      }
      latestTranscript = spoken.trim();
      setInput(initialInput + latestTranscript);
    };

    rec.onerror = () => {
      setActiveVoiceMode("none");
    };

    rec.onend = () => {
      const wasVoiceChat = mode === "voicechat";
      setActiveVoiceMode("none");
      if (wasVoiceChat && latestTranscript) {
        void send(latestTranscript, true);
      }
    };

    recRef.current = rec;
    setActiveVoiceMode(mode);
    rec.start();
  }

  function clearChat() {
    stopSpeaking();
    if (recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
    }
    setActiveVoiceMode("none");
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. Ask me what to eat, build a tray, or choose from 140+ world languages!",
      },
    ]);
  }

  return (
    <>
      {open && (
        <aside className={"ai-panel ai-panel-v2 " + (embedded ? "ai-panel-embedded" : "")} aria-label="Cook Out AI Assistant">
          <div className="ai-panel-head">
            <div className="ai-brand">
              <span className="ai-orb">✦</span>
              <div>
                <strong>Cook Out AI Assistant</strong>
                <small><span className="ai-status-dot" /> Fast Guide · 140+ Languages</small>
              </div>
            </div>
            <div className="ai-head-actions">
              <button type="button" onClick={clearChat} aria-label="Clear chat" title="New Chat / Reset">↻</button>
              {!embedded && <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">×</button>}
            </div>
          </div>

          <div className="ai-chat-intro ai-lang-bar">
            <div>
              <strong>Menu, Trays &amp; Nutrition</strong>
              <span>Type, dictate, or use voice chat</span>
            </div>
            <select
              aria-label="Select AI language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="ai-lang-select"
            >
              {AI_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </div>

          <div className="ai-messages">
            {messages.map((message, index) => (
              <div className={"ai-message-row " + message.role} key={index}>
                <span className="ai-avatar">{message.role === "assistant" ? "✦" : "You"}</span>
                <div className={"ai-message " + message.role}>
                  {message.content ? (
                    <FormattedMessage content={message.content} />
                  ) : (
                    <div className="ai-typing"><i /><i /><i /><span>Thinking…</span></div>
                  )}
                  {message.role === "assistant" && message.content && (
                    <div className="ai-msg-actions">
                      <button
                        type="button"
                        onClick={() => (speakingIdx === index ? stopSpeaking() : speakText(message.content, index, false))}
                        className="ai-listen-btn"
                      >
                        {speakingIdx === index ? "⏹ Stop" : "🔊 Listen"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {messages.length === 1 && (
            <div className="ai-starters">
              <div className="ai-starters-label">Suggested Prompts</div>
              <div className="ai-starters-row">
                {STARTERS.map((starter) => (
                  <button type="button" key={starter} onClick={() => void send(starter, false)}>{starter}</button>
                ))}
              </div>
            </div>
          )}

          <div className="ai-composer-wrap">
            <form
              className="ai-composer"
              onSubmit={(event) => {
                event.preventDefault();
                void send(input, false);
              }}
            >
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={
                  activeVoiceMode === "dictate"
                    ? "Listening to dictate…"
                    : activeVoiceMode === "voicechat"
                    ? "Voice chat active — speak now…"
                    : "Message Cook Out AI Assistant…"
                }
                aria-label="Message Cook Out AI Assistant"
                disabled={busy}
              />

              <div className="ai-composer-tools">
                <button
                  type="button"
                  onClick={() => startRecognition("dictate")}
                  className={"ai-tool-btn " + (activeVoiceMode === "dictate" ? "is-listening" : "")}
                  title="Dictate (Speak to type)"
                  aria-label="Dictate with microphone"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                    <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                    <line x1="12" y1="19" x2="12" y2="22" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={() => startRecognition("voicechat")}
                  className={"ai-tool-btn ai-voice-orb-btn " + (activeVoiceMode === "voicechat" ? "is-speaking" : "")}
                  title="Voice Chat (Speak & hear AI reply)"
                  aria-label="Start two-way voice chat"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="4" y1="10" x2="4" y2="14" />
                    <line x1="8" y1="7" x2="8" y2="17" />
                    <line x1="12" y1="4" x2="12" y2="20" />
                    <line x1="16" y1="7" x2="16" y2="17" />
                    <line x1="20" y1="10" x2="20" y2="14" />
                  </svg>
                </button>

                <button
                  type="submit"
                  className="ai-send-btn"
                  disabled={busy || !input.trim()}
                  aria-label="Send message"
                  title="Send message"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="12" y1="19" x2="12" y2="5" />
                    <polyline points="5 12 12 5 19 12" />
                  </svg>
                </button>
              </div>
            </form>
          </div>

          <div className="ai-disclaimer">
            Independent &amp; unofficial · Cook Out AI Assistant · Verify local store prices
          </div>
        </aside>
      )}

      {!embedded && (
        <button type="button" className={"ai-launcher " + (open ? "active" : "")} onClick={() => setOpen((value) => !value)} aria-label="Open Cook Out AI Assistant">
          <span className="ai-launcher-icon">✦</span>
          <span><b>Cook Out AI Assistant</b><small>Menu, Trays &amp; Guide</small></span>
        </button>
      )}
    </>
  );
}
