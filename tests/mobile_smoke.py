import asyncio
from pathlib import Path
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
html = (ROOT/"index.html").read_text(encoding="utf-8")
html = html.replace('<link rel="manifest" href="./manifest.webmanifest">','').replace('<link rel="apple-touch-icon" href="./icon-180.png">','')
html = html.replace('<link rel="stylesheet" href="./style.css">', f'<style>{(ROOT/"style.css").read_text(encoding="utf-8")}</style>')
html = html.replace('<script src="./game.js"></script>', f'<script>{(ROOT/"game.js").read_text(encoding="utf-8")}</script>')

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        page = await browser.new_page(viewport={"width":390,"height":844}, is_mobile=True, has_touch=True)
        errors=[]
        page.on("pageerror", lambda e: errors.append(str(e)))
        await page.set_content(html, wait_until="domcontentloaded")
        await page.locator("#newGameButton").click()
        assert await page.locator("#briefTasks li").count() == 3
        await page.locator("#startLevelButton").click()
        snap = await page.evaluate("window.__LOVEC_TEST__.snapshot()")
        assert snap["zoom"] == 1.5
        assert not await page.locator("#touchControls").evaluate("e=>e.classList.contains('hidden')")
        for level in range(5):
            snap = await page.evaluate(f"window.__LOVEC_TEST__.startLevel({level})")
            assert snap["level"]
        assert not errors, errors
        await browser.close()
        print("Mobile smoke test: PASS")

asyncio.run(main())
