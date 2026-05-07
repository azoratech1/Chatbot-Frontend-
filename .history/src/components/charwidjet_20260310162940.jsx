/**
 * ChatWidget — Premium Guided Flow AI Chat  (FIXED)
 *
 * FIXES:
 * • nextOptions always replaced on each reply — no stale chips
 * • menuTree fallback only used when server returns nothing at all
 * • Chip click sends the query cleanly without carrying old state
 * • Person badge "change" clears chips immediately
 * • Textarea height resets properly after send
 * • isTyping blocks duplicate sends correctly
 *
 * USAGE:
 *   <ChatWidget apiUrl="http://localhost:5000" title="AI Assistant" />
 */

import { useState, useRef, useEffect, useCallback } from "react";
import axios from "axios";

/* ─── Icons ─────────────────────────────────────────────────────── */
const BotIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 2a4 4 0 0 1 4 4v1h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1V6a4 4 0 0 1 4-4z"/>
    <circle cx="9" cy="13" r="1" fill="currentColor" stroke="none"/>
    <circle cx="15" cy="13" r="1" fill="currentColor" stroke="none"/>
    <path d="M9 17c1 .8 5 .8 6 0"/>
  </svg>
);
const SendIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7z"/>
  </svg>
);
const CloseIcon = ({ size = 14 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);
const ChatIcon = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const ArrowIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"/>
  </svg>
);
const BackIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);
const SparkIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
  </svg>
);

const TypingDots = ({ color }) => (
  <div style={{ display:"flex", gap:"4px", alignItems:"center", height:"18px" }}>
    {[0,1,2].map(i => (
      <div key={i} style={{
        width:"6px", height:"6px", borderRadius:"50%",
        background: color || "#a78bfa",
        animation:"cwDot 1.4s ease-in-out infinite",
        animationDelay:`${i*0.16}s`,
      }}/>
    ))}
  </div>
);

/* ─── Styles ─────────────────────────────────────────────────────── */
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

@keyframes cwDot {
  0%,80%,100% { transform:scale(.55); opacity:.3; }
  40%          { transform:scale(1);   opacity:1;  }
}
@keyframes cwMsgIn {
  from { opacity:0; transform:translateY(10px) scale(0.97); }
  to   { opacity:1; transform:translateY(0)    scale(1); }
}
@keyframes cwChipIn {
  from { opacity:0; transform:translateX(-6px); }
  to   { opacity:1; transform:translateX(0); }
}
@keyframes cwSlideUp {
  from { opacity:0; transform:translateY(14px); }
  to   { opacity:1; transform:translateY(0); }
}
@keyframes cwWinOpen {
  0%   { opacity:0; transform:scale(0.9) translateY(16px); }
  60%  { transform:scale(1.01) translateY(-2px); }
  100% { opacity:1; transform:scale(1) translateY(0); }
}
@keyframes cwWinClose {
  to   { opacity:0; transform:scale(0.92) translateY(12px); }
}
@keyframes cwFabPop {
  0%   { transform:scale(0); opacity:0; }
  70%  { transform:scale(1.1); }
  100% { transform:scale(1); opacity:1; }
}
@keyframes cwRing {
  0%,100% { box-shadow: 0 0 0 0 var(--ring); }
  50%      { box-shadow: 0 0 0 10px transparent; }
}
@keyframes cwPing {
  to { transform:scale(2.2); opacity:0; }
}
@keyframes cwPulse {
  0%,100% { opacity:1; } 50% { opacity:.4; }
}
@keyframes cwNotifIn {
  from { opacity:0; transform:translateX(10px); }
  10%  { opacity:1; transform:translateX(0); }
  80%  { opacity:1; }
  to   { opacity:0; transform:translateX(8px); }
}
@keyframes cwShimmer {
  from { background-position: -200% center; }
  to   { background-position:  200% center; }
}

