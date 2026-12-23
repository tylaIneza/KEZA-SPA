"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CloseIcon, DownloadIcon, ZoomIcon } from "@/components/icons";

type Props = { src: string; alt: string; enlargeLabel: string; downloadLabel: string; closeLabel: string };

/** Menu image with a full-screen viewer (tap to zoom, scroll/drag to pan) and a download button. */
export function MenuViewer({ src, alt, enlargeLabel, downloadLabel, closeLabel }: Props) {
  const [open, setOpen] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group relative block w-full overflow-hidden rounded-2xl border border-gold/40 shadow-[0_30px_80px_-40px_rgba(214,165,42,0.6)]"
        aria-label={enlargeLabel}
      >
        <Image src={src} alt={alt} width={853} height={1280} sizes="(min-width: 1024px) 480px, 100vw" className="h-auto w-full" priority />
        <span className="absolute inset-0 flex items-end justify-center bg-gradient-to-t from-ink/70 via-transparent to-transparent pb-6 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          <span className="inline-flex items-center gap-2 rounded-full bg-ink/90 px-4 py-2 text-sm text-gold-light ring-1 ring-gold/50">
            <ZoomIcon size={16} /> {enlargeLabel}
          </span>
        </span>
      </button>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <button type="button" onClick={() => setOpen(true)} className="btn-outline">
          <ZoomIcon size={17} /> {enlargeLabel}
        </button>
        <a href={src} download="KEZA-SPA-Menu.jpg" className="btn-gold">
          <DownloadIcon size={17} /> {downloadLabel}
        </a>
      </div>

      <dialog
        ref={dialogRef}
        onClose={() => {
          setOpen(false);
          setZoomed(false);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-0 text-white backdrop:bg-black/80"
        aria-label={alt}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-ink/90 px-4 py-3 backdrop-blur">
          <button type="button" onClick={() => setZoomed((z) => !z)} className="inline-flex items-center gap-2 text-sm text-gold-light">
            <ZoomIcon size={18} /> {zoomed ? "100%" : "200%"}
          </button>
          <div className="flex items-center gap-2">
            <a href={src} download="KEZA-SPA-Menu.jpg" className="inline-flex h-10 items-center gap-2 rounded-full border border-line px-4 text-sm text-white">
              <DownloadIcon size={16} /> <span className="hidden sm:inline">{downloadLabel}</span>
            </a>
            <button type="button" onClick={() => setOpen(false)} className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line" aria-label={closeLabel} autoFocus>
              <CloseIcon />
            </button>
          </div>
        </div>
        <div className="h-[calc(100dvh-65px)] overflow-auto overscroll-contain">
          {/* eslint-disable-next-line @next/next/no-img-element -- full-resolution original for zooming */}
          <img
            src={src}
            alt={alt}
            onClick={() => setZoomed((z) => !z)}
            className={`mx-auto block cursor-zoom-in select-none ${zoomed ? "w-[200%] max-w-none cursor-zoom-out sm:w-[1706px]" : "h-auto max-h-full w-auto max-w-full"}`}
          />
        </div>
      </dialog>
    </div>
  );
}
