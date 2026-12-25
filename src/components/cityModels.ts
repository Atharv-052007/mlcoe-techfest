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

  function prepare(name: Model) {
    const existing = downloads.get(name);
    if (existing) return existing;
    const bytes = fetch(`/${name}.glb`, { signal, priority: "low" })
      .then(response => response.ok ? response.arrayBuffer() : null)
      .catch(() => null);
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
    // A failed speculative request gets another chance when the scene needs it.
    return bytes ? loader.parseAsync(bytes, "/") : loader.loadAsync(`/${name}.glb`);
  }

  return { mobile, preload, load, dispose: () => controller.abort() };
}
