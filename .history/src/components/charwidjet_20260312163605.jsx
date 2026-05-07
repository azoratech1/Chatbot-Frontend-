/**
 * ChatWidget v6.0 — Coaching Center AI Chat
 *
 * IMPROVEMENTS over v5:
 * • Student name chips styled as pill grid (not tall list) — easier to scan
 * • Person badge shows course/table context too
 * • "Ask for person" messages have distinct amber highlight
 * • Name search box appears when > 6 names
 * • Table has row count badge + status color coding (paid/pending/dropped)
 * • Numeric columns right-aligned in teal
 * • Refined typography: Sora + JetBrains Mono
 * • Deep navy color system with electric indigo accent
 * • Chip animations staggered + smoother
 * • Textarea height resets properly after send
 */

import { useState, useRef, useEffect, useCallback } from "react";
import axios from "axios";

/* ─── Icons ─────────────────────────────────────────────────────── */
const Icon = {
  Bot: ({ s=16 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="8" width="18" height="12" rx="3"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><circle cx="9" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="14" r="1" fill="currentColor" stroke="none"/><path d="M9 18c1 .7 5 .7 6 0"/>
    </svg>
  ),
  Send: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2L11 13"/><path d="M22 2L15 22l-4-9-9-4 20-7z"/>
    </svg>
  ),
  X: ({ s=13 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
  ),
  Chat: ({ s=22 }) => (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  ChevR: () => (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6"/>
    </svg>
  ),
  ChevL: () => (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6"/>
    </svg>
  ),
  Person: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  ),
  Table: () => (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/>
    </svg>
  ),
  Spark: () => (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/>
    </svg>
  ),
  Search: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  ),
};

const TypingDots = ({ color = "#818cf8" }) => (
  <div style={{ display:"flex", gap:"5px", alignItems:"center", height:"18px" }}>
    {[0,1,2].map(i => (
      <div key={i} style={{
        width:"7px", height:"7px", borderRadius:"50%", background:color,
        animation:"cwDot 1.3s ease-in-out infinite",
        animationDelay:`${i*0.18}s`,
      }}/>
    ))}
  </div>
);

