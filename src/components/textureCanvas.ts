// Textures created inside a render worker have no DOM, so they are painted
// on an OffscreenCanvas instead. Both canvas kinds expose the same 2d
// surface and work as WebGL texture sources; the DOM lib types the
// OffscreenCanvas 2d context as a loose union, hence the cast.
export function textureCanvas(): HTMLCanvasElement {
  return (typeof document === "undefined"
    ? new OffscreenCanvas(1, 1)
    : document.createElement("canvas")) as HTMLCanvasElement;
}

export function context2d(canvas: HTMLCanvasElement | OffscreenCanvas) {
  return canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
}