.cw-anchor { position:fixed; z-index:2147483647; font-family:'DM Sans',sans-serif; }
.cw-anchor.right { bottom:24px; right:28px; }
.cw-anchor.left  { bottom:24px; left:28px; }

.cw-notif {
  position:absolute; bottom:72px; right:0; width:220px;
  background:rgba(15,15,25,.96); border:1px solid rgba(255,255,255,.1);
  border-radius:16px 16px 4px 16px; padding:12px 14px;
  font-size:12.5px; line-height:1.55; color:rgba(255,255,255,.75);
  backdrop-filter:blur(24px); box-shadow:0 12px 40px rgba(0,0,0,.6);
  animation:cwNotifIn 5.8s ease forwards; pointer-events:none;
}
.cw-anchor.left .cw-notif { right:auto; left:0; border-radius:16px 16px 16px 4px; }

.cw-fab {
  width:56px; height:56px; border-radius:18px; border:none;
  background:linear-gradient(145deg,var(--c1),var(--c2));
  color:#fff; display:flex; align-items:center; justify-content:center;
  cursor:pointer; position:relative; overflow:hidden;
  box-shadow:0 8px 28px var(--shadow), 0 2px 8px rgba(0,0,0,.4);
  animation:cwFabPop .5s cubic-bezier(.34,1.56,.64,1) both, cwRing 3s ease-in-out 2s infinite;
  transition:transform .2s, box-shadow .2s;
}
.cw-fab::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(135deg,rgba(255,255,255,.18) 0%,transparent 60%);
  border-radius:inherit;
}
.cw-fab:hover  { transform:scale(1.07) translateY(-2px); box-shadow:0 14px 36px var(--shadow); }
.cw-fab:active { transform:scale(.94); }
.cw-fab-ping {
  position:absolute; inset:0; border-radius:18px;
  background:var(--c1); animation:cwPing 2.8s ease-out 2.2s infinite;
  pointer-events:none;
}

.cw-win {
  position:fixed; z-index:2147483646;
  width:420px; top:10px; bottom:92px;
  display:flex; flex-direction:column;
  background:#0c0c18; border-radius:24px;
  border:1px solid rgba(255,255,255,.08);
  box-shadow: 0 0 0 1px rgba(255,255,255,.04), 0 40px 100px rgba(0,0,0,.8), 0 8px 32px rgba(0,0,0,.5);
  overflow:hidden; font-family:'DM Sans',sans-serif;
}
.cw-win.right { right:28px; }
.cw-win.left  { left:28px; }
.cw-win.open  { animation:cwWinOpen  .4s cubic-bezier(.34,1.2,.64,1) both; }
.cw-win.close { animation:cwWinClose .22s ease both; }

