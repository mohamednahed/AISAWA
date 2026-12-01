import { expect, test } from "@playwright/test";

async function waitForUiSettle(page: import("@playwright/test").Page): Promise<void> {
  await page.waitForTimeout(420);
}

test.describe("AISAWA E2E Flows & Key Screens", () => {
  test("verifies core workflows across screens, RTL/Dark mode, and captures screenshots", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1366, height: 860 });
    await page.goto("/#dashboard", { waitUntil: "networkidle" });

    await expect(page.locator("[data-screen='dashboard']")).toBeVisible();
    await expect(page.locator("#dash-stat-scans")).toHaveText("124");
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/01-dashboard-en-light.png", fullPage: false });

    // Topbar Bell Dropdown (top 5 items + unread badge -> 0 on mark all read)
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
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/03-notifications.png", fullPage: false });

    await page.locator("#mark-read").click();
    await expect(bellBadge).toBeHidden();

    // AI Assistant: New thread + prompt submission
    await page.locator(".side [data-go='chat']").click();
    await expect(page.locator("[data-screen='chat']")).toBeVisible();
    await page.locator("#chat-new-btn").click();
    await expect(page.locator("#chat-empty-state")).toBeVisible();
    await page.locator("#chat-input").fill("How to prevent SQL injection?");
    await page.locator("#chat-send-btn").click();
    await expect(page.locator("#thread .bubble.you")).toHaveCount(1);
    await expect(page.locator("#thread .bubble.ai:not(.bubble-typing)")).toHaveCount(1, { timeout: 5000 });
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/04-assistant-chat.png", fullPage: false });

    // New Scan: File attachment validation + delete confirmation
    await page.locator(".side [data-go='new-scan']").click();
    await expect(page.locator("[data-screen='new-scan']")).toBeVisible();
    await page.setInputFiles("#file", {
      name: "login.py",
      mimeType: "text/x-python",
      buffer: Buffer.from("print('secure check')"),
    });
    await expect(page.locator("#scan-file-list .scan-file-item")).toHaveCount(1);
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/05-new-scan-attachments.png", fullPage: false });

    await page.locator("#scan-files-clear").click();
    await expect(page.locator("#scan-confirm-box")).toBeVisible();
    await page.locator("#scan-confirm-yes").click();
    await expect(page.locator("#scan-file-list .scan-file-item")).toHaveCount(0);

    // History filter check
    await page.locator(".side [data-go='history']").click();
    await expect(page.locator("[data-screen='history']")).toBeVisible();
    await expect(page.locator("#history-table-body tr")).toHaveCount(4);
    await page.locator("[data-hist-status='completed']").click();
    await expect(page.locator("#history-table-body tr")).toHaveCount(2);
    await page.locator("[data-hist-status='all']").click();

    // Settings pending-backend feedback check
    await page.locator(".side [data-go='settings']").click();
    await expect(page.locator("[data-screen='settings']")).toBeVisible();
    await page.locator("#set-save-btn").click();
    await expect(page.locator("#settings-status-box")).toBeVisible();

    // Report & Findings filter + PDF pending notice
    await page.locator(".side [data-go='report']").click();
    await expect(page.locator("[data-screen='report']")).toBeVisible();
    await expect(page.locator("#report-findings-body tr")).toHaveCount(4);
    await page.locator("[data-report-sev='critical']").click();
    await expect(page.locator("#report-findings-body tr:visible")).toHaveCount(1);
    await page.locator("[data-report-sev='all']").click();
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/06-report-en-light.png", fullPage: false });

    // Switch to Arabic RTL + Dark mode and verify Dashboard
    await page.locator("#langBtn").click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.locator(".topbar [data-theme-toggle]").click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.locator(".side .nav-link[data-go='dashboard']").click();
    await expect(page.locator("[data-screen='dashboard']")).toBeVisible();
    await waitForUiSettle(page);
    await page.screenshot({ path: "tests/e2e/screenshots/07-dashboard-ar-dark-rtl.png", fullPage: false });

    expect(errors).toEqual([]);
  });
});
