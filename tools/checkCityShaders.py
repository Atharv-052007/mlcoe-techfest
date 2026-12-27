"""Run from the repo root with Python Playwright, Chromium and local esbuild installed.

    python3 tools/checkCityShaders.py

Set CHROMIUM_PATH to use a local Chromium executable. No dev server is needed.
"""
import os
from pathlib import Path
import subprocess

from playwright.sync_api import sync_playwright


# Count actual links, including programs that replace an older one in the cache.
# Drive Three's animation callback by hand to make jumps and rewinds repeatable.
DRIVER = """
import { createCity } from './src/components/city';
import { cityModels } from './src/components/cityModels';

const canvas = document.querySelector('canvas');
const gl = canvas.getContext('webgl2', { antialias: false, stencil: false });
if (!gl) throw Error('WebGL2 unavailable');
if (window.disableParallel) {
  const getExtension = gl.getExtension.bind(gl);
  gl.getExtension = name => name === 'KHR_parallel_shader_compile' ? null : getExtension(name);
}
let links = 0;
const link = gl.linkProgram.bind(gl);
gl.linkProgram = program => { links++; link(program); };

// Count submitted triangles independently of GPU speed or display refresh.
let triangles = 0;
for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
  const draw = gl[name].bind(gl);
  gl[name] = (...args) => {
    if (args[0] === gl.TRIANGLES) {
      const vertices = args[name.startsWith('drawArrays') ? 2 : 1];
      triangles += vertices / 3 * (name.endsWith('Instanced') ? args.at(-1) : 1);
    }
    return draw(...args);
  };
}
const models = cityModels(window.mobile);
const load = models.load;
const loaded = new Set();
models.load = async (loader, name) => {
  const model = await load(loader, name);
  loaded.add(name);
  return model;
};
const city = createCity(canvas, models, () => {}, name => console.error(name));
window.ready = () => loaded.size === 4;
window.replay = () => {
  let tick, time = 0;
  window.requestAnimationFrame = callback => { tick = callback; return 1; };
  const [width, height] = window.mobile ? [390, 760] : [864, 486];
  city.updateSize(width, height, 1);
  city.setActive(true);
  function draw(station) {
    const journey = (station - 4) / 167;
    const rise = Math.min(1, Math.max(0, (station - 114) / 70));
    city.move(Math.min(1, (station - 4) / 92), rise, journey);
    city.setNight(Math.min(1, Math.max(0, (station - 47) / 55)));
    tick(time += 125);
  }
  // Include the initial shadow bake before counting mid-scroll compilations.
  draw(18);
  draw(18);
  const initial = links;
  const route = [4, 10, 13.1, 16, 29, 44, 58, 75, 93, 110, 125, 141, 160, 174, 181, 194, 199];
  const counts = [];
  for (const station of [...route, ...route.reverse()]) {
    triangles = 0;
    draw(station);
    counts.push(triangles);
    if (links !== initial) throw Error('Unexpected shader link at station ' + station);
  }
  if (!links || gl.isContextLost()) throw Error('Invalid WebGL run');
  city.dispose();
  models.dispose();
  const median = counts.sort((a,b) => a-b)[counts.length / 2];
  if (!median || (window.mobile && median > 300000)) {
    throw Error('Unexpected median triangle count ' + median);
  }
  return [links, median];
};
"""


def serve(route):
    name = route.request.url.rsplit("/", 1)[-1]
    if not name:
        route.fulfill(content_type="text/html", body="<canvas></canvas>")
    else:
        route.fulfill(path=Path("public", name))


def check(browser, bundle, mobile, disable_parallel):
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.route("http://localhost/**", serve)
    page.goto("http://localhost/")
    page.evaluate("settings => { Object.assign(window, settings); }",
                  {"mobile": mobile, "disableParallel": disable_parallel})
    page.add_script_tag(content=bundle)
    page.wait_for_function("window.ready?.()", polling=50)
    page.wait_for_load_state("networkidle")
    links, median = page.evaluate("window.replay()")
    page.close()
    if errors:
        raise RuntimeError(errors)
    print(f"{mobile=} {disable_parallel=} {links} initial links, zero during playback, {median} median triangles")


if __name__ == "__main__":
    bundle = subprocess.check_output(
        ["node_modules/.bin/esbuild", "--bundle", "--loader=ts"], input=DRIVER, text=True
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                             args=["--enable-gpu"])
        for mobile in (False, True):
            for disable_parallel in (False, True):
                check(browser, bundle, mobile, disable_parallel)
        browser.close()
