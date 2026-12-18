// Pointer capture on touch keeps events on the original letter during a swipe.
export function wordmarkEffects() {
  const heading = document.querySelector<HTMLElement>("#home h1")!;
  const mark = document.querySelector<HTMLElement>(".footerMark")!;
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  let letter: HTMLElement | null = null;
  let release = 0;
  let fade = 0;

  function resetLetter() {
    letter?.classList.remove("stretch");
    letter = null;
  }
  function stretch(event: PointerEvent) {
    if (!event.isPrimary) return;
    clearTimeout(release);
    const next = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("h1 span");
    if (next === letter) return;
    resetLetter();
    if (next && heading.contains(next)) {
      letter = next;
      letter.classList.add("stretch");
    }
  }
  function reveal(event: PointerEvent) {
    if (!event.isPrimary) return;
    clearTimeout(fade);
    const box = mark.getBoundingClientRect();
    const y = event.clientY - box.top;
    const x = event.clientX - box.left - (box.height - y) * Math.tan(Math.PI / 30);
    mark.style.setProperty("--lens", x + "px " + y + "px");
    mark.classList.add("revealing");
    mark.classList.remove("sweeping");
  }
  function hide() {
    mark.classList.remove("revealing");
  }
  for (const type of ["pointerdown", "pointermove"] as const) {
    heading.addEventListener(type, stretch, options);
    mark.addEventListener(type, reveal, options);
  }
  for (const type of ["pointerup", "pointerleave", "pointercancel"] as const) {
    heading.addEventListener(type, e => {
      if (type === "pointerup" && e.pointerType === "mouse") return;
      clearTimeout(release);
      release = window.setTimeout(resetLetter, e.pointerType === "touch" ? 260 : 0);
    }, options);
    mark.addEventListener(type, e => {
      if (type === "pointerup" && e.pointerType === "mouse") return;
      clearTimeout(fade);
      fade = window.setTimeout(hide, e.pointerType === "touch" ? 700 : 0);
    }, options);
  }
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && matchMedia("(hover:none)").matches) {
      mark.classList.add("sweeping");
      observer.disconnect();
    }
  }, {threshold:.45});
  observer.observe(mark);
  return () => {
    listeners.abort();
    observer.disconnect();
    clearTimeout(release);
    clearTimeout(fade);
    resetLetter();
    hide();
    mark.classList.remove("sweeping");
    mark.style.removeProperty("--lens");
  };
}
