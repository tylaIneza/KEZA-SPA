"use client";

import { useEffect, useRef, useState } from "react";
import { ChatThread, useChat, type ChatItem } from "@/components/chat-thread";
import { formatPhone } from "@/lib/phone";
import { whatsappLink } from "@/lib/whatsapp";

type Chat = { id: string; phone: string | null; language: string; unread: number; at: string; last: string; lastFromAdmin: boolean };

function usePoll(every: number) {
  const [data, setData] = useState<{ unread: number; chats: Chat[] } | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let stop = false;
    const load = () => fetch("/api/admin/chat", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && !stop) setData(j); }).catch(() => {});
    void load();
    const t = setInterval(load, every);
    return () => { stop = true; clearInterval(t); };
  }, [every, tick]);
  return { data, reload: () => setTick((n) => n + 1) };
}

function beep() {
  try {
    const ctx = new AudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g).connect(ctx.destination);
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    o.start();
    o.stop(ctx.currentTime + 0.5);
    o.onended = () => void ctx.close();
  } catch {}
}

/** Unread badge in the menu; plays a short sound when a client writes. Keeps working while the tab is in the background. */
export function ChatBadge() {
  const { data } = usePoll(8000);
  const seen = useRef<number | null>(null);
  const n = data?.unread;
  useEffect(() => {
    if (n == null) return;
    if (seen.current != null && n > seen.current) beep();
    seen.current = n;
  }, [n]);
  return n ? <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-medium text-ink">{n}</span> : null;
}

const when = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const nameOf = (c: Chat) => (c.phone ? formatPhone(c.phone) : `Visitor ${c.id.slice(-4).toUpperCase()}`);
const LANG: Record<string, string> = { en: "English", rw: "Kinyarwanda", fr: "French" };

function Conversation({ chat, onChange, onBack }: { chat: Chat; onChange: () => void; onBack: () => void }) {
  const url = `/api/admin/chat/${chat.id}`;
  const { messages, add } = useChat(url, { enabled: true, every: 3000, onIncoming: onChange });
  const [error, setError] = useState<string | null>(null);
  const [armed, setArmed] = useState(false);
  async function send(text: string) {
    setError(null);
    try {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      if (r.ok) {
        add([(await r.json()).message as ChatItem]);
        onChange();
        return true;
      }
      setError(r.status === 401 ? "You are signed out. Sign in again to reply." : "Not sent. Please try again.");
    } catch {
      setError("Not sent. Check your internet connection.");
    }
    return false;
  }
  async function remove() {
    const r = await fetch(url, { method: "DELETE" }).catch(() => null);
    if (!r?.ok) return setError("Not deleted. Please try again.");
    onBack();
    onChange();
  }
  return (
    <div className="flex h-[70dvh] min-h-96 flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line p-4 text-sm">
        <button type="button" className="a-btn-plain lg:hidden" onClick={onBack}>← All chats</button>
        <strong className="font-medium">{nameOf(chat)}</strong><span className="text-mist">{LANG[chat.language] ?? chat.language}</span>
        {chat.phone && <><a className="a-link" href={`tel:+${chat.phone}`}>Call</a><a className="a-link" target="_blank" rel="noopener noreferrer" href={whatsappLink(chat.phone)}>WhatsApp</a></>}
        <span className="ml-auto flex gap-3">
          {armed ? <><button type="button" className="a-btn-danger" onClick={remove}>Yes, delete chat</button><button type="button" className="a-btn-plain" onClick={() => setArmed(false)}>Keep</button></> : <button type="button" className="a-btn-plain" onClick={() => setArmed(true)}>Delete</button>}
        </span>
      </div>
      <ChatThread messages={messages} input="Write a reply…" sendLabel="Send" send={send} error={error} />
    </div>
  );
}

export function ChatInbox() {
  const { data, reload } = usePoll(4000);
  const [id, setId] = useState<string | null>(null);
  const chat = data?.chats.find((c) => c.id === id);
  if (!data) return <p className="text-mist">Loading chats…</p>;
  if (!data.chats.length) return <p className="a-card py-10 text-center text-sm text-mist">No chats yet. They appear here when a client writes on the website.</p>;
  return (
    <div className="a-card !p-0 lg:grid lg:grid-cols-[19rem_1fr]">
      <ul className={`max-h-[70dvh] overflow-y-auto border-line lg:block lg:border-r ${chat ? "hidden" : ""}`}>
        {data.chats.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => setId(c.id)} aria-current={c.id === id ? "true" : undefined} className={`block w-full cursor-pointer border-b border-line/60 p-4 text-left hover:bg-white/5 ${c.id === id ? "bg-gold/10" : ""}`}>
              <span className="flex items-center justify-between gap-2 text-sm"><strong className="font-medium">{nameOf(c)}</strong>{c.unread > 0 && <span className="rounded-full bg-gold px-2 py-0.5 text-xs text-ink">{c.unread}</span>}</span>
              <span className="mt-1 block truncate text-sm text-mist">{c.lastFromAdmin && "You: "}{c.last}</span>
              <span className="mt-1 block text-xs text-mist">{when(c.at)}</span>
            </button>
          </li>
        ))}
      </ul>
      {chat ? <Conversation key={chat.id} chat={chat} onChange={reload} onBack={() => setId(null)} /> : <p className="hidden items-center justify-center text-sm text-mist lg:flex">Choose a chat to read and reply.</p>}
    </div>
  );
}
