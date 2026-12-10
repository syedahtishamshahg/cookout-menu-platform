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
  "I don't know what to eat today — ask my mood!",
  "Auto-build a high-protein Cook Out tray",
  "Build a tray with Big Double, Cajun fries & Hushpuppies",
  "Top Cook Out milkshake flavors & mixes",
];

interface SpeechRecResult {
  transcript: string;
}
interface SpeechRecEvent {
  results: ArrayLike<ArrayLike<SpeechRecResult>>;
}
interface BrowserSpeechRecognition {
  lang: string;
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
          <Link
            key={idx}
            href={href}
            style={{
              color: "#d9412b",
              fontWeight: 700,
              textDecoration: "underline",
              textUnderlineOffset: "3px",
            }}
          >
            {label}
          </Link>
        );
      }
      return (
        <a key={idx} href={href} target="_blank" rel="noreferrer" style={{ color: "#d9412b", fontWeight: 700, textDecoration: "underline" }}>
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
    <div
      style={{
        padding: 12,
        borderRadius: 12,
        background: "var(--paper, #fffaf5)",
        border: "1px solid var(--line, #e9dfd5)",
        marginBottom: 8,
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong style={{ fontSize: 12, letterSpacing: ".04em", textTransform: "uppercase", color: "#d9412b" }}>
          Automated Tray Summary
        </strong>
        <span style={{ fontSize: 11, fontWeight: 700 }}>{payload.calories} cal</span>
      </div>
      <div style={{ display: "grid", gap: 5, fontSize: 12 }}>
        {rows.map((r) => (
          <div key={r.role} style={{ display: "flex", justifyContent: "space-between", gap: 8, borderBottom: "1px solid rgba(128,128,128,.12)", paddingBottom: 4 }}>
            <span>
              <strong style={{ opacity: 0.7 }}>{r.role}:</strong>{" "}
              <Link href={`/menu/${r.part.slug}`} style={{ color: "#d9412b", fontWeight: 700, textDecoration: "underline" }}>
                {r.part.name}
              </Link>
            </span>
            <span style={{ opacity: 0.75, whiteSpace: "nowrap" }}>{r.part.cal} cal</span>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, paddingTop: 2 }}>
        <span>{payload.protein_g}g Protein</span>
        <span>{payload.sodium_mg}mg Sodium</span>
        <Link href="/tools/tray-builder/" style={{ color: "#d9412b" }}>Customize →</Link>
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
        "Hi! I am **Cook Out AI** — powered by OpenAI & Google edge streaming, voice chat, and automated Tray building across our **140 menu items** in **140+ world languages**. Ask me what to eat, build a tray, or speak in your own language!",
    },
  ]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("auto");
  const [voiceMode, setVoiceMode] = useState(false);
  const [listening, setListening] = useState(false);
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

  function speakText(text: string, idx: number) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    stopSpeaking();
    const clean = stripForSpeech(text);
    if (!clean) return;

    const utter = new SpeechSynthesisUtterance(clean);
    const selected = AI_LANGUAGES.find((l) => l.code === language);
    utter.lang = selected ? selected.speechLang : "en-US";
    utter.rate = 1.02;
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  }

  async function send(text = input) {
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
        body: JSON.stringify({ messages: history.slice(-10), language }),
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
      if (voiceMode) {
        speakText(finalSpoken, assistantIndex);
      }
    } catch {
      const fallbackText =
        "I am ready to help! Try asking about [Big Double Burger](/menu/big-double), [Tray Calculator](/tools/tray-builder/), or [40+ Milkshakes](/shakes/).";
      setMessages((curr) =>
        curr.map((m, i) => (i === assistantIndex ? { ...m, content: fallbackText } : m))
      );
      if (voiceMode) speakText(fallbackText, assistantIndex);
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setMessages((curr) => [
        ...curr,
        {
          role: "assistant",
          content: "Voice microphone input requires Chrome, Edge, or Safari with microphone permission enabled.",
        },
      ]);
      return;
    }

    stopSpeaking();
    const rec = new Ctor();
    const selected = AI_LANGUAGES.find((l) => l.code === language);
    rec.lang = selected ? selected.speechLang : "en-US";
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalTranscript = "";
    rec.onresult = (event: SpeechRecEvent) => {
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      finalTranscript = text;
      setInput(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => {
      setListening(false);
      if (voiceMode && finalTranscript.trim()) {
        void send(finalTranscript.trim());
      }
    };

    recRef.current = rec;
    setListening(true);
    rec.start();
  }

  function clearChat() {
    stopSpeaking();
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. Ask me what to eat, build a tray, or pick any of 140+ languages!",
      },
    ]);
  }

  return (
    <>
      {open && (
        <aside className={"ai-panel " + (embedded ? "ai-panel-embedded" : "")} aria-label="Cook Out Assistant">
          <div className="ai-panel-head">
            <div className="ai-brand">
              <span className="ai-orb">✦</span>
              <div>
                <strong>Cook Out AI</strong>
                <small><span className="ai-status-dot" /> OpenAI &amp; Google Edge · 140+ Langs</small>
              </div>
            </div>
            <div className="ai-head-actions">
              <button
                type="button"
                onClick={() => {
                  if (voiceMode) stopSpeaking();
                  setVoiceMode((v) => !v);
                }}
                title={voiceMode ? "Voice Chat Mode ON" : "Enable Two-Way Voice Chat"}
                aria-label="Toggle Voice Mode"
                style={{
                  width: "auto",
                  padding: "0 9px",
                  fontSize: 11,
                  fontWeight: 700,
                  background: voiceMode ? "#d9412b" : undefined,
                  color: voiceMode ? "#fff" : undefined,
                }}
              >
                {voiceMode ? "🔊 Voice ON" : "🔇 Voice"}
              </button>
              <button type="button" onClick={clearChat} aria-label="Clear chat" title="Clear chat">↻</button>
              {!embedded && <button type="button" onClick={() => setOpen(false)} aria-label="Close assistant">×</button>}
            </div>
          </div>

          <div className="ai-chat-intro" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <div>
              <strong>Concierge &amp; Tray Automation</strong>
              <span>140 items · voice chat · global languages</span>
            </div>
            <select
              aria-label="Select AI language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              style={{ padding: "5px 9px", fontSize: 11, borderRadius: 8, width: "auto", maxWidth: 185 }}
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
                    <div className="ai-typing"><i /><i /><i /><span>Streaming…</span></div>
                  )}
                  {message.role === "assistant" && message.content && (
                    <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => (speakingIdx === index ? stopSpeaking() : speakText(message.content, index))}
                        style={{
                          border: "1px solid var(--line)",
                          background: "transparent",
                          color: "var(--muted)",
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 6,
                          cursor: "pointer",
                        }}
                      >
                        {speakingIdx === index ? "⏹ Stop Audio" : "🔊 Listen"}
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
              <div className="ai-starters-label">Try Asking or Auto-Building</div>
              <div className="ai-starters-row">
                {STARTERS.map((starter) => (
                  <button type="button" key={starter} onClick={() => void send(starter)}>{starter}</button>
                ))}
              </div>
            </div>
          )}

          <form
            className="ai-input"
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
          >
            <button
              type="button"
              onClick={toggleMic}
              aria-label={listening ? "Stop voice input" : "Start voice dictation"}
              title={listening ? "Listening… Click to stop" : "Speak with microphone"}
              style={{
                background: listening ? "#d9412b" : "#f2ebe5",
                color: listening ? "#fff" : "#171513",
                width: 42,
              }}
            >
              {listening ? "●" : "🎙"}
            </button>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={listening ? "Listening… speak now" : "Ask, build a tray, or speak…"}
              aria-label="Ask Cook Out Assistant"
              disabled={busy}
            />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send question">↑</button>
          </form>

          <div className="ai-disclaimer">
            Independent &amp; unofficial · OpenAI/Google Edge AI · Verify local store prices
          </div>
        </aside>
      )}

      {!embedded && (
        <button type="button" className={"ai-launcher " + (open ? "active" : "")} onClick={() => setOpen((value) => !value)} aria-label="Open Cook Out Assistant">
          <span className="ai-launcher-icon">✦</span>
          <span><b>Ask AI · Voice</b><small>OpenAI &amp; Google Edge AI</small></span>
        </button>
      )}
    </>
  );
}
