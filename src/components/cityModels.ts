import type { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

type Model = "street-runner" | "avenue" | "lantern-tower" | "shrine-cup";

// Keep the original GLBs. Share each in-flight download with the decoder,
// without importing Three.js or creating a WebGL context on the first screen.
// A render worker has no matchMedia, so the main thread passes its result in.
export function cityModels(mobileOverride?: boolean) {
  const mobile = mobileOverride ?? (typeof matchMedia !== "undefined" &&
    matchMedia("(pointer: coarse), (max-width: 760px)").matches);
  const controller = new AbortController();
  const { signal } = controller;
  const downloads = new Map<Model, Promise<ArrayBuffer | null>>();

  async function download(name: Model, retry: boolean) {
    const timeout = new AbortController();
    const abort = () => timeout.abort();
    signal.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(abort, 20000);
    try {
      signal.throwIfAborted();
      const response = await fetch(`/${name}.glb`, {
        signal: timeout.signal, cache: retry ? "reload" : "default",
        priority: name === "street-runner" || name === "avenue" ? "auto" : "low",
      });
      if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
      const bytes = await response.arrayBuffer();
      const header = new DataView(bytes);
      if (bytes.byteLength < 12 || header.getUint32(0,true) !== 0x46546c67 ||
          header.getUint32(4,true) !== 2 || header.getUint32(8,true) !== bytes.byteLength) {
        throw new Error(`Invalid or incomplete ${name}.glb`);
      }
      return bytes;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener("abort", abort);
    }
  }

  function prepare(name: Model) {
    const existing = downloads.get(name);
    if (existing) return existing;
    const bytes = download(name, false).catch(() => null);
    downloads.set(name, bytes);
    return bytes;
  }

  let decoding = false;
  async function preload() {
    await Promise.all([prepare("street-runner"), prepare("avenue")]);
    if (!signal.aborted && !decoding) void prepare("lantern-tower");
  }

  async function load(loader: GLTFLoader, name: Model) {
    decoding = true;
    const bytes = await prepare(name);
    downloads.delete(name);
    signal.throwIfAborted();
    if (bytes) {
      try { return await loader.parseAsync(bytes, "/"); }
      catch { signal.throwIfAborted(); }
    }
    // Bypass stale cache entries on the single recovery attempt.
    const fresh = await download(name, true);
    signal.throwIfAborted();
    return loader.parseAsync(fresh, "/");
  }

  return { mobile, preload, load, dispose: () => controller.abort() };
}
