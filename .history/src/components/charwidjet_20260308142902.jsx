/**
 * ChatWidget — Guided Flow AI Chat Component
 *
 * USAGE:
 *   import ChatWidget from "./ChatWidget";
 *   <ChatWidget apiUrl="http://localhost:5000" title="AI Assistant" />
 *
 * PROPS:
 *   apiUrl       — backend base URL             (default: "http://localhost:5000")
 *   title        — header title                 (default: "AI Assistant")
 *   subtitle     — header subtitle
 *   accentColor  — primary brand color          (default: "#7c3aed")
 *   accentColor2 — gradient second color        (default: "#4f46e5")
 *   position     — "bottom-right"|"bottom-left" (default: "bottom-right")
 *   welcomeText  — fallback welcome msg
 */

import { useState, useRef, useEffect } from "react";
import axios from "axios";

/* ─── Icons ───────────────────────────────────────────────────────── */
const BotIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="11" width="18" height="10" rx="2" />
    <circle cx="12" cy="7" r="4" />
    <line x1="12" y1="11" x2="12" y2="21" />
    <line x1="8" y1="16" x2="16" y2="16" />
  </svg>
);
const SendIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
);
const CloseIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);
const SparkleIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" />
    <path d="M19 16L19.75 18.25L22 19L19.75 19.75L19 22L18.25 19.75L16 19L18.25 18.25L19 16Z" opacity="0.6" />
    <path d="M5 3L5.5 4.5L7 5L5.5 5.5L5 7L4.5 5.5L3 5L4.5 4.5L5 3Z" opacity="0.5" />
  </svg>
);
const BackIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6" />
  </svg>
);
const OtherIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>
  </svg>
);

/* ─── Typing Dots ─────────────────────────────────────────────────── */
const TypingDots = ({ color }) => (
  <div style={{ display:"flex", gap:"5px", alignItems:"center", padding:"3px 0" }}>
    {[0,1,2].map((i) => (
      <div key={i} style={{
        width:"7px", height:"7px", borderRadius:"50%",
        background: color || "rgba(139,92,246,0.85)",
        animation: "cwBounce 1.2s ease-in-out infinite",
        animationDelay: `${i * 0.18}s`, flexShrink:0,
      }} />
    ))}
  </div>
);

/* ─── Styles ──────────────────────────────────────────────────────── */
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

@keyframes cwBounce {
  0%,60%,100% { transform:translateY(0); opacity:.35; }
  30% { transform:translateY(-6px); opacity:1; }
}
@keyframes cwFadeUp {
  from { opacity:0; transform:translateY(8px); }
  to   { opacity:1; transform:translateY(0); }
}
@keyframes cwChipIn {
  from { opacity:0; transform:translateY(6px) scale(0.95); }
  to   { opacity:1; transform:translateY(0) scale(1); }
}
@keyframes cwPopIn {
  0%   { opacity:0; transform:scale(0.86) translateY(20px); }
  60%  { transform:scale(1.015) translateY(-2px); }
  100% { opacity:1; transform:scale(1) translateY(0); }
}
@keyframes cwPopOut {
  from { opacity:1; transform:scale(1) translateY(0); }
  to   { opacity:0; transform:scale(0.88) translateY(16px); }
}
@keyframes cwPulse {
  0%,100% { box-shadow:0 0 0 0 var(--A30); }
  50%      { box-shadow:0 0 0 12px transparent; }
}
@keyframes cwFabIn {
  0%   { transform:scale(0.3); opacity:0; }
  70%  { transform:scale(1.12); }
  100% { transform:scale(1); opacity:1; }
}
@keyframes cwPing {
  0%   { transform:scale(1); opacity:.55; }
  100% { transform:scale(2.6); opacity:0; }
}
@keyframes cwNotif {
  0%   { opacity:0; transform:translateX(14px); }
  14%  { opacity:1; transform:translateX(0); }
  80%  { opacity:1; }
  100% { opacity:0; transform:translateX(10px); }
}
@keyframes cwGreen {
  0%,100% { opacity:1; } 50% { opacity:.35; }
}

