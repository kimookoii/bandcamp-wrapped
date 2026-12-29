"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { Feature } from "@/components/features";

export type Slide = Feature & { meta: string };

export function Slideshow({
  slides,
  finale,
  onClose,
}: {
  slides: Slide[];
  /** Last slide: the poster and its download button. */
  finale: ReactNode;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = slides.length + 1;
  const slide = slides[index];

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, total - 1)), [total]);
  const previous = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);

  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      node?.close();
    };
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if ((e.target as HTMLElement).closest("input")) return;
    if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") previous();
    else if (e.key === " " && !(e.target as HTMLElement).closest("button, a, summary")) {
      e.preventDefault();
      setPaused((p) => !p);
    }
  }

  return (
    <dialog
      ref={dialog}
      className={`slideshow${paused ? " is-paused" : ""}`}
      aria-label="Your Wrapped"
      onKeyDown={onKeyDown}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="slideshow-bar">
        <div className="slideshow-progress" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={i < index || i === total - 1 && i === index ? "done" : ""}>
              {/* The bar's own animation is the timer, so pausing one pauses both. */}
              {i === index && i < total - 1 && <i onAnimationEnd={next} />}
            </span>
          ))}
        </div>
        <div className="slideshow-tools">
          <span className="wordmark">Bandcamp Wrapped <i>Unofficial</i></span>
          <span className="slideshow-count">{index + 1} / {total}</span>
          {slide && (
            <button className="autoplay-toggle" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"}>
              {paused ? <Play size={20} /> : <Pause size={20} />}
            </button>
          )}
          <button onClick={onClose} aria-label="Close and view the full report">
            <X size={22} />
          </button>
        </div>
      </div>

      <div className="slideshow-stage" key={index} aria-live="polite">
        {slide ? (
          <article className="lead">
            <div className="lead-art">{slide.art}</div>
            <div className="lead-text">
              <p className="meta"><b>{slide.section}</b> · {slide.meta}</p>
              <h2>{slide.title}</h2>
              <p className="deck">{slide.deck}</p>
              {slide.detail}
            </div>
          </article>
        ) : (
          finale
        )}
      </div>

      <div className="slideshow-nav">
        <button onClick={previous} disabled={index === 0}>
          <ChevronLeft size={18} /> Previous
        </button>
        {index < total - 1 ? (
          <button onClick={next}>
            Next <ChevronRight size={18} />
          </button>
        ) : (
          <button onClick={onClose}>
            View the full report <ChevronRight size={18} />
          </button>
        )}
      </div>
    </dialog>
  );
}
