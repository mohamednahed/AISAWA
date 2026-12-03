import { expect, test, type Page } from "@playwright/test";

async function waitForUiSettle(page: Page): Promise<void> {
  await page.waitForTimeout(350);
}

async function assertNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - window.innerWidth;
  });
  expect(overflow).toBeLessThanOrEqual(2);
}

test.describe("AISAWA E2E Flows, All Screens & Responsive Validation", () => {
  test("verifies landing/auth, all workspace screens, logout, RTL/Dark mode, and desktop/mobile layout", async ({ page }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1366, height: 860 });

    // 1. Public screens: Landing -> Signup -> Login
    await page.goto("/#landing", { waitUntil: "networkidle" });
    await expect(page.locator("[data-screen='landing']")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/00-landing-en-light.png", fullPage: false });

    await page.locator("[data-screen='landing'] [data-go='signup']").first().click();
    await expect(page.locator("[data-screen='signup']")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    await page.locator("[data-screen='signup'] [data-go='login']").first().click();
    await expect(page.locator("[data-screen='login']")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/00b-login-en-light.png", fullPage: false });

    // Sign in (Local Demo Mode preview) -> enters workspace Dashboard
    await page.locator("#login-email").fill("sanad@university.edu");
    await page.locator("#login-pass").fill("DemoPass123!");
    await page.locator("#login-submit-btn").click();
    await expect(page.locator("[data-screen='dashboard']")).toBeVisible();
    await expect(page.locator("#dash-stat-scans")).toHaveText("124");
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/01-dashboard-en-light.png", fullPage: false });

    // 2. Topbar Bell Dropdown + Notifications
    const bellBadge = page.locator("#bell-count-badge");
    await expect(bellBadge).toBeVisible();
    await expect(bellBadge).toHaveText("3");

    await page.locator("#bell-btn").click();
    await expect(page.locator("#bell-dropdown")).toBeVisible();
    await expect(page.locator("#bell-dropdown-list .bell-item")).toHaveCount(5);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/02-bell-dropdown.png", fullPage: false });

    await page.locator("#bell-view-all-btn").click();
    await expect(page.locator("[data-screen='notifications']")).toBeVisible();
    await expect(page.locator("#note-boxes-stack .note")).toHaveCount(5);
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/03-notifications.png", fullPage: false });

    await page.locator("#mark-read").click();
    await expect(bellBadge).toBeHidden();

    // 3. AI Assistant Chat
    await page.locator(".side [data-go='chat']").click();
    await expect(page.locator("[data-screen='chat']")).toBeVisible();
    await page.locator("#chat-new-btn").click();
    await expect(page.locator("#chat-empty-state")).toBeVisible();
    await page.locator("#chat-input").fill("How to prevent SQL injection?");
    await page.locator("#chat-send-btn").click();
    await expect(page.locator("#thread .bubble.you")).toHaveCount(1);
    await expect(page.locator("#thread .bubble.ai:not(.bubble-typing)")).toHaveCount(1, { timeout: 5000 });
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/04-assistant-chat.png", fullPage: false });

    // 4. New Scan + Validation + Delete Confirmation + Start -> Progress screen
    await page.locator(".side [data-go='new-scan']").click();
    await expect(page.locator("[data-screen='new-scan']")).toBeVisible();
    await page.setInputFiles("#file", {
      name: "login.py",
      mimeType: "text/x-python",
      buffer: Buffer.from("print('secure check')"),
    });
    await expect(page.locator("#scan-file-list .scan-file-item")).toHaveCount(1);
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/05-new-scan-attachments.png", fullPage: false });

    await page.locator("#scan-files-clear").click();
    await expect(page.locator("#scan-confirm-box")).toBeVisible();
    await page.locator("#scan-confirm-yes").click();
    await expect(page.locator("#scan-file-list .scan-file-item")).toHaveCount(0);

    await page.locator("#target-url").fill("https://api.example.com");
    await page.locator("#scan-start-btn").click();
    await expect(page.locator("[data-screen='progress']")).toBeVisible();
    await expect(page.locator("#prog-pipeline .pipe")).toHaveCount(7);
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/05b-scan-progress.png", fullPage: false });

    // 5. Report & Vulnerability Details
    await page.locator("#prog-report-btn").click();
    await expect(page.locator("[data-screen='report']")).toBeVisible();
    await expect(page.locator("#report-findings-body tr")).toHaveCount(4);
    await page.locator("[data-report-sev='critical']").click();
    await expect(page.locator("#report-findings-body tr:visible")).toHaveCount(1);
    await page.locator("[data-report-sev='all']").click();
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/06-report-en-light.png", fullPage: false });

    await page.locator("#report-findings-body tr[data-finding='sqli']").click();
    await expect(page.locator("[data-screen='vulnerability']")).toBeVisible();
    await expect(page.locator("#vuln-title")).toContainText("SQL");
    await assertNoHorizontalOverflow(page);

    // 6. History & Settings
    await page.locator(".side [data-go='history']").click();
    await expect(page.locator("[data-screen='history']")).toBeVisible();
    await expect(page.locator("#history-table-body tr")).toHaveCount(4);
    await page.locator("[data-hist-status='completed']").click();
    await expect(page.locator("#history-table-body tr")).toHaveCount(2);
    await page.locator("[data-hist-status='all']").click();
    await assertNoHorizontalOverflow(page);

    await page.locator(".side [data-go='settings']").click();
    await expect(page.locator("[data-screen='settings']")).toBeVisible();
    await page.locator("#set-save-btn").click();
    await expect(page.locator("#settings-status-box")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    // 7. Arabic RTL + Dark mode on Dashboard
    await page.locator("#langBtn").click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.locator(".topbar [data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator(".side .nav-link[data-go='dashboard']").click();
    await expect(page.locator("[data-screen='dashboard']")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/07-dashboard-ar-dark-rtl.png", fullPage: false });

    // 8. Mobile responsive check (390x844) + Logout -> Login
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator("#langBtn").click(); // Switch back to EN for legible mobile check
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await expect(page.locator("[data-screen='dashboard']")).toBeVisible();
    await assertNoHorizontalOverflow(page);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/08-dashboard-mobile-dark.png", fullPage: false });

    await page.locator("#menuBtn").click();
    await expect(page.locator("body")).toHaveClass(/nav-open/);
    await page.locator("#logout-btn").click();
    await expect(page.locator("[data-screen='login']")).toBeVisible();
    await assertNoHorizontalOverflow(page);

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