/* ── Positioner (FAB only) ── */
.cw-pos {
  position: fixed;
  z-index: 2147483647;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-family: 'Sora', sans-serif;
}
.cw-pos.right { bottom:24px; right:24px; align-items:flex-end; }
.cw-pos.left  { bottom:24px; left:24px;  align-items:flex-start; }

/* ── Notif ── */
.cw-notif {
  max-width:240px;
  background:rgba(13,13,21,.97);
  border:1px solid rgba(255,255,255,.1);
  border-radius:14px;
  padding:11px 15px;
  font-size:12.5px; line-height:1.5;
  color:rgba(255,255,255,.8);
  backdrop-filter:blur(20px);
  box-shadow:0 10px 32px rgba(0,0,0,.5);
  animation:cwNotif 5.5s ease forwards;
  pointer-events:none;
  user-select:none;
}

/* ── FAB ── */
.cw-fab {
  position:relative;
  width:58px; height:58px; flex-shrink:0;
  border-radius:18px; border:none;
  background:linear-gradient(140deg, var(--A1), var(--A2));
  color:#fff;
  display:flex; align-items:center; justify-content:center;
  cursor:pointer;
  box-shadow:0 8px 32px var(--A40), 0 2px 8px rgba(0,0,0,.35);
  animation:cwFabIn .45s cubic-bezier(.34,1.56,.64,1) forwards,
            cwPulse 3.5s ease-in-out 1.5s infinite;
  transition:transform .18s, box-shadow .18s;
}
.cw-fab:hover  { transform:scale(1.09) translateY(-2px); box-shadow:0 14px 40px var(--A50); }
.cw-fab:active { transform:scale(.93); }
.cw-fab-ping   { position:absolute; inset:0; border-radius:18px; background:var(--A1); animation:cwPing 2.5s ease-out 2s infinite; pointer-events:none; }

/* ── Window (separate fixed element) ── */
.cw-window {
  position:fixed;
  top:12px;
  bottom:88px;
  width:400px;
  display:flex;
  flex-direction:column;
  background:#0d0d18;
  border-radius:22px;
  border:1px solid rgba(255,255,255,.09);
  box-shadow:
    0 0 0 1px var(--A10),
    0 32px 90px rgba(0,0,0,.75),
    inset 0 1px 0 rgba(255,255,255,.05);
  overflow:visible;
  z-index:2147483646;
}
.cw-window.right { right:24px; }
.cw-window.left  { left:24px; }
.cw-window.opening { animation:cwPopIn  .38s cubic-bezier(.34,1.36,.64,1) forwards; }
.cw-window.closing { animation:cwPopOut .22s ease forwards; }