/* ─── Styles ─────────────────────────────────────────────────────── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

@keyframes cwDot    { 0%,80%,100%{transform:scale(.5);opacity:.25} 40%{transform:scale(1);opacity:1} }
@keyframes cwMsgIn  { from{opacity:0;transform:translateY(8px) scale(.98)} to{opacity:1;transform:none} }
@keyframes cwChipIn { from{opacity:0;transform:translateX(-5px)} to{opacity:1;transform:none} }
@keyframes cwSlideUp{ from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:none} }
@keyframes cwWinIn  { 0%{opacity:0;transform:scale(.92) translateY(14px)} 65%{transform:scale(1.01) translateY(-1px)} 100%{opacity:1;transform:none} }
@keyframes cwWinOut { to{opacity:0;transform:scale(.93) translateY(10px)} }
@keyframes cwFabIn  { 0%{transform:scale(0);opacity:0} 70%{transform:scale(1.12)} 100%{transform:scale(1);opacity:1} }
@keyframes cwPulse  { 0%,100%{opacity:1} 50%{opacity:.35} }
@keyframes cwShimmer{ from{background-position:-200% center} to{background-position:200% center} }
@keyframes cwPing   { to{transform:scale(2.5);opacity:0} }
@keyframes cwNotif  { from{opacity:0;transform:translateX(8px)} 10%{opacity:1;transform:none} 80%{opacity:1} to{opacity:0;transform:translateX(6px)} }
@keyframes cwNameIn { from{opacity:0;transform:scale(.88)} to{opacity:1;transform:scale(1)} }
@keyframes cwGlow   { 0%,100%{box-shadow:0 8px 26px rgba(99,102,241,.4),0 2px 8px rgba(0,0,0,.4)} 50%{box-shadow:0 8px 26px rgba(99,102,241,.4),0 2px 8px rgba(0,0,0,.4),0 0 0 8px rgba(99,102,241,0)} }

.cww { position:fixed; z-index:2147483647; font-family:'Sora',sans-serif; }
.cww.right { bottom:24px; right:26px; }
.cww.left  { bottom:24px; left:26px; }

.cw-win {
  position:fixed; z-index:2147483646;
  width:412px; top:12px; bottom:90px;
  display:flex; flex-direction:column;
  background:#08091a; border-radius:22px;
  border:1px solid rgba(255,255,255,.07);
  box-shadow:0 0 0 1px rgba(255,255,255,.03),0 40px 80px rgba(0,0,0,.85),0 0 60px rgba(99,102,241,.1);
  overflow:hidden; font-family:'Sora',sans-serif;
}
.cw-win.right { right:26px; }
.cw-win.left  { left:26px; }
.cw-win.open  { animation:cwWinIn  .42s cubic-bezier(.34,1.1,.64,1) both; }
.cw-win.close { animation:cwWinOut .2s ease both; }

.cw-hdr {
  flex:0 0 auto; padding:13px 14px 12px;
  display:flex; align-items:center; gap:11px;
  background:linear-gradient(160deg,rgba(99,102,241,.09) 0%,rgba(0,0,0,0) 100%);
  border-bottom:1px solid rgba(255,255,255,.07);
  position:relative; overflow:hidden;
}
.cw-hdr::before {
  content:''; position:absolute; top:0; left:0; right:0; height:1px;
  background:linear-gradient(90deg,transparent,rgba(99,102,241,.4),transparent);
}
.cw-hdr-icon {
  width:36px; height:36px; flex-shrink:0; border-radius:11px;
  background:linear-gradient(145deg,#6366f1,#4f46e5);
  display:flex; align-items:center; justify-content:center;
  color:#fff; position:relative; box-shadow:0 4px 14px rgba(99,102,241,.4);
}
.cw-hdr-icon::after {
  content:''; position:absolute; inset:0; border-radius:11px;
  background:linear-gradient(135deg,rgba(255,255,255,.22) 0%,transparent 55%);
}
.cw-dot {
  position:absolute; bottom:-2px; right:-2px;
  width:9px; height:9px; border-radius:50%;
  background:#34d399; border:2px solid #08091a;
  animation:cwPulse 2.2s ease-in-out infinite;
}
.cw-hdr-name { font-size:13.5px; font-weight:600; color:#ede9ff; letter-spacing:-.01em; }
.cw-hdr-sub  { font-size:10.5px; font-weight:400; color:#34d399; margin-top:1px; }
.cw-hdr-close {
  margin-left:auto; width:27px; height:27px; border-radius:8px; border:none;
  background:rgba(255,255,255,.05); color:rgba(255,255,255,.35);
  display:flex; align-items:center; justify-content:center;
  cursor:pointer; flex-shrink:0; transition:background .15s,color .15s;
}
.cw-hdr-close:hover { background:rgba(239,68,68,.14); color:#fca5a5; }

.cw-pb {
  margin:0 12px 0; padding:6px 11px;
  display:flex; align-items:center; gap:7px;
  background:linear-gradient(90deg,rgba(99,102,241,.1),rgba(79,70,229,.08));
  border:1px solid rgba(99,102,241,.22); border-radius:10px;
  animation:cwSlideUp .25s ease both;
}
.cw-pb-icon { color:#818cf8; display:flex; }
.cw-pb-name { flex:1; font-size:11.5px; font-weight:600; color:#c7d2fe; }
.cw-pb-sub  { font-size:10px; color:rgba(255,255,255,.3); font-family:'JetBrains Mono',monospace; }
.cw-pb-sep  { color:rgba(255,255,255,.18); font-size:10px; }
.cw-pb-clear {
  background:none; border:none; cursor:pointer;
  color:rgba(255,255,255,.3); display:flex; align-items:center; justify-content:center;
  padding:2px; border-radius:4px; transition:color .15s,background .15s;
}
.cw-pb-clear:hover { color:#fca5a5; background:rgba(239,68,68,.1); }

.cw-msgs {
  flex:1 1 0; min-height:0; overflow-y:auto; overflow-x:hidden;
  padding:16px 14px 10px; display:flex; flex-direction:column; gap:2px;
  scroll-behavior:smooth;
  scrollbar-width:thin; scrollbar-color:rgba(255,255,255,.07) transparent;
}
.cw-msgs::-webkit-scrollbar { width:3px; }
.cw-msgs::-webkit-scrollbar-thumb { background:rgba(255,255,255,.08); border-radius:3px; }

.cw-grp { display:flex; flex-direction:column; gap:2px; margin-bottom:8px; }
.cw-grp.user { align-items:flex-end; }
.cw-grp.bot  { align-items:flex-start; }

.cw-av-row { display:flex; align-items:center; gap:7px; margin-bottom:4px; }
.cw-grp.user .cw-av-row { flex-direction:row-reverse; }

.cw-av {
  width:24px; height:24px; border-radius:7px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  font-size:9px; font-weight:700; letter-spacing:.02em;
}
.cw-av.bot  { background:linear-gradient(145deg,#6366f1,#4f46e5); color:#fff; box-shadow:0 2px 8px rgba(99,102,241,.4); }
.cw-av.user { background:linear-gradient(145deg,#2563eb,#0ea5e9); color:#fff; }
.cw-sender  { font-size:10px; font-weight:500; color:rgba(255,255,255,.2); letter-spacing:.01em; }

.cw-bbl {
  max-width:84%; padding:9px 13px;
  font-size:13px; line-height:1.7;
  word-break:break-word; overflow-wrap:break-word; white-space:pre-wrap;
  animation:cwMsgIn .26s cubic-bezier(.34,1.2,.64,1) both;
}
.cw-bbl.bot {
  background:#0e0f25; border:1px solid rgba(255,255,255,.07);
  color:#e2e0f5; border-radius:4px 16px 16px 16px;
}
.cw-bbl.user {
  background:linear-gradient(145deg,#6366f1,#4f46e5); color:#fff;
  border-radius:16px 4px 16px 16px;
  box-shadow:0 4px 18px rgba(99,102,241,.4);
}
.cw-bbl.ask-person {
  background:rgba(245,158,11,.07);
  border:1px solid rgba(245,158,11,.22);
  color:#fde68a;
  border-radius:4px 16px 16px 16px;
}
.cw-ts { font-size:9.5px; color:rgba(255,255,255,.18); font-family:'JetBrains Mono',monospace; margin-top:3px; padding:0 2px; }
.cw-grp.user .cw-ts { text-align:right; }

.cw-tbl-hdr {
  display:flex; align-items:center; gap:6px;
  padding:6px 10px; background:#131430;
  border-bottom:1px solid rgba(255,255,255,.07);
}
.cw-tbl-badge {
  font-size:9.5px; font-family:'JetBrains Mono',monospace;
  background:rgba(99,102,241,.18); color:#818cf8;
  border:1px solid rgba(99,102,241,.22); border-radius:4px; padding:1px 6px;
  margin-left:auto;
}
.cw-tbl-wrap {
  margin-top:9px; border-radius:9px; overflow:hidden;
  border:1px solid rgba(255,255,255,.07); max-height:280px; overflow-y:auto;
}
.cw-tbl-wrap::-webkit-scrollbar { width:3px; height:3px; }
.cw-tbl-wrap::-webkit-scrollbar-thumb { background:rgba(255,255,255,.12); border-radius:3px; }
.cw-tbl {
  width:100%; border-collapse:collapse;
  font-size:11px; font-family:'JetBrains Mono',monospace; white-space:nowrap;
}
.cw-tbl thead { position:sticky; top:0; z-index:1; }
.cw-tbl th {
  padding:6px 11px; text-align:left; font-size:9.5px; font-weight:500;
  letter-spacing:.06em; text-transform:uppercase; color:rgba(255,255,255,.35);
  background:#131430; border-bottom:1px solid rgba(255,255,255,.13);
}
.cw-tbl td {
  padding:5px 11px; color:rgba(255,255,255,.78);
  border-bottom:1px solid rgba(255,255,255,.04);
  max-width:180px; overflow:hidden; text-overflow:ellipsis;
}
.cw-tbl tbody tr:hover { background:rgba(255,255,255,.035); }
.cw-tbl tbody tr:last-child td { border-bottom:none; }
.cw-tbl td.num            { color:#a5f3fc; text-align:right; }
.cw-tbl td.status-paid    { color:#34d399; font-weight:500; }
.cw-tbl td.status-pending { color:#fbbf24; font-weight:500; }
.cw-tbl td.status-dropped { color:#f87171; font-weight:500; }

.cw-chips {
  display:flex; flex-direction:column; gap:6px;
  margin-top:6px; flex-shrink:0;
  animation:cwSlideUp .3s cubic-bezier(.34,1.2,.64,1) both;
}
.cw-chips-lbl { display:flex; align-items:center; gap:8px; padding:3px 2px 5px; }
.cw-chips-lbl-txt {
  font-size:9px; font-weight:600; color:rgba(255,255,255,.2);
  font-family:'JetBrains Mono',monospace; letter-spacing:.11em;
  text-transform:uppercase; white-space:nowrap;
  display:flex; align-items:center; gap:5px;
}
.cw-chips-line { flex:1; height:1px; background:linear-gradient(90deg,rgba(255,255,255,.07),transparent); }

.cw-chip-list { display:flex; flex-direction:column; gap:3px; }
.cw-chip {
  display:flex; align-items:center; gap:9px;
  padding:7px 11px 7px 9px; border-radius:10px;
  border:1px solid rgba(255,255,255,.07); background:rgba(255,255,255,.03);
  cursor:pointer; text-align:left; width:100%;
  animation:cwChipIn .26s ease both;
  transition:background .16s,border-color .16s,transform .13s;
}
.cw-chip:hover { background:rgba(99,102,241,.1); border-color:rgba(99,102,241,.3); transform:translateX(2px); }
.cw-chip:active{ transform:scale(.98); }
.cw-chip-n {
  width:19px; height:19px; border-radius:5px; flex-shrink:0;
  background:linear-gradient(145deg,#6366f1,#4f46e5);
  display:flex; align-items:center; justify-content:center;
  font-size:9px; font-weight:700; color:#fff; opacity:.8;
}
.cw-chip-txt { flex:1; font-size:12px; font-weight:400; color:rgba(255,255,255,.65); line-height:1.35; }
.cw-chip-arr {
  width:16px; height:16px; border-radius:4px; flex-shrink:0;
  display:flex; align-items:center; justify-content:center;
  color:rgba(255,255,255,.18); transition:color .13s,transform .13s;
}
.cw-chip:hover .cw-chip-arr { color:#818cf8; transform:translateX(2px); }

/* ── Name pills ── */
.cw-name-search {
  display:flex; align-items:center; gap:7px;
  background:rgba(255,255,255,.04); border:1px solid rgba(245,158,11,.2);
  border-radius:8px; padding:5px 10px; margin-bottom:5px;
}
.cw-name-search-inp {
  flex:1; background:transparent; border:none; outline:none;
  font-family:'Sora',sans-serif; font-size:12px; color:rgba(255,255,255,.88);
}
.cw-name-search-inp::placeholder { color:rgba(255,255,255,.2); }

