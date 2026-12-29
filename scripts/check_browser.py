"""Optional browser regression checks. Start the server before running."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

url = os.environ.get('ZUBAAN_TEST_URL', 'http://127.0.0.1:8000')
with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    for width in (1440, 375, 320):
        tab = browser.new_page(viewport={'width':width,'height':1000}, reduced_motion='reduce')
        tab.goto(url)
        tab.wait_for_selector('.scenario')
        tab.click('#hero-demo')
        tab.wait_for_selector('#pitch[readonly]')
        tab.click('#go')
        tab.wait_for_selector('#results:not([hidden])')
        assert '1 / 4' in tab.inner_text('#score')
        assert tab.locator('#source-text mark').count() == 1
        tab.locator('.finding').nth(1).click()
        assert 'waiver' in tab.inner_text('#finding-detail').lower()
        with tab.expect_download() as downloaded:
            tab.click('#download')
        assert '₹2,500' in downloaded.value.path().read_text(encoding='utf8')
        tab.select_option('#ui-language','hi-IN')
        tab.wait_for_selector('#pitch[readonly]')
        tab.click('#go')
        tab.wait_for_selector('#results:not([hidden])')
        assert 'शुल्क' in tab.inner_text('#finding-detail')
        tab.click('#parent')
        for _ in range(4):
            tab.click('#next')
        assert tab.locator('#card').is_visible()
        assert tab.evaluate('document.body.scrollWidth') == width
        print('Passed demo, download, Hindi and Parent mode at width', width)
        tab.close()
    browser.close()
