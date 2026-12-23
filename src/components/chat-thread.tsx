"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export type ChatItem = { id: number; mine: boolean; body: string; at: string };

const merge = (a: ChatItem[], b: ChatItem[]) => (b.length ? [...new Map([...a, ...b].map((m) => [m.id, m])).values()].sort((x, y) => x.id - y.id) : a);

/** Loads a conversation and keeps it fresh. Pauses while the browser tab is hidden. */
export function useChat(url: string, { enabled, every, onIncoming }: { enabled: boolean; every: number; onIncoming?: (n: number, first: boolean) => void }) {
  const [messages, setMessages] = useState<ChatItem[]>([]);
  const last = useRef(0);
  const cb = useRef(onIncoming);
  useEffect(() => {
    cb.current = onIncoming;
  });
  const add = useCallback((items: ChatItem[]) => {
    for (const m of items) last.current = Math.max(last.current, m.id);
    setMessages((old) => merge(old, items));
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      clearTimeout(timer);
      if (!document.hidden) {
        try {
          const first = last.current === 0;
          const r = await fetch(`${url}?after=${last.current}`, { cache: "no-store" });
          if (r.ok && !stop) {
            const items = (await r.json()).messages as ChatItem[];
            const fresh = items.filter((m) => !m.mine && m.id > last.current).length;
            add(items);
            if (fresh) cb.current?.(fresh, first);
          }
        } catch {
          /* offline: try again on the next tick */
        }
      }
      if (!stop) timer = setTimeout(tick, every);
    };
    const wake = () => !document.hidden && void tick();
    void tick();
    document.addEventListener("visibilitychange", wake);
    return () => {
      stop = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [url, enabled, every, add]);
  return { messages, add };
}

const time = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Kigali", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export function ChatThread({ messages, intro, children, input, send, sendLabel, error }: {
  messages: ChatItem[]; intro?: ReactNode; children?: ReactNode; input: string; sendLabel: string; error: string | null;
  /** Resolves true when the message was delivered; otherwise the typed text is kept. */
  send: (text: string) => Promise<boolean>;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [messages.length]);
  async function submit() {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    if (await send(body)) setText("");
    setBusy(false);
  }
  return (
    <>
      <div ref={box} role="log" aria-live="polite" className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {intro}
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${m.mine ? "rounded-br-sm bg-gold text-ink" : "rounded-bl-sm border border-line bg-coal text-white"}`}>
              <p className="whitespace-pre-wrap break-words">{m.body}</p>
              <p className={`mt-1 text-[0.68rem] ${m.mine ? "text-ink/70" : "text-mist"}`}>{time(m.at)}</p>
            </div>
          </div>
        ))}
      </div>
      <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        {children}
        {error && <p role="alert" className="mb-2 text-sm text-red-300">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={2000} placeholder={input} aria-label={input}
            className="a-field min-w-0 flex-1 resize-none !text-base"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit(); } }}
          />
          <button type="submit" disabled={busy || !text.trim()} className="a-btn-gold">{sendLabel}</button>
        </div>
      </form>
    </>
  );
}
