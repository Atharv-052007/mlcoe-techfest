// Render worker: the whole WebGL timeline (scene building, GLB parsing,
// animation mixing, culling and drawing) runs here on an OffscreenCanvas,
// so none of that JavaScript competes with touch scrolling on the main
// thread. The main thread only sends the playhead, size and active state.
import { createCity } from "./city";
import { cityModels } from "./cityModels";
import type { WorkerSigns } from "./eventSigns";

type City = NonNullable<ReturnType<typeof createCity>>;

type WorkerMessage = {
  type: string;
  canvas?: OffscreenCanvas;
  mobile?: boolean;
  signs?: WorkerSigns;
  size?: { width: number; height: number; pixelRatio: number };
  active?: boolean;
  value?: number;
  ascent?: number;
  runProgress?: number;
};

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<WorkerMessage>) => void) | null;
  postMessage: (message: unknown) => void;
  close: () => void;
};

let city: City | undefined;
let models: ReturnType<typeof cityModels> | undefined;

scope.onmessage = event => {
  const data = event.data;
  switch (data.type) {
    case "init": {
      if (!data.canvas || city) return;
      data.canvas.addEventListener("webglcontextlost", () => {
        scope.postMessage({ type: "failed" });
      }, { once: true });
      models = cityModels(data.mobile);
      void models.preload();
      city = createCity(
        data.canvas,
        models,
        () => {},
        name => scope.postMessage({ type: "error", name }),
        data.signs
      );
      if (!city) {
        scope.postMessage({ type: "failed" });
        return;
      }
      if (data.size) city.updateSize(data.size.width, data.size.height, data.size.pixelRatio);
      if (data.active) city.setActive(true);
      scope.postMessage({ type: "ready" });
      void city.assetsReady.then(() => scope.postMessage({ type: "assetsReady" }));
      break;
    }
    case "size":
      if (data.size) city?.updateSize(data.size.width, data.size.height, data.size.pixelRatio);
      break;
    case "active":
      city?.setActive(!!data.active);
      break;
    case "move":
      city?.move(data.value ?? 0, data.ascent ?? 0, data.runProgress ?? data.value ?? 0);
      break;
    case "night":
      city?.setNight(data.value ?? 0);
      break;
    case "dispose":
      city?.dispose();
      city = undefined;
      models?.dispose();
      models = undefined;
      scope.close();
      break;
  }
};