.cw-name-grid { display:flex; flex-wrap:wrap; gap:6px; padding:2px 0; }
.cw-name-pill {
  padding:5px 13px; border-radius:20px;
  border:1px solid rgba(245,158,11,.25); background:rgba(245,158,11,.07);
  cursor:pointer; font-size:11.5px; font-weight:500; color:#fde68a;
  font-family:'Sora',sans-serif;
  animation:cwNameIn .2s ease both;
  transition:background .15s,border-color .15s,transform .12s,box-shadow .15s;
  white-space:nowrap;
}
.cw-name-pill:hover {
  background:rgba(245,158,11,.16); border-color:rgba(245,158,11,.5);
  transform:translateY(-1px); box-shadow:0 4px 12px rgba(245,158,11,.2);
}
.cw-name-pill:active { transform:scale(.96); }

.cw-back-btn {
  display:inline-flex; align-items:center; gap:5px;
  padding:4px 9px 4px 7px; border-radius:7px;
  border:1px solid rgba(255,255,255,.07); background:transparent;
  cursor:pointer; font-size:10.5px; color:rgba(255,255,255,.3);
  font-family:'Sora',sans-serif; transition:color .13s,border-color .13s,background .13s;
  margin-top:2px; align-self:flex-start;
}
.cw-back-btn:hover { color:rgba(255,255,255,.55); border-color:rgba(255,255,255,.13); background:rgba(255,255,255,.035); }