.cw-hdr {
  flex:0 0 auto; padding:14px 16px 13px;
  display:flex; align-items:center; gap:12px;
  background:linear-gradient(160deg,rgba(255,255,255,.045) 0%,rgba(255,255,255,.01) 100%);
  border-bottom:1px solid rgba(255,255,255,.065);
  position:relative; overflow:hidden;
}
.cw-hdr::after {
  content:''; position:absolute; top:0; left:0; right:0; height:1px;
  background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent);
}
.cw-hdr-icon {
  width:38px; height:38px; flex-shrink:0; border-radius:12px;
  background:linear-gradient(145deg,var(--c1),var(--c2));
  display:flex; align-items:center; justify-content:center;
  color:#fff; position:relative; box-shadow:0 4px 16px var(--shadow);
}
.cw-hdr-icon::before {
  content:''; position:absolute; inset:0; border-radius:12px;
  background:linear-gradient(135deg,rgba(255,255,255,.2) 0%,transparent 55%);
}
.cw-status-dot {
  position:absolute; bottom:-2px; right:-2px;
  width:10px; height:10px; border-radius:50%;
  background:#34d399; border:2px solid #0c0c18;
  animation:cwPulse 2s ease-in-out infinite;
}
.cw-hdr-text { flex:1; min-width:0; }
.cw-hdr-name {
  font-size:14px; font-weight:600; color:#f0edf8;
  letter-spacing:-.02em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
}
.cw-hdr-status { font-size:11px; font-weight:400; color:#34d399; margin-top:1px; }
.cw-hdr-close {
  width:28px; height:28px; border-radius:8px; border:none;
  background:rgba(255,255,255,.055); color:rgba(255,255,255,.4);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer; flex-shrink:0; transition:background .15s, color .15s;
}
.cw-hdr-close:hover { background:rgba(239,68,68,.16); color:#f87171; }

.cw-msgs {
  flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden;
  padding:20px 16px 14px; display:flex; flex-direction:column; gap:4px;
  scroll-behavior:smooth;
  scrollbar-width:thin; scrollbar-color:rgba(255,255,255,.08) transparent;
}
.cw-msgs::-webkit-scrollbar { width:3px; }
.cw-msgs::-webkit-scrollbar-thumb { background:rgba(255,255,255,.1); border-radius:3px; }

.cw-group { display:flex; flex-direction:column; gap:2px; margin-bottom:10px; }
.cw-group.user { align-items:flex-end; }
.cw-group.bot  { align-items:flex-start; }

.cw-avatar-row { display:flex; align-items:center; gap:8px; margin-bottom:5px; }
.cw-group.user .cw-avatar-row { flex-direction:row-reverse; }

.cw-avatar {
  width:26px; height:26px; border-radius:8px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  font-size:9px; font-weight:700; letter-spacing:.02em;
}
.cw-avatar.bot  { background:linear-gradient(145deg,var(--c1),var(--c2)); color:#fff; box-shadow:0 2px 10px var(--shadow); }
.cw-avatar.user { background:linear-gradient(145deg,#2563eb,#0ea5e9); color:#fff; }
.cw-sender { font-size:10.5px; font-weight:500; color:rgba(255,255,255,.28); letter-spacing:.01em; }

.cw-bubble {
  max-width:82%; padding:10px 13px;
  font-size:13.5px; line-height:1.68;
  word-break:break-word; overflow-wrap:break-word; white-space:pre-wrap;
  animation:cwMsgIn .28s cubic-bezier(.34,1.2,.64,1) both;
}
.cw-bubble.bot {
  background:rgba(255,255,255,.052); border:1px solid rgba(255,255,255,.08);
  color:#ddd8f5; border-radius:4px 16px 16px 16px;
}
.cw-bubble.user {
  background:linear-gradient(145deg,var(--c1),var(--c2)); color:#fff;
  border-radius:16px 4px 16px 16px;
  box-shadow:0 4px 20px var(--shadow); border:1px solid rgba(255,255,255,.1);
}
.cw-ts { font-size:10px; color:rgba(255,255,255,.18); font-family:'DM Mono',monospace; margin-top:4px; padding:0 2px; }
.cw-group.user .cw-ts { text-align:right; }

.cw-table-wrap {
  margin-top:10px; overflow-x:auto; border-radius:8px;
  border:1px solid rgba(255,255,255,.1); max-height:320px; overflow-y:auto;
}
.cw-table-wrap::-webkit-scrollbar { width:4px; height:4px; }
.cw-table-wrap::-webkit-scrollbar-thumb { background:rgba(255,255,255,.15); border-radius:4px; }
.cw-table { width:100%; border-collapse:collapse; font-size:11px; font-family:'DM Mono',monospace; white-space:nowrap; }
.cw-table thead { position:sticky; top:0; z-index:1; background:rgba(20,20,40,.95); }
.cw-table th {
  padding:7px 12px; text-align:left; font-size:10px; font-weight:600;
  letter-spacing:.05em; text-transform:uppercase; color:rgba(255,255,255,.5);
  border-bottom:1px solid rgba(255,255,255,.1);
}
.cw-table td {
  padding:6px 12px; color:rgba(255,255,255,.82);
  border-bottom:1px solid rgba(255,255,255,.05);
  max-width:200px; overflow:hidden; text-overflow:ellipsis;
}
.cw-table tbody tr:hover { background:rgba(255,255,255,.04); }
.cw-table tbody tr:last-child td { border-bottom:none; }

.cw-person-badge {
  display:flex; align-items:center; gap:6px;
  margin:0 12px 8px; padding:5px 10px;
  background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.1);
  border-radius:20px; font-size:11px; color:rgba(255,255,255,.7);
}
.cw-person-badge-icon { font-size:12px; }
.cw-person-badge-name { flex:1; font-weight:600; color:rgba(255,255,255,.9); }
.cw-person-badge-clear {
  background:none; border:none; cursor:pointer;
  color:rgba(255,255,255,.4); font-size:11px; padding:0 2px;
  line-height:1; transition:color .15s;
}
.cw-person-badge-clear:hover { color:rgba(255,255,255,.8); }

.cw-typing-row { display:flex; align-items:center; gap:8px; margin-bottom:10px; animation:cwMsgIn .25s ease both; }
.cw-typing-bbl {
  padding:10px 14px; background:rgba(255,255,255,.052);
  border:1px solid rgba(255,255,255,.08); border-radius:4px 16px 16px 16px;
}

.cw-chips-inline {
  display:flex; flex-direction:column; gap:6px;
  margin-top:6px; flex-shrink:0;
  animation:cwSlideUp .32s cubic-bezier(.34,1.2,.64,1) both;
}
.cw-chips-header { display:flex; align-items:center; gap:8px; padding:4px 2px 5px; }
.cw-chips-header-line { flex:1; height:1px; background:linear-gradient(90deg,rgba(255,255,255,.1),transparent); }
.cw-chips-header-label {
  font-size:9.5px; font-weight:600; color:rgba(255,255,255,.2);
  font-family:'DM Mono',monospace; letter-spacing:.1em; text-transform:uppercase;
  white-space:nowrap; display:flex; align-items:center; gap:5px;
}
.cw-chip-list { display:flex; flex-direction:column; gap:4px; }
.cw-chip {
  display:flex; align-items:center; justify-content:space-between;
  padding:8px 12px 8px 10px; border-radius:11px;
  border:1px solid rgba(255,255,255,.07); background:rgba(255,255,255,.035);
  cursor:pointer; text-align:left; width:100%;
  animation:cwChipIn .28s ease both;
  transition:background .18s, border-color .18s, transform .14s; gap:10px;
}
.cw-chip:hover { background:rgba(255,255,255,.068); border-color:rgba(255,255,255,.15); transform:translateX(2px); }
.cw-chip:active { transform:scale(.98) translateX(1px); }
.cw-chip-num {
  width:20px; height:20px; border-radius:6px; flex-shrink:0;
  background:linear-gradient(145deg,var(--c1),var(--c2));
  display:flex; align-items:center; justify-content:center;
  font-size:9.5px; font-weight:700; color:#fff;
  box-shadow:0 2px 8px var(--shadow); opacity:.8;
}
.cw-chip-text { flex:1; font-size:12.5px; font-weight:400; color:rgba(255,255,255,.68); line-height:1.4; }
.cw-chip-arrow {
  width:18px; height:18px; border-radius:5px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  color:rgba(255,255,255,.2); transition:color .15s, transform .15s;
}
.cw-chip:hover .cw-chip-arrow { color:var(--c1); transform:translateX(2px); }
.cw-back-btn {
  display:inline-flex; align-items:center; gap:5px;
  padding:5px 10px 5px 8px; border-radius:8px;
  border:1px solid rgba(255,255,255,.06); background:transparent;
  cursor:pointer; font-size:11px; color:rgba(255,255,255,.28);
  font-family:'DM Sans',sans-serif; transition:color .15s, border-color .15s, background .15s;
  margin-top:2px; align-self:flex-start;
}
.cw-back-btn:hover { color:rgba(255,255,255,.55); border-color:rgba(255,255,255,.12); background:rgba(255,255,255,.04); }

.cw-inp-zone {
  flex:0 0 auto; padding:10px 14px 13px;
  border-top:1px solid rgba(255,255,255,.06); background:rgba(0,0,0,.25);
}
.cw-thinking-bar {
  height:2px; border-radius:2px; margin-bottom:9px;
  background:linear-gradient(90deg,transparent,var(--c1),var(--c2),transparent);
  background-size:200% auto; animation:cwShimmer 1.6s linear infinite;
}
.cw-inp-row {
  display:flex; align-items:flex-end; gap:9px;
  background:rgba(255,255,255,.042); border:1px solid rgba(255,255,255,.09);
  border-radius:16px; padding:9px 8px 9px 14px; transition:border-color .2s, box-shadow .25s;
}
.cw-inp-row:focus-within {
  border-color:rgba(255,255,255,.18);
  box-shadow:0 0 0 3px rgba(255,255,255,.04), 0 0 20px var(--glow);
}
.cw-textarea {
  flex:1; background:transparent; border:none; outline:none;
  font-family:'DM Sans',sans-serif; font-size:13.5px;
  color:rgba(255,255,255,.88); line-height:1.5;
  resize:none; min-height:22px; max-height:96px; overflow-y:auto;
}
.cw-textarea::placeholder { color:rgba(255,255,255,.2); }
.cw-send {
  width:32px; height:32px; border-radius:10px; border:none; flex-shrink:0;
  background:linear-gradient(145deg,var(--c1),var(--c2));
  color:#fff; display:flex; align-items:center; justify-content:center;
  cursor:pointer; align-self:flex-end; box-shadow:0 3px 12px var(--shadow);
  transition:transform .15s, box-shadow .15s, opacity .15s;
}
.cw-send:hover:not(:disabled) { transform:scale(1.1) translateY(-1px); box-shadow:0 6px 18px var(--shadow); }
.cw-send:active:not(:disabled){ transform:scale(.9); }
.cw-send:disabled              { opacity:.25; cursor:not-allowed; }
.cw-inp-hint {
  display:flex; justify-content:space-between; align-items:center;
  margin-top:7px; padding:0 2px;
}
.cw-inp-hint-text { font-size:10px; color:rgba(255,255,255,.1); font-family:'DM Mono',monospace; }
.cw-powered { font-size:9.5px; color:rgba(255,255,255,.1); font-family:'DM Mono',monospace; letter-spacing:.06em; }
`;

let _stylesInjected = false;
function injectStyles() {
  if (_stylesInjected) return;
  const el = document.createElement("style");
  el.innerHTML = STYLES;
  document.head.appendChild(el);
  _stylesInjected = true;
}

/* ─── Component ─────────────────────────────────────────────────── */
export default function ChatWidget({
  apiUrl       = "http://localhost:5000",
  title        = "AI Assistant",
  subtitle     = "● Online · Ready",
  accentColor  = "#7c3aed",
  accentColor2 = "#6d28d9",
  position     = "bottom-right",
  welcomeText  = "Hello! How can I help you today?",
}) {
  const [open, setOpen]           = useState(false);
  const [closing, setClosing]     = useState(false);
  const [messages, setMessages]   = useState([]);
  const [input, setInput]         = useState("");
  const [isTyping, setIsTyping]   = useState(false);
  const [showNotif, setShowNotif] = useState(true);
  const [notifText, setNotifText] = useState("👋 Ask me anything!");

  // FIX: nextOptions stored as a single source of truth.
  // Never falls back to stale menu during an in-flight request.
  const [nextOptions, setNextOptions] = useState(null);
  const [menuTree, setMenuTree]       = useState([]);
  const [personCtx, setPersonCtx]     = useState(null);

  const sessionId = useRef("sess_" + Math.random().toString(36).slice(2)).current;
  const endRef    = useRef(null);
  const inputRef  = useRef(null);
  const msgsRef   = useRef(null);
  // FIX: Guard against double-sends using a ref (not state)
  const sendingRef = useRef(false);

  useEffect(() => { injectStyles(); }, []);

  const hex = (color, alpha) => {
    const r = parseInt(color.slice(1,3),16);
    const g = parseInt(color.slice(3,5),16);
    const b = parseInt(color.slice(5,7),16);
    return `rgba(${r},${g},${b},${alpha})`;
  };

  const cssVars = {
    "--c1":     accentColor,
    "--c2":     accentColor2,
    "--shadow": hex(accentColor, 0.45),
    "--glow":   hex(accentColor, 0.12),
    "--ring":   hex(accentColor, 0.35),
  };

  const getTime = () =>
    new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  // Fetch welcome + menu tree on mount
  useEffect(() => {
    (async () => {
      try {
        const res  = await axios.get(apiUrl + "/status");
        const msg  = res.data.welcomeMessage || welcomeText;
        const tree = res.data.menuTree || [];
        setMessages([{ role: "bot", text: msg, ts: getTime() }]);
        setMenuTree(tree);
        if (tree.length) {
          setNextOptions({
            type: "menu",
            options: tree.map(t => ({ label: t.label, query: t.query })),
            showBackToMenu: false,
          });
        }
        setNotifText(msg.length > 70 ? msg.slice(0, 68) + "…" : msg);
      } catch {
        setMessages([{ role: "bot", text: welcomeText, ts: getTime() }]);
      }
    })();
    const t = setTimeout(() => setShowNotif(false), 6000);
    return () => clearTimeout(t);
  }, [apiUrl]);

  useEffect(() => {
    const t = setTimeout(() =>
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 70);
    return () => clearTimeout(t);
  }, [messages, isTyping]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 380);
  }, [open]);

  const openWidget  = () => { setClosing(false); setOpen(true); setShowNotif(false); };
  const closeWidget = () => {
    setClosing(true);
    setTimeout(() => { setOpen(false); setClosing(false); }, 240);
  };

  // FIX: sendQuestion is now wrapped in useCallback and uses a ref guard
  // to prevent duplicate sends when chips are clicked rapidly.
  const sendQuestion = useCallback(async (text) => {
    const question = (text || "").trim();
    if (!question || isTyping || sendingRef.current) return;

    sendingRef.current = true;
    setIsTyping(true);

    // FIX: Capture history BEFORE appending the new user message
    const historySnapshot = messages.map(m => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.text,
    }));

    setMessages(p => [...p, { role: "user", text: question, ts: getTime() }]);
    setInput("");
    // FIX: Reset textarea height after clearing
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.style.height = "auto";
    }

    // FIX: Clear nextOptions immediately when a new question is sent
    // so old chips don't linger while the new answer loads.
    setNextOptions(null);

    try {
      const res = await axios.post(apiUrl + "/chat", {
        question,
        history: historySnapshot,
        sessionId,
      });

      const {
        answer,
        nextOptions: serverOptions,
        tableData,
        askForPerson,
        personContext: pc,
      } = res.data;

      // Update person context
      if (pc)            setPersonCtx(pc);
      else if (askForPerson) setPersonCtx(null);

      setMessages(p => [...p, {
        role: "bot",
        text: answer,
        tableData:    tableData    || null,
        askForPerson: askForPerson || null,
        ts: getTime(),
      }]);

      // FIX: nextOptions priority:
      //  1. askForPerson name chips
      //  2. serverOptions (from server — always trust this first)
      //  3. Fall back to root menu ONLY if server returns nothing at all
      if (askForPerson?.names?.length) {
        setNextOptions({
          type: "person_select",
          label: "SELECT A NAME",
          options: askForPerson.names.map(n => ({ label: n, query: n })),
          showBackToMenu: false,
        });
      } else if (serverOptions?.options?.length) {
        // FIX: Trust server — do NOT merge or override with local menuTree
        setNextOptions(serverOptions);
      } else if (menuTree.length) {
        // Only fall back to root menu when server explicitly returned nothing
        setNextOptions({
          type: "menu",
          options: menuTree.map(t => ({ label: t.label, query: t.query })),
          showBackToMenu: false,
        });
      } else {
        setNextOptions(null);
      }
    } catch {
      setMessages(p => [...p, {
        role: "bot",
        text: "Something went wrong. Please try again.",
        ts: getTime(),
      }]);
      if (menuTree.length) {
        setNextOptions({
          type: "menu",
          options: menuTree.map(t => ({ label: t.label, query: t.query })),
          showBackToMenu: false,
        });
      }
    } finally {
      setIsTyping(false);
      sendingRef.current = false;
    }
  }, [isTyping, messages, menuTree, apiUrl, sessionId]);

  const handleBackToMenu = () => {
    setNextOptions({
      type: "menu",
      options: menuTree.map(t => ({ label: t.label, query: t.query })),
      showBackToMenu: false,
    });
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  const handleChange = (e) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 96) + "px";
  };

  const isRight  = position !== "bottom-left";
  const posClass = isRight ? "right" : "left";

  // FIX: Show chips only when not typing AND options exist AND options are non-empty
  const showChips = !isTyping && Array.isArray(nextOptions?.options) && nextOptions.options.length > 0;

  const chipLabel =
    nextOptions?.type === "person_select"  ? "SELECT A NAME"                                          :
    nextOptions?.type === "menu"           ? "EXPLORE TOPICS"                                         :
    nextOptions?.type === "children"       ? (nextOptions.parentLabel || "CHOOSE ONE").toUpperCase()  :
    nextOptions?.type === "child_detail"   ? ("MORE IN " + (nextOptions.parentLabel || "TOPIC")).toUpperCase() :
                                             "RELATED TOPICS";

  return (
    <>
      {(open || closing) && (
        <div
          className={`cw-win ${posClass} ${closing ? "close" : "open"}`}
          style={{ ...cssVars, right: isRight ? "28px" : "auto", left: isRight ? "auto" : "28px" }}
        >
          {/* Header */}
          <div className="cw-hdr">
            <div className="cw-hdr-icon">
              <BotIcon size={16}/>
              <div className="cw-status-dot"/>
            </div>
            <div className="cw-hdr-text">
              <div className="cw-hdr-name">{title}</div>
              <div className="cw-hdr-status">{subtitle}</div>
            </div>
            <button className="cw-hdr-close" onClick={closeWidget} aria-label="Close">
              <CloseIcon size={13}/>
            </button>
          </div>

          {/* Person Context Badge */}
          {personCtx && (
            <div className="cw-person-badge">
              <span className="cw-person-badge-icon">👤</span>
              <span className="cw-person-badge-name">{personCtx.name}</span>
              <button
                className="cw-person-badge-clear"
                onClick={() => {
                  setPersonCtx(null);
                  // FIX: clear chips immediately on person change
                  setNextOptions(null);
                  sendQuestion("change person");
                }}
                title="Change person"
              >✕</button>
            </div>
          )}

          {/* Messages */}
          <div className="cw-msgs" ref={msgsRef}>
            {messages.map((msg, i) => (
              <div key={i} className={`cw-group ${msg.role === "user" ? "user" : "bot"}`}>
                <div className="cw-avatar-row">
                  <div className={`cw-avatar ${msg.role === "user" ? "user" : "bot"}`}>
                    {msg.role === "bot" ? <BotIcon size={12}/> : "You"}
                  </div>
                  <span className="cw-sender">{msg.role === "bot" ? title : "You"}</span>
                </div>
                <div className={`cw-bubble ${msg.role === "user" ? "user" : "bot"}`}>
                  {msg.text}
                  {/* Table rendering */}
                  {msg.tableData && msg.tableData.columns?.length > 0 && msg.tableData.rows?.length > 0 && (
                    <div className="cw-table-wrap">
                      <table className="cw-table">
                        <thead>
                          <tr>
                            {msg.tableData.columns.map((col, ci) => (
                              <th key={ci}>{col.replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase())}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {msg.tableData.rows.map((row, ri) => (
                            <tr key={ri}>
                              {msg.tableData.columns.map((col, ci) => (
                                <td key={ci}>{row[col] !== null && row[col] !== undefined ? String(row[col]) : "—"}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
                <div className="cw-ts">{msg.ts}</div>
              </div>
            ))}

            {isTyping && (
              <div className="cw-typing-row">
                <div className="cw-avatar bot"><BotIcon size={12}/></div>
                <div className="cw-typing-bbl"><TypingDots color={accentColor}/></div>
              </div>
            )}

            {/* Scroll anchor */}
            <div ref={endRef} style={{ height:"1px", flexShrink:0 }}/>

            {/* Chips — inline in message flow */}
            {showChips && (
              <div className="cw-chips-inline" style={{ animationDelay:"0.1s" }}>
                <div className="cw-chips-header">
                  <div className="cw-chips-header-label">
                    <SparkIcon/>{chipLabel}
                  </div>
                  <div className="cw-chips-header-line"/>
                </div>
                <div className="cw-chip-list">
                  {nextOptions.options.map((opt, i) => (
                    <button
                      key={`${opt.query}-${i}`}
                      className="cw-chip"
                      style={{ animationDelay:`${i * 0.07}s` }}
                      onClick={() => sendQuestion(opt.query)}
                    >
                      <div className="cw-chip-num">{i + 1}</div>
                      <span className="cw-chip-text">{opt.label}</span>
                      <div className="cw-chip-arrow"><ArrowIcon/></div>
                    </button>
                  ))}
                </div>
                {nextOptions.showBackToMenu && (
                  <button className="cw-back-btn" onClick={handleBackToMenu}>
                    <BackIcon/> Back to main menu
                  </button>
                )}
              </div>
            )}

            <div style={{ height:"8px", flexShrink:0 }}/>
          </div>

          {/* Input zone */}
          <div className="cw-inp-zone">
            {isTyping && <div className="cw-thinking-bar"/>}
            <div className="cw-inp-row">
              <textarea
                ref={inputRef}
                className="cw-textarea"
                rows={1}
                value={input}
                onChange={handleChange}
                onKeyDown={handleKey}
                placeholder={isTyping ? "AI is thinking…" : "Ask me anything…"}
                disabled={isTyping}
              />
              <button
                className="cw-send"
                onClick={() => sendQuestion(input)}
                disabled={!input.trim() || isTyping}
                aria-label="Send"
              >
                <SendIcon/>
              </button>
            </div>
            <div className="cw-inp-hint">
              <span className="cw-inp-hint-text">↵ send · shift+↵ newline</span>
              <span className="cw-powered">POWERED BY AI</span>
            </div>
          </div>
        </div>
      )}

      {/* FAB */}
      <div className={`cw-anchor ${posClass}`} style={cssVars}>
        {showNotif && !open && (
          <div className="cw-notif">{notifText}</div>
        )}
        <button
          className="cw-fab"
          onClick={open ? closeWidget : openWidget}
          aria-label={open ? "Close chat" : "Open chat"}
        >
          <div className="cw-fab-ping"/>
          {open ? <CloseIcon size={18}/> : <ChatIcon size={21}/>}
        </button>
      </div>
    </>
  );
}