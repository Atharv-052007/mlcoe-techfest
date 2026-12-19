// Pointer capture on touch keeps events on the original letter during a swipe.
const SKEW_TAN = Math.tan(Math.PI / 30);

export function wordmarkEffects() {
  const heading = document.querySelector<HTMLElement>("#home h1");
  const mark = document.querySelector<HTMLElement>(".footerMark");
  if (!heading || !mark) return;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  let letter: HTMLElement | null = null;
  let markBox: DOMRect | null = null;
  let revealing = false;
  let release = 0;
  let fade = 0;

  const headingEl = heading;
  const markEl = mark;

  function cacheMarkBox() {
    markBox = markEl.getBoundingClientRect();
  }
  function invalidateMarkBox() {
    markBox = null;
  }
  function resetLetter() {
    letter?.classList.remove("stretch");
    letter = null;
  }
  function stretch(event: PointerEvent) {
    if (!event.isPrimary) return;
    clearTimeout(release);
    const target =
      event.pointerType === "mouse"
        ? event.target instanceof Element
          ? event.target
          : null
        : document.elementFromPoint(event.clientX, event.clientY);
    const next = target?.closest<HTMLElement>("h1 span") ?? null;
    if (next === letter) return;
    resetLetter();
    if (next && headingEl.contains(next)) {
      letter = next;
      letter.classList.add("stretch");
    }
  }
  function reveal(event: PointerEvent) {
    if (!event.isPrimary) return;
    clearTimeout(fade);
    const box = (markBox ??= markEl.getBoundingClientRect());
    const y = event.clientY - box.top;
    const x = event.clientX - box.left - (box.height - y) * SKEW_TAN;
    markEl.style.setProperty("--lens", `${x}px ${y}px`);
    if (!revealing) {
      revealing = true;
      markEl.classList.add("revealing");
      markEl.classList.remove("sweeping");
    }
  }
  function hide() {
    revealing = false;
    markEl.classList.remove("revealing");
  }

  mark.addEventListener("pointerenter", cacheMarkBox, options);
  window.addEventListener("resize", invalidateMarkBox, options);
  window.addEventListener("scroll", invalidateMarkBox, options);

  for (const type of ["pointerdown", "pointermove"] as const) {
    heading.addEventListener(type, stretch, options);
    mark.addEventListener(type, reveal, options);
  }
  for (const type of ["pointerup", "pointerleave", "pointercancel"] as const) {
    heading.addEventListener(
      type,
      (e) => {
        if (type === "pointerup" && e.pointerType === "mouse") return;
        clearTimeout(release);
        release = window.setTimeout(resetLetter, e.pointerType === "touch" ? 260 : 0);
      },
      options
    );
    mark.addEventListener(
      type,
      (e) => {
        if (type === "pointerleave" || type === "pointercancel") {
          invalidateMarkBox();
        }
        if (type === "pointerup" && e.pointerType === "mouse") return;
        clearTimeout(fade);
        fade = window.setTimeout(hide, e.pointerType === "touch" ? 700 : 0);
      },
      options
    );
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry?.isIntersecting && matchMedia("(hover: none)").matches) {
        mark.classList.add("sweeping");
        observer.disconnect();
      }
    },
    { threshold: 0.45 }
  );
  observer.observe(mark);
  return () => {
    listeners.abort();
    observer.disconnect();
    clearTimeout(release);
    clearTimeout(fade);
    markBox = null;
    resetLetter();
    hide();
    mark.classList.remove("sweeping");
    mark.style.removeProperty("--lens");
  };
}
