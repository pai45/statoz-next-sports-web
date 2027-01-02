"use client";
import { Children, isValidElement, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useLateEntrance } from "@/shared/hooks";
import { dealt } from "./feed-parts";
import styles from "./home-feed.module.css";

const slideKey = (id: string) => `statoz.next.sports-web.rail-slide.${id}`;
/** Mouse travel (px) before a press turns into a drag, so plain clicks still reach the cards. */
const DRAG_THRESHOLD = 6;

function saveSlide(id: string, index: number) {
  try {
    sessionStorage.setItem(slideKey(id), String(index));
  } catch { }
}

function scrollBehavior(): ScrollBehavior {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
}

/** Distance between the start edges of neighbouring slides. */
function slideStep(rail: HTMLElement) {
  const first = rail.children[0] as HTMLElement | undefined;
  if (!first) return 0;
  return first.getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 0);
}

/** Whole slides that fit in the rail at once. */
function visibleSlides(rail: HTMLElement) {
  const step = slideStep(rail);
  if (!step) return 1;
  const style = getComputedStyle(rail);
  const inner = rail.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const gap = parseFloat(style.columnGap) || 0;
  return Math.max(1, Math.floor((inner + gap + 1) / step));
}

/** One line of small cards to drag, swipe or step through. It opens where you left it. */
export function Rail({ id, title, noun, heading, children }: { /** Under what its place is kept. */ id: string; title: string; /** What one card is. */ noun: string; heading: ReactNode; children: ReactNode }) {
    const cards = Children.toArray(children).filter(isValidElement);
    const rail = useRef<HTMLDivElement>(null);
    const entrance = useLateEntrance(`rail:${id}`);
    const drag = useRef<{ pointer: number; x: number; left: number; moved: boolean } | null>(null);
    const swallowClick = useRef(false);
    const release = useRef(0);
    const [active, setActive] = useState(0);
    const [visible, setVisible] = useState(1);
    // One indicator per resting position, so a wide rail showing three cards gets fewer dots.
    const stops = Math.max(1, cards.length - visible + 1);
    const current = Math.min(active, stops - 1);
    const ids = cards.map(card => card.key).join(",");

    useEffect(() => {
        const node = rail.current;
        if (!node) return;
        let saved = 0;
        try {
            saved = Number(sessionStorage.getItem(slideKey(id))) || 0;
        } catch { }
        const measure = () => setVisible(visibleSlides(node));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);
        const frame = requestAnimationFrame(() => {
            node.scrollLeft = Math.max(0, Math.min(saved, cards.length - 1)) * slideStep(node);
        });
        return () => { cancelAnimationFrame(frame); observer.disconnect(); };
    }, [id, ids, cards.length]);

    if (!cards.length)
        return null;

    function show(index: number) {
        const node = rail.current;
        if (!node) return;
        const next = Math.max(0, Math.min(stops - 1, index));
        node.scrollTo({ left: next * slideStep(node), behavior: scrollBehavior() });
        setActive(next);
        saveSlide(id, next);
    }

    function startDrag(e: PointerEvent<HTMLDivElement>) {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        drag.current = { pointer: e.pointerId, x: e.clientX, left: e.currentTarget.scrollLeft, moved: false };
    }

    function moveDrag(e: PointerEvent<HTMLDivElement>) {
        const state = drag.current;
        if (!state || state.pointer !== e.pointerId) return;
        const node = e.currentTarget;
        const dx = e.clientX - state.x;
        if (!state.moved) {
            if (Math.abs(dx) < DRAG_THRESHOLD) return;
            state.moved = true;
            release.current += 1;
            node.setPointerCapture(e.pointerId);
            node.dataset.dragging = "true";
            window.getSelection()?.removeAllRanges();
        }
        node.scrollLeft = state.left - dx;
    }

    function endDrag(e: PointerEvent<HTMLDivElement>) {
        const state = drag.current;
        if (!state || state.pointer !== e.pointerId) return;
        drag.current = null;
        if (!state.moved) return;
        const node = e.currentTarget;
        // The click that follows a drag must not open a card.
        swallowClick.current = true;
        setTimeout(() => { swallowClick.current = false; }, 0);
        // Lean towards the drag direction so a short flick still moves one card.
        const step = slideStep(node);
        const travelled = node.scrollLeft - state.left;
        const target = step ? Math.round(node.scrollLeft / step + Math.sign(travelled) * 0.35) : 0;
        // Snapping stays off until the glide ends, or it would jump to the nearest card mid-way.
        const token = release.current;
        const resume = () => { if (release.current === token && !drag.current) delete node.dataset.dragging; };
        node.addEventListener("scrollend", resume, { once: true });
        setTimeout(resume, 700);
        show(target);
    }

    return <section ref={entrance} aria-label={title} aria-roledescription="carousel">
    {heading}
    <div className={styles.rail} ref={rail} tabIndex={0}
      role="group" aria-label={`${title} cards`}
      onKeyDown={e => { if (e.target !== e.currentTarget) return; if (e.key === "Home" || e.key === "End") { e.preventDefault(); show(e.key === "Home" ? 0 : stops-1); } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1));
      } }}
      onScroll={e => { const step = slideStep(e.currentTarget); if (!step) return; const index = Math.max(0, Math.min(stops - 1, Math.round(e.currentTarget.scrollLeft / step))); if (index !== current) {
        setActive(index);
        saveSlide(id, index);
      } }}
      onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      onDragStart={e => e.preventDefault()}
      onClickCapture={e => { if (swallowClick.current) {
        e.preventDefault();
        e.stopPropagation();
        swallowClick.current = false;
      } }}>
      {cards.map((card, index) => <div className={styles.slide} key={card.key} style={dealt(index)}>{card}</div>)}
    </div>{stops > 1 && <div className={styles.stops}>{Array.from({ length: stops }, (_, i) => <button type="button" key={i} aria-label={`Show ${noun} ${i + 1}`} aria-current={i === current ? "true" : undefined} onClick={() => show(i)}/>)}</div>}
  </section>;
}