/* ── Header ── */
.cw-hdr {
  flex:0 0 auto;
  padding:15px 16px;
  display:flex; align-items:center; gap:11px;
  border-bottom:1px solid rgba(255,255,255,.07);
  background:linear-gradient(135deg, var(--A12) 0%, transparent 100%);
  border-radius:22px 22px 0 0;
}
.cw-hdr-av {
  position:relative;
  width:40px; height:40px; flex-shrink:0;
  border-radius:13px;
  background:linear-gradient(135deg, var(--A1), var(--A2));
  display:flex; align-items:center; justify-content:center;
  color:#fff;
  box-shadow:0 4px 18px var(--A40);
}
.cw-hdr-dot {
  position:absolute; bottom:-2px; right:-2px;
  width:11px; height:11px; border-radius:50%;
  background:#22c55e;
  border:2px solid #0d0d18;
  box-shadow:0 0 8px rgba(34,197,94,.7);
  animation:cwGreen 2.5s ease-in-out infinite;
}
.cw-hdr-info { flex:1; min-width:0; }
.cw-hdr-title { font-size:14px; font-weight:600; color:#f0eeff; letter-spacing:-.015em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.cw-hdr-sub   { font-size:11px; color:#22c55e; margin-top:2px; }
.cw-close-btn {
  width:30px; height:30px; border-radius:9px; border:none;
  background:rgba(255,255,255,.06); color:rgba(255,255,255,.45);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer; flex-shrink:0;
  transition:background .15s, color .15s;
}
.cw-close-btn:hover { background:rgba(239,68,68,.18); color:#f87171; }

/* ── Messages ── */
.cw-msgs {
  flex:1 1 0;
  min-height:0;
  overflow-y:auto;
  overflow-x:hidden;
  padding:20px 16px 14px;
  display:flex;
  flex-direction:column;
  gap:16px;
  scroll-behavior:smooth;
  scrollbar-width:thin;
  scrollbar-color:var(--A30) transparent;
}
.cw-msgs::-webkit-scrollbar { width:4px; }
.cw-msgs::-webkit-scrollbar-track { background:transparent; }
.cw-msgs::-webkit-scrollbar-thumb { background:var(--A30); border-radius:4px; }
.cw-msgs::-webkit-scrollbar-thumb:hover { background:var(--A50); }

/* ── Message row ── */
.cw-row { display:flex; align-items:flex-end; gap:9px; animation:cwFadeUp .28s ease forwards; flex-shrink:0; }
.cw-row.u { flex-direction:row-reverse; }

.cw-av {
  width:28px; height:28px; border-radius:9px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  font-size:9.5px; font-weight:700;
}
.cw-av.b { background:linear-gradient(135deg,var(--A1),var(--A2)); color:#fff; box-shadow:0 2px 10px var(--A30); }
.cw-av.u { background:linear-gradient(135deg,#1d4ed8,#0ea5e9); color:#fff; }

.cw-mbody { max-width:calc(100% - 46px); display:flex; flex-direction:column; gap:4px; min-width:0; }
.cw-row.u .cw-mbody { align-items:flex-end; }

.cw-bubble {
  padding:11px 14px;
  border-radius:16px;
  font-size:13.5px; line-height:1.65;
  word-break:break-word; word-wrap:break-word;
  overflow-wrap:break-word; white-space:pre-wrap;
  display:block; width:100%; box-sizing:border-box;
}
.cw-bubble.b { background:rgba(255,255,255,.055); border:1px solid rgba(255,255,255,.09); color:#e4e2ff; border-bottom-left-radius:4px; }
.cw-bubble.u { background:linear-gradient(135deg,var(--A1),var(--A2)); color:#fff; border-bottom-right-radius:4px; box-shadow:0 4px 18px var(--A35); border:1px solid rgba(255,255,255,.12); }
.cw-ts { font-size:10px; color:rgba(255,255,255,.2); font-family:'JetBrains Mono',monospace; padding:0 4px; flex-shrink:0; }

/* ── Typing ── */
.cw-typing { display:flex; align-items:flex-end; gap:9px; animation:cwFadeUp .25s ease forwards; flex-shrink:0; }
.cw-typing-bbl { padding:11px 14px; background:rgba(255,255,255,.055); border:1px solid rgba(255,255,255,.09); border-radius:16px; border-bottom-left-radius:4px; }

/* ══════════════════════════════════════
   QUESTION CHIPS
══════════════════════════════════════ */
.cw-chips-wrap {
  flex-shrink:0;
  padding:10px 15px 10px;
  display:flex;
  flex-direction:column;
  gap:7px;
  border-top:1px solid rgba(255,255,255,.06);
  background:rgba(0,0,0,.15);
  max-height:130px;
  overflow-y:auto;
}
.cw-chips-label {
  font-size:10px;
  color:rgba(255,255,255,.25);
  font-family:'JetBrains Mono',monospace;
  letter-spacing:.05em;
  margin-bottom:1px;
}
.cw-chips-row {
  display:flex;
  flex-wrap:wrap;
  gap:7px;
}

/* Individual chip */
.cw-chip {
  display:flex; align-items:center; gap:6px;
  padding:7px 12px;
  border-radius:20px;
  border:1px solid rgba(255,255,255,.1);
  background:rgba(255,255,255,.05);
  color:rgba(255,255,255,.75);
  font-size:12px;
  font-family:'Sora',sans-serif;
  cursor:pointer;
  transition:background .18s, border-color .18s, color .18s, transform .15s;
  animation:cwChipIn .3s ease forwards;
  white-space:nowrap;
  max-width:100%;
  overflow:hidden;
  text-overflow:ellipsis;
  flex-shrink:0;
}
.cw-chip:hover {
  background:var(--A12);
  border-color:var(--A50);
  color:#e4e2ff;
  transform:translateY(-1px);
}
.cw-chip:active { transform:scale(.96); }

/* Back chip — slightly different style */
.cw-chip.back {
  background:rgba(255,255,255,.03);
  border-color:rgba(255,255,255,.08);
  color:rgba(255,255,255,.45);
}
.cw-chip.back:hover {
  background:rgba(255,255,255,.07);
  border-color:rgba(255,255,255,.2);
  color:rgba(255,255,255,.75);
}

/* Other chip */
.cw-chip.other {
  background:rgba(255,255,255,.03);
  border-color:rgba(255,255,255,.08);
  color:rgba(255,255,255,.45);
}
.cw-chip.other:hover {
  background:var(--A08);
  border-color:var(--A30);
  color:var(--A1);
}

/* ── Input Zone ── */
.cw-inp-zone {
  flex:0 0 auto;
  padding:12px 15px 13px;
  border-top:1px solid rgba(255,255,255,.07);
  background:rgba(0,0,0,.28);
}
.cw-inp-row {
  display:flex; align-items:flex-end; gap:10px;
  background:rgba(255,255,255,.045);
  border:1px solid rgba(255,255,255,.09);
  border-radius:14px;
  padding:9px 9px 9px 14px;
  transition:border-color .2s, box-shadow .2s;
}
.cw-inp-row:focus-within { border-color:var(--A50); box-shadow:0 0 0 3px var(--A08); }
.cw-textarea {
  flex:1; background:transparent; border:none; outline:none;
  font-family:'Sora',sans-serif; font-size:13.5px; color:#e4e2ff;
  resize:none; line-height:1.5;
  min-height:22px; max-height:100px;
  overflow-y:auto;
}
.cw-textarea::placeholder { color:rgba(255,255,255,.22); }
.cw-send {
  width:34px; height:34px; border-radius:11px; border:none; flex-shrink:0;
  background:linear-gradient(135deg,var(--A1),var(--A2));
  color:#fff; display:flex; align-items:center; justify-content:center;
  cursor:pointer; align-self:flex-end; margin-bottom:1px;
  box-shadow:0 3px 12px var(--A40);
  transition:transform .15s, box-shadow .15s, opacity .15s;
}
.cw-send:hover:not(:disabled)  { transform:scale(1.09); box-shadow:0 5px 18px var(--A50); }
.cw-send:active:not(:disabled) { transform:scale(.92); }
.cw-send:disabled               { opacity:.3; cursor:not-allowed; transform:none; }
.cw-hint {
  text-align:center; font-size:10px;
  color:rgba(255,255,255,.12);
  margin-top:8px;
  font-family:'JetBrains Mono',monospace;
  letter-spacing:.02em;
}

/* ── Footer ── */
.cw-footer {
  flex:0 0 auto;
  text-align:center;
  font-size:10px; color:rgba(255,255,255,.1);
  font-family:'JetBrains Mono',monospace;
  letter-spacing:.05em;
  padding:7px 15px 11px;
  border-top:1px solid rgba(255,255,255,.04);
  border-radius:0 0 22px 22px;
}
`;

let _injected = false;
function injectStyles() {
  if (_injected) return;
  const s = document.createElement("style");
  s.innerHTML = STYLES;
  document.head.appendChild(s);
  _injected = true;
}

/* ─── Component ──────────────────────────────────────────────────── */
export default function ChatWidget({
  apiUrl       = "http://localhost:5000",
  title        = "AI Assistant",
  subtitle     = "● Online · Ready to help",
  accentColor  = "#7c3aed",
  accentColor2 = "#4f46e5",
  position     = "bottom-right",
  welcomeText  = "Hello! How can I help you today?",
}) {
  const [open, setOpen]                     = useState(false);
  const [closing, setClosing]               = useState(false);
  const [messages, setMessages]             = useState([]);
  const [input, setInput]                   = useState("");
  const [isTyping, setIsTyping]             = useState(false);
  const [showNotif, setShowNotif]           = useState(true);
  const [notifText, setNotifText]           = useState("👋 Ask me anything!");
  const [chips, setChips]                   = useState([]);       // current suggestion chips
  const [defaultChips, setDefaultChips]     = useState([]);       // initial 4 from PDF
  const [showCustomInput, setShowCustomInput] = useState(false);  // "Other" mode
  // "default" = showing initial PDF questions, "followup" = showing post-answer questions
  const [chipMode, setChipMode]             = useState("default");

  const endRef      = useRef(null);
  const inputRef    = useRef(null);
  const msgsRef     = useRef(null);

  useEffect(() => { injectStyles(); }, []);

  const cssVars = {
    "--A1":  accentColor,
    "--A2":  accentColor2,
    "--A08": accentColor + "14",
    "--A10": accentColor + "1a",
    "--A12": accentColor + "1f",
    "--A30": accentColor + "4d",
    "--A35": accentColor + "59",
    "--A40": accentColor + "66",
    "--A50": accentColor + "80",
  };

  // Fetch welcome + suggested questions on mount
  useEffect(() => {
    (async () => {
      try {
        const res = await axios.get(apiUrl + "/status");
        const msg = res.data.welcomeMessage || welcomeText;
        const questions = res.data.suggestedQuestions || [];
        setMessages([{ role: "bot", text: msg, ts: getTime() }]);
        setChips(questions);
        setDefaultChips(questions);
        setChipMode("default");
        setNotifText(msg.slice(0, 72) + (msg.length > 72 ? "…" : ""));
      } catch {
        setMessages([{ role: "bot", text: welcomeText, ts: getTime() }]);
      }
    })();
    const t = setTimeout(() => setShowNotif(false), 5500);
    return () => clearTimeout(t);
  }, [apiUrl]);

  useEffect(() => {
    // Small delay so chips have rendered before we scroll
    const t = setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }, 60);
    return () => clearTimeout(t);
  }, [messages, isTyping, chips]);

  useEffect(() => {
    if (open && showCustomInput) setTimeout(() => inputRef.current?.focus(), 300);
  }, [open, showCustomInput]);

  const getTime = () =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const openWidget = () => { setClosing(false); setOpen(true); setShowNotif(false); };
  const closeWidget = () => {
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); }, 230);
  };

  // Send a question — either typed or clicked chip
  const sendQuestion = async (text) => {
    if (!text.trim() || isTyping) return;
    const question = text.trim();

    setMessages((p) => [...p, { role: "user", text: question, ts: getTime() }]);
    setInput("");
    setChips([]);           // clear chips while waiting
    setShowCustomInput(false);
    if (inputRef.current) inputRef.current.style.height = "auto";
    setIsTyping(true);

    const history = messages.map((m) => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text,
    }));

    try {
      const res = await axios.post(apiUrl + "/chat", { question, history });
      const { answer, followUpQuestions = [] } = res.data;
      setMessages((p) => [...p, { role: "bot", text: answer, ts: getTime() }]);
      // Show follow-up chips after answer
      setChips(followUpQuestions);
      setChipMode("followup");
    } catch {
      setMessages((p) => [...p, { role: "bot", text: "Something went wrong. Please try again.", ts: getTime() }]);
      setChips(defaultChips);
      setChipMode("default");
    } finally {
      setIsTyping(false);
    }
  };

  // Chip click handler
  const handleChipClick = (chip) => {
    sendQuestion(chip);
  };

  // "Other" chip — show free text input
  const handleOther = () => {
    setShowCustomInput(true);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  // Go Back — return to default chips
  const handleBack = () => {
    setShowCustomInput(false);
    setChips(defaultChips);
    setChipMode("default");
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendQuestion(input); }
    if (e.key === "Escape") handleBack();
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 100) + "px";
  };

  const isRight = position !== "bottom-left";
  const posClass = isRight ? "right" : "left";

  return (
    <>
      {/* Chat Window */}
      {(open || closing) && (
        <div
          className={`cw-window ${posClass} ${closing ? "closing" : "opening"}`}
          style={{
            ...cssVars,
            right: isRight ? "24px" : "auto",
            left:  isRight ? "auto" : "24px",
          }}
        >
          {/* Header */}
          <div className="cw-hdr">
            <div className="cw-hdr-av">
              <BotIcon size={17} />
              <div className="cw-hdr-dot" />
            </div>
            <div className="cw-hdr-info">
              <div className="cw-hdr-title">{title}</div>
              <div className="cw-hdr-sub">{subtitle}</div>
            </div>
            <button className="cw-close-btn" onClick={closeWidget}>
              <CloseIcon size={15} />
            </button>
          </div>

          {/* Messages */}
          <div className="cw-msgs" ref={msgsRef}>
            {messages.map((msg, i) => (
              <div key={i} className={`cw-row ${msg.role === "user" ? "u" : ""}`}>
                <div className={`cw-av ${msg.role === "user" ? "u" : "b"}`}>
                  {msg.role === "bot" ? <BotIcon size={13} /> : "You"}
                </div>
                <div className="cw-mbody">
                  <div className={`cw-bubble ${msg.role === "user" ? "u" : "b"}`}>
                    {msg.text}
                  </div>
                  <span className="cw-ts">{msg.ts}</span>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="cw-typing">
                <div className="cw-av b"><BotIcon size={13} /></div>
                <div className="cw-typing-bbl">
                  <TypingDots color={accentColor + "cc"} />
                </div>
              </div>
            )}

            <div ref={endRef} style={{ height:"1px", flexShrink:0 }} />
          </div>

          {/* ── Suggestion Chips (default mode) ── */}
          {!isTyping && !showCustomInput && chipMode === "default" && chips.length > 0 && (
            <div className="cw-chips-wrap">
              <div className="cw-chips-label">SUGGESTED</div>
              <div className="cw-chips-row">
                {chips.map((chip, i) => (
                  <button
                    key={i}
                    className="cw-chip"
                    style={{ animationDelay: `${i * 0.06}s` }}
                    onClick={() => handleChipClick(chip)}
                  >
                    {chip}
                  </button>
                ))}
                {/* Other button */}
                <button className="cw-chip other" onClick={handleOther}>
                  <OtherIcon /> Other
                </button>
              </div>
            </div>
          )}

          {/* ── Follow-up chips (after answer) ── */}
          {!isTyping && !showCustomInput && chipMode === "followup" && chips.length > 0 && (
            <div className="cw-chips-wrap">
              <div className="cw-chips-label">ASK NEXT</div>
              <div className="cw-chips-row">
                {chips.map((chip, i) => (
                  <button
                    key={i}
                    className="cw-chip"
                    style={{ animationDelay: `${i * 0.06}s` }}
                    onClick={() => handleChipClick(chip)}
                  >
                    {chip}
                  </button>
                ))}
                <button className="cw-chip back" onClick={handleBack}>
                  <BackIcon /> Back
                </button>
                <button className="cw-chip other" onClick={handleOther}>
                  <OtherIcon /> Other
                </button>
              </div>
            </div>
          )}

          {/* ── Custom Input (Other mode) ── */}
          {showCustomInput && (
            <div className="cw-inp-zone">
              {/* Go back row */}
              <div style={{ marginBottom:"8px" }}>
                <button className="cw-chip back" onClick={handleBack} style={{ animation:"none" }}>
                  <BackIcon /> Back to suggestions
                </button>
              </div>
              <div className="cw-inp-row">
                <textarea
                  ref={inputRef}
                  className="cw-textarea"
                  rows={1}
                  value={input}
                  onChange={handleInput}
                  onKeyDown={handleKey}
                  placeholder="Type your question…"
                />
                <button
                  className="cw-send"
                  onClick={() => sendQuestion(input)}
                  disabled={!input.trim() || isTyping}
                >
                  <SendIcon />
                </button>
              </div>
              <div className="cw-hint">↵ Enter to send · Esc to go back</div>
            </div>
          )}

          {/* Footer */}
          <div className="cw-footer">POWERED BY AI · PDF ASSISTANT</div>
        </div>
      )}

      {/* FAB + notif */}
      <div className={`cw-pos ${posClass}`} style={cssVars}>
        {showNotif && !open && (
          <div className="cw-notif">{notifText}</div>
        )}
        <button className="cw-fab" onClick={open ? closeWidget : openWidget}>
          <div className="cw-fab-ping" />
          {open ? <CloseIcon size={20} /> : <SparkleIcon size={25} />}
        </button>
      </div>
    </>
  );
}