.cw-typing { display:flex; align-items:center; gap:8px; margin-bottom:8px; animation:cwMsgIn .22s ease both; }
.cw-typing-bbl {
  padding:9px 14px; background:#0e0f25;
  border:1px solid rgba(255,255,255,.07); border-radius:4px 16px 16px 16px;
}

.cw-inp-zone {
  flex:0 0 auto; padding:9px 13px 12px;
  border-top:1px solid rgba(255,255,255,.06); background:rgba(0,0,0,.2);
}
.cw-think-bar {
  height:2px; border-radius:2px; margin-bottom:8px;
  background:linear-gradient(90deg,transparent,#6366f1,#818cf8,transparent);
  background-size:200% auto; animation:cwShimmer 1.5s linear infinite;
}
.cw-inp-row {
  display:flex; align-items:flex-end; gap:8px;
  background:rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.08);
  border-radius:14px; padding:8px 7px 8px 13px; transition:border-color .2s,box-shadow .22s;
}
.cw-inp-row:focus-within {
  border-color:rgba(99,102,241,.35);
  box-shadow:0 0 0 3px rgba(99,102,241,.07),0 0 20px rgba(99,102,241,.1);
}
.cw-ta {
  flex:1; background:transparent; border:none; outline:none;
  font-family:'Sora',sans-serif; font-size:13px;
  color:rgba(255,255,255,.88); line-height:1.5;
  resize:none; min-height:20px; max-height:88px; overflow-y:auto;
}
.cw-ta::placeholder { color:rgba(255,255,255,.18); }
.cw-send-btn {
  width:30px; height:30px; border-radius:9px; border:none; flex-shrink:0;
  background:linear-gradient(145deg,#6366f1,#4f46e5);
  color:#fff; display:flex; align-items:center; justify-content:center;
  cursor:pointer; align-self:flex-end; box-shadow:0 3px 10px rgba(99,102,241,.4);
  transition:transform .13s,box-shadow .13s,opacity .13s;
}
.cw-send-btn:hover:not(:disabled)  { transform:scale(1.1) translateY(-1px); box-shadow:0 6px 16px rgba(99,102,241,.4); }
.cw-send-btn:active:not(:disabled) { transform:scale(.9); }
.cw-send-btn:disabled              { opacity:.22; cursor:not-allowed; }
.cw-hint {
  display:flex; justify-content:space-between; align-items:center;
  margin-top:6px; padding:0 2px;
}
.cw-hint-l { font-size:9.5px; color:rgba(255,255,255,.1); font-family:'JetBrains Mono',monospace; }
.cw-hint-r { font-size:9px;   color:rgba(255,255,255,.1); font-family:'JetBrains Mono',monospace; letter-spacing:.06em; }

.cw-fab {
  width:54px; height:54px; border-radius:17px; border:none;
  background:linear-gradient(145deg,#6366f1,#4f46e5);
  color:#fff; display:flex; align-items:center; justify-content:center;
  cursor:pointer; position:relative; overflow:hidden;
  animation:cwFabIn .48s cubic-bezier(.34,1.56,.64,1) both, cwGlow 3.5s ease-in-out 2s infinite;
  transition:transform .2s;
}
.cw-fab::before {
  content:''; position:absolute; inset:0;
  background:linear-gradient(135deg,rgba(255,255,255,.2) 0%,transparent 60%);
  border-radius:inherit;
}
.cw-fab:hover  { transform:scale(1.08) translateY(-2px); }
.cw-fab:active { transform:scale(.94); }
.cw-fab-ping {
  position:absolute; inset:0; border-radius:17px;
  background:#6366f1; animation:cwPing 2.8s ease-out 2s infinite;
  pointer-events:none; opacity:.6;
}
.cw-notif {
  position:absolute; bottom:66px; right:0;
  width:210px; background:#0e0f25; border:1px solid rgba(255,255,255,.13);
  border-radius:14px 14px 4px 14px; padding:11px 13px;
  font-size:12px; line-height:1.55; color:rgba(255,255,255,.72);
  box-shadow:0 10px 36px rgba(0,0,0,.65);
  animation:cwNotif 6s ease forwards; pointer-events:none;
}
.cww.left .cw-notif { right:auto; left:0; border-radius:14px 14px 14px 4px; }
`;

let _injected = false;
function inject() {
  if (_injected) return;
  const el = document.createElement("style");
  el.innerHTML = CSS;
  document.head.appendChild(el);
  _injected = true;
}

const ts = () => new Date().toLocaleTimeString([], { hour:"2-digit", minute:"2-digit" });

function colClass(col, val) {
  if (!val) return "";
  const lo = String(col).toLowerCase();
  const v  = String(val).toLowerCase();
  if (lo === "status" || lo.includes("status")) {
    if (["paid","active","completed"].includes(v))  return "status-paid";
    if (["pending","unpaid","due"].includes(v))     return "status-pending";
    if (["dropped","inactive","failed"].includes(v))return "status-dropped";
  }
  return "";
}
function isNumCol(col) {
  return /amount|fee|balance|price|paid|due|count|total|seats/i.test(col);
}

/* ── Name chips with search ── */
function NameChips({ names, onSelect }) {
  const [q, setQ] = useState("");
  const filtered = q.trim()
    ? names.filter(n => n.toLowerCase().includes(q.toLowerCase()))
    : names;
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:"6px" }}>
      {names.length > 6 && (
        <div className="cw-name-search">
          <Icon.Search/>
          <input
            className="cw-name-search-inp"
            placeholder="Search name…"
            value={q}
            onChange={e => setQ(e.target.value)}
            autoFocus
          />
          {q && (
            <button onClick={() => setQ("")} style={{ background:"none", border:"none", cursor:"pointer", color:"rgba(255,255,255,.3)", display:"flex" }}>
              <Icon.X s={11}/>
            </button>
          )}
        </div>
      )}
      <div className="cw-name-grid">
        {filtered.slice(0,30).map((n, i) => (
          <button
            key={n}
            className="cw-name-pill"
            style={{ animationDelay:`${i*0.04}s` }}
            onClick={() => onSelect(n)}
          >
            {n}
          </button>
        ))}
        {filtered.length === 0 && (
          <span style={{ fontSize:"11px", color:"rgba(255,255,255,.3)", padding:"4px 2px" }}>No match found</span>
        )}
      </div>
    </div>
  );
}

/* ── Table ── */
function DataTable({ tableData }) {
  if (!tableData?.columns?.length || !tableData?.rows?.length) return null;
  const { columns, rows } = tableData;
  return (
    <div className="cw-tbl-wrap">
      <div className="cw-tbl-hdr">
        <Icon.Table/>
        <span style={{ fontSize:"10px", color:"rgba(255,255,255,.3)", fontFamily:"'JetBrains Mono',monospace" }}>
          {columns.length} cols
        </span>
        <span className="cw-tbl-badge">{rows.length} row{rows.length !== 1 ? "s" : ""}</span>
      </div>
      <table className="cw-tbl">
        <thead>
          <tr>
            {columns.map((c,i) => (
              <th key={i}>{c.replace(/_/g," ").replace(/\b\w/g, x=>x.toUpperCase())}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {columns.map((col, ci) => {
                const v = row[col];
                const display = v !== null && v !== undefined ? String(v) : "—";
                const cls = [isNumCol(col)?"num":"", colClass(col,v)].filter(Boolean).join(" ");
                return <td key={ci} className={cls}>{display}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ─── Main Widget ────────────────────────────────────────────────── */
export default function ChatWidget({
  apiUrl      = "http://localhost:5000",
  title       = "AI Assistant",
  subtitle    = "● Online · Ready",
  position    = "bottom-right",
  welcomeText = "Hello! How can I help you today?",
}) {
  const [open, setOpen]         = useState(false);
  const [closing, setClosing]   = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput]       = useState("");
  const [typing, setTyping]     = useState(false);
  const [showNotif, setNotif]   = useState(true);
  const [notifMsg, setNotifMsg] = useState("👋 Ask me anything!");
  const [nextOpts, setNextOpts] = useState(null);
  const [menuTree, setMenuTree] = useState([]);
  const [personCtx, setPersonCtx] = useState(null);

  const sessionId  = useRef("s_" + Math.random().toString(36).slice(2)).current;
  const endRef     = useRef(null);
  const inputRef   = useRef(null);
  const sendingRef = useRef(false);

  useEffect(() => { inject(); }, []);

  useEffect(() => {
    (async () => {
      try {
        const res  = await axios.get(apiUrl + "/status");
        const msg  = res.data.welcomeMessage || welcomeText;
        const tree = res.data.menuTree || [];
        setMessages([{ role:"bot", text:msg, ts:ts() }]);
        setMenuTree(tree);
        if (tree.length) setNextOpts({ type:"menu", options:tree.map(t=>({label:t.label,query:t.query})), showBackToMenu:false });
        setNotifMsg(msg.length > 65 ? msg.slice(0,63)+"…" : msg);
      } catch {
        setMessages([{ role:"bot", text:welcomeText, ts:ts() }]);
      }
    })();
    const t = setTimeout(() => setNotif(false), 6000);
    return () => clearTimeout(t);
  }, [apiUrl]);

  useEffect(() => {
    const t = setTimeout(() => endRef.current?.scrollIntoView({ behavior:"smooth", block:"start" }), 60);
    return () => clearTimeout(t);
  }, [messages, typing]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 380);
  }, [open]);

  const rootMenu = useCallback(() =>
    menuTree.length ? { type:"menu", options:menuTree.map(t=>({label:t.label,query:t.query})), showBackToMenu:false } : null,
  [menuTree]);

  const openWidget  = () => { setClosing(false); setOpen(true); setNotif(false); };
  const closeWidget = () => { setClosing(true); setTimeout(()=>{ setOpen(false); setClosing(false); }, 230); };

  const sendQuestion = useCallback(async (text) => {
    const q = (text || "").trim();
    if (!q || typing || sendingRef.current) return;
    sendingRef.current = true;
    setTyping(true);

    const histSnap = messages.map(m => ({ role:m.role==="user"?"user":"assistant", content:m.text }));
    setMessages(p => [...p, { role:"user", text:q, ts:ts() }]);
    setInput("");
    if (inputRef.current) { inputRef.current.value = ""; inputRef.current.style.height = "auto"; }
    setNextOpts(null);

    try {
      const res = await axios.post(apiUrl + "/chat", { question:q, history:histSnap, sessionId });
      const { answer, nextOptions:srv, tableData, askForPerson, personContext:pc } = res.data;

      if (pc)              setPersonCtx(pc);
      else if (askForPerson) setPersonCtx(null);

      const isAskPerson = !!askForPerson?.names?.length;

      setMessages(p => [...p, {
        role:"bot", text:answer,
        tableData:    tableData    || null,
        askForPerson: askForPerson || null,
        isAskPerson,
        ts: ts(),
      }]);

      if (isAskPerson) {
        setNextOpts({ type:"person_select", names:askForPerson.names, showBackToMenu:false });
      } else if (srv?.options?.length) {
        setNextOpts(srv);
      } else {
        setNextOpts(rootMenu());
      }
    } catch {
      setMessages(p => [...p, { role:"bot", text:"Something went wrong. Please try again.", ts:ts() }]);
      setNextOpts(rootMenu());
    } finally {
      setTyping(false);
      sendingRef.current = false;
    }
  }, [typing, messages, apiUrl, sessionId, rootMenu]);

  const handleKey = e => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendQuestion(input); }
  };
  const handleChange = e => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 88) + "px";
  };

  const isRight  = position !== "bottom-left";
  const posClass = isRight ? "right" : "left";
  const showChips = !typing && nextOpts;
  const isPersonSel = nextOpts?.type === "person_select";

  const chipLabel =
    isPersonSel                       ? "SELECT STUDENT"     :
    nextOpts?.type === "menu"         ? "EXPLORE TOPICS"     :
    nextOpts?.type === "children"     ? (nextOpts.parentLabel||"CHOOSE ONE").toUpperCase() :
    nextOpts?.type === "child_detail" ? ("MORE IN "+(nextOpts.parentLabel||"")).toUpperCase() :
                                        "RELATED";

  return (
    <>
      {(open || closing) && (
        <div
          className={`cw-win ${posClass} ${closing?"close":"open"}`}
          style={{ right:isRight?"26px":"auto", left:isRight?"auto":"26px" }}
        >
          {/* Header */}
          <div className="cw-hdr">
            <div className="cw-hdr-icon">
              <Icon.Bot s={15}/>
              <div className="cw-dot"/>
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div className="cw-hdr-name">{title}</div>
              <div className="cw-hdr-sub">{subtitle}</div>
            </div>
            <button className="cw-hdr-close" onClick={closeWidget}><Icon.X s={12}/></button>
          </div>

          {/* Person badge */}
          {personCtx && (
            <div style={{ padding:"8px 12px 4px" }}>
              <div className="cw-pb">
                <span className="cw-pb-icon"><Icon.Person/></span>
                <span className="cw-pb-name">{personCtx.name}</span>
                {personCtx.table && (
                  <>
                    <span className="cw-pb-sep">·</span>
                    <span className="cw-pb-sub">{personCtx.table}</span>
                  </>
                )}
                <button
                  className="cw-pb-clear"
                  onClick={() => { setPersonCtx(null); setNextOpts(null); sendQuestion("change person"); }}
                  title="Change student"
                >
                  <Icon.X s={11}/>
                </button>
              </div>
            </div>
          )}

          {/* Messages */}
          <div className="cw-msgs">
            {messages.map((msg, i) => (
              <div key={i} className={`cw-grp ${msg.role==="user"?"user":"bot"}`}>
                <div className="cw-av-row">
                  <div className={`cw-av ${msg.role==="user"?"user":"bot"}`}>
                    {msg.role==="bot" ? <Icon.Bot s={11}/> : "You"}
                  </div>
                  <span className="cw-sender">{msg.role==="bot" ? title : "You"}</span>
                </div>
                <div className={`cw-bbl ${msg.role==="user"?"user":"bot"}${msg.isAskPerson?" ask-person":""}`}>
                  {msg.text}
                  {msg.tableData && <DataTable tableData={msg.tableData}/>}
                </div>
                <div className="cw-ts">{msg.ts}</div>
              </div>
            ))}

            {typing && (
              <div className="cw-typing">
                <div className="cw-av bot"><Icon.Bot s={11}/></div>
                <div className="cw-typing-bbl"><TypingDots color="#818cf8"/></div>
              </div>
            )}

            {/* Chips */}
            {showChips && (
              <div className="cw-chips">
                <div className="cw-chips-lbl">
                  <div className="cw-chips-lbl-txt"><Icon.Spark/>{chipLabel}</div>
                  <div className="cw-chips-line"/>
                </div>

                {isPersonSel ? (
                  <NameChips names={nextOpts.names} onSelect={n => sendQuestion(n)}/>
                ) : (
                  <div className="cw-chip-list">
                    {nextOpts.options.map((opt, i) => (
                      <button
                        key={`${opt.query}-${i}`}
                        className="cw-chip"
                        style={{ animationDelay:`${i*0.06}s` }}
                        onClick={() => sendQuestion(opt.query)}
                      >
                        <div className="cw-chip-n">{i+1}</div>
                        <span className="cw-chip-txt">{opt.label}</span>
                        <div className="cw-chip-arr"><Icon.ChevR/></div>
                      </button>
                    ))}
                  </div>
                )}

                {nextOpts.showBackToMenu && (
                  <button className="cw-back-btn" onClick={() => setNextOpts(rootMenu())}>
                    <Icon.ChevL/> Back to menu
                  </button>
                )}
              </div>
            )}

            <div ref={endRef} style={{ height:"1px", flexShrink:0 }}/>
            <div style={{ height:"6px", flexShrink:0 }}/>
          </div>

          {/* Input */}
          <div className="cw-inp-zone">
            {typing && <div className="cw-think-bar"/>}
            <div className="cw-inp-row">
              <textarea
                ref={inputRef}
                className="cw-ta"
                rows={1}
                value={input}
                onChange={handleChange}
                onKeyDown={handleKey}
                placeholder={typing ? "AI is thinking…" : "Ask me anything…"}
                disabled={typing}
              />
              <button
                className="cw-send-btn"
                onClick={() => sendQuestion(input)}
                disabled={!input.trim() || typing}
              >
                <Icon.Send/>
              </button>
            </div>
            <div className="cw-hint">
              <span className="cw-hint-l">↵ send · shift+↵ newline</span>
              <span className="cw-hint-r">POWERED BY AI</span>
            </div>
          </div>
        </div>
      )}

      {/* FAB */}
      <div className={`cww ${posClass}`}>
        {showNotif && !open && <div className="cw-notif">{notifMsg}</div>}
        <button
          className="cw-fab"
          onClick={open ? closeWidget : openWidget}
          aria-label={open ? "Close chat" : "Open chat"}
        >
          <div className="cw-fab-ping"/>
          {open ? <Icon.X s={17}/> : <Icon.Chat s={20}/>}
        </button>
      </div>
    </>
  );
}