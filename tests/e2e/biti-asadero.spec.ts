import { expect, test } from "@playwright/test";

test.describe("Biti Asadero E2E & OWASP Security Checks", () => {
  test("serves hardened OWASP HTTP security headers and real images", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    expect(response!.status()).toBe(200);

    const headers = response!.headers();
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["x-powered-by"]).toBeUndefined();

    await expect(page.getByText("Biti Asadero").first()).toBeVisible();

    // Verify all visible menu images load cleanly
    const images = page.locator("img");
    const count = await images.count();
    expect(count).toBeGreaterThan(2);
    for (let i = 0; i < Math.min(count, 6); i++) {
      const img = images.nth(i);
      await img.scrollIntoViewIfNeeded();
      const loaded = await img.evaluate(
        (el: HTMLImageElement) => el.complete && el.naturalWidth > 0
      );
      expect(loaded).toBe(true);
    }
  });

  test("supports search, category filtering, ES/EN i18n, and Light/Dark theme persistence", async ({
    page,
  }) => {
    await page.goto("/");

    // Search filter
    await page.getByTestId("menu-search").fill("Espiedo");
    await expect(
      page.getByTestId("product-card-pollo-entero-espiedo-carbon")
    ).toBeVisible();
    await page.getByTestId("menu-search").fill("");

    // Category filter
    await page.getByTestId("category-bebidas").click();
    await expect(
      page.getByTestId("product-card-limonada-natural-hierbas")
    ).toBeVisible();
    await page.getByTestId("category-all").click();

    // Language toggle ES -> EN
    await page.getByTestId("lang-toggle").click();
    await expect(
      page.getByText("Our Charcoal-Roasted Menu")
    ).toBeVisible();
    await page.getByTestId("lang-toggle").click();
    await expect(page.getByText("Nuestra Carta al Carbón")).toBeVisible();

    // Theme toggle & persistence across reload
    const html = page.locator("html");
    const initiallyDark = await html.evaluate((el) =>
      el.classList.contains("dark")
    );
    await page.getByTestId("theme-toggle").click();
    const afterToggle = await html.evaluate((el) =>
      el.classList.contains("dark")
    );
    expect(afterToggle).toBe(!initiallyDark);

    await page.reload();
    const afterReload = await html.evaluate((el) =>
      el.classList.contains("dark")
    );
    expect(afterReload).toBe(afterToggle);
  });

  test("completes responsive mobile view and online + WhatsApp order flow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");

    await expect(page.getByTestId("mobile-menu-toggle")).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth
    );
    expect(hasHorizontalOverflow).toBe(false);

    // Customize chicken cut & add to cart
    await page
      .getByTestId("customize-btn-pollo-entero-espiedo-carbon")
      .click();
    await page.getByTestId("confirm-customize-add").click();

    // Fill delivery checkout form
    await page.getByTestId("checkout-name").fill("Cliente Playwright");
    await page.getByTestId("checkout-phone").fill("+34 600 555 444");
    await page
      .getByTestId("checkout-address")
      .fill("Avenida del Carbón 10, Madrid");

    const waHref = await page
      .getByTestId("whatsapp-direct-link")
      .getAttribute("href");
    expect(waHref).toContain("https://wa.me/");

    await page.getByTestId("confirm-online-order").click();
    await expect(page.getByTestId("order-confirmation")).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByTestId("confirmed-order-number")).toContainText(
      "BITI-"
    );
  });

  test("enforces Broken Access Control on /pos and /admin routes", async ({
    page,
  }) => {
    await page.goto("/pos");
    await expect(page).toHaveURL(/\/login\?next=%2Fpos/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
  });
});
