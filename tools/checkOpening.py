"""Run python3 tools/checkOpening.py with Playwright and the local site running."""
import os

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("SITE_URL", "http://127.0.0.1:3000/")


def check(browser, reduced):
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            reduced_motion="reduce" if reduced else "no-preference")
    resource = "**/techzest-2027-v2.svg" if reduced else "**/shrine-cup.glb"
    pending = []
    page.route(resource, lambda route: pending.append(route))
    with page.expect_request(resource):
        page.goto(URL, wait_until="domcontentloaded")
    # Hold the last asset longer than the original fixed intro.
    page.wait_for_timeout(2700)
    opening = page.locator("[data-opening]")
    expect(opening).to_be_visible()
    expect(opening).to_have_attribute("data-ready", "false")
    expect(page.locator("main")).to_have_attribute("inert", "")
    for route in pending:
        route.continue_()
    page.unroute(resource)
    expect(opening).to_have_count(0, timeout=20000)
    expect(page.locator("main")).not_to_have_attribute("inert", "")
    page.reload(wait_until="domcontentloaded")
    expect(opening).to_be_hidden()
    expect(page.locator("h1 b").first).to_have_css("opacity", "1")
    page.close()
    print(f"{resource} delayed and released, repeat visit passed")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),
                                             args=["--enable-gpu"])
        for reduced in (False, True):
            check(browser, reduced)
        browser.close()
