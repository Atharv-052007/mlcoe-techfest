import { useEffect } from "react";

// A touch release can produce a click after a carousel, sticky control or
// scroll animation has moved under the finger. Never cancel native scrolling.
export function useRegistrationIntent() {
  useEffect(() => {
    const control = (target: EventTarget | null) => target instanceof Element
      ? target.closest<HTMLElement>('[data-register], a[href="/register"], a[href^="/register/"]') : null;
    let press: { target: HTMLElement | null; x: number; y: number; scroll: number; cancelled: boolean } | undefined;
    const down = (event: PointerEvent) => {
      if (!event.isPrimary) {
        if (press) press.cancelled = true;
        return;
      }
      press = { target: control(event.target), x: event.clientX, y: event.clientY, scroll: window.scrollY, cancelled: false };
    };
    const cancel = () => { if (press) press.cancelled = true; };
    const click = (event: MouseEvent) => {
      const start = press;
      press = undefined;
      // Keyboard, assistive technology and programmatic activation have no pointer gesture.
      if (!event.detail || !start) return;
      const target = control(event.target);
      if (!target) return;
      if (start.cancelled || start.target !== target || Math.abs(window.scrollY-start.scroll) > 10 ||
          Math.hypot(event.clientX-start.x,event.clientY-start.y) > 10) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("click", click, true);
    };
  }, []);
}
