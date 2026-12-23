"use client";

import { useEffect, useState } from "react";
import type { Dictionary } from "@/i18n/en";
import { ChatThread, useChat, type ChatItem } from "@/components/chat-thread";
import { ChatIcon, CloseIcon } from "@/components/icons";

const OPEN_EVENT = "keza-chat-open";
const FLAG = "keza_chat_started";

/** Button placed in a page (such as the homepage hero) that opens the chat window. */
export function OpenChatButton({ label, className }: { label: string; className?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}><ChatIcon size={18} /> {label}</button>;
}

export function LiveChat({ lang, t, errors }: { lang: string; t: Dictionary["chat"]; errors: Dictionary["validation"] }) {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false); // visitors who never chatted cause no server requests
  const [unread, setUnread] = useState(0);
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage is only readable after mounting
      if (localStorage.getItem(FLAG)) setStarted(true);
    } catch {}
    const show = () => { setOpen(true); setUnread(0); };
    window.addEventListener(OPEN_EVENT, show);
    return () => window.removeEventListener(OPEN_EVENT, show);
  }, []);

  const { messages, add } = useChat("/api/chat", { enabled: started, every: open ? 3000 : 15000, onIncoming: (n, first) => { if (!open && !first) setUnread((u) => u + n); } });

  async function send(text: string) {
    setError(null);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, phone: messages.length ? "" : phone, lang }) });
      const j = (await r.json()) as { message?: ChatItem; error?: string };
      if (r.ok && j.message) {
        add([j.message]);
        setStarted(true);
        try { localStorage.setItem(FLAG, "1"); } catch {}
        return true;
      }
      setError((errors as Record<string, string>)[j.error ?? ""] ?? errors.generic);
    } catch {
      setError(errors.generic);
    }
    return false;
  }

  if (!open) {
    return (
      <button type="button" aria-label={t.open} onClick={() => { setOpen(true); setUnread(0); }} className="fixed bottom-[5.6rem] right-5 z-40 inline-flex h-14 min-w-14 items-center justify-center gap-2 rounded-full border border-gold bg-ink sm:px-5 text-sm font-medium text-gold-light shadow-lg transition hover:bg-charcoal sm:bottom-[6.2rem] sm:right-7">
        <ChatIcon size={24} /> <span className="hidden sm:inline">{t.open}</span>
        {unread > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-gold px-2 py-0.5 text-xs text-ink">{unread}</span>}
      </button>
    );
  }
  return (
    <section role="dialog" aria-label={t.title} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
      className="fixed inset-x-3 bottom-3 z-[60] flex h-[min(34rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-2xl border border-gold/50 bg-charcoal shadow-2xl sm:left-auto sm:right-7 sm:bottom-7 sm:w-96">
      <header className="flex items-start justify-between gap-3 border-b border-line p-4">
        <div><h2 className="font-display text-2xl font-semibold text-white">{t.title}</h2><p className="text-xs text-mist">{t.subtitle}</p></div>
        <button type="button" aria-label={t.close} onClick={() => setOpen(false)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-white hover:border-gold"><CloseIcon size={18} /></button>
      </header>
      <ChatThread messages={messages} intro={<p className="text-sm leading-relaxed text-mist">{t.intro}</p>} input={t.input} sendLabel={t.send} send={send} error={error}>
        {messages.length === 0 && <input type="tel" autoComplete="tel" maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t.phone} aria-label={t.phone} className="a-field mb-2 !text-base" />}
      </ChatThread>
    </section>
  );
}
