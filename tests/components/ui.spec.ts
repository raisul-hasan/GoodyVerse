import { expect, test } from "@playwright/test";

test("controls are labeled, operable and fit at the configured viewport", async ({
  page,
}) => {
  const failures: string[] = [];
  const externalRequests: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("request", (request) => {
    if (!["127.0.0.1", "localhost"].includes(new URL(request.url()).hostname))
      externalRequests.push(request.url());
  });
  await page.goto("/dev/components");
  await expect(
    page.getByRole("heading", { name: "Component workshop" }),
  ).toBeVisible();
  await page
    .getByLabel("Example title", { exact: true })
    .fill("Keyboard entry");
  await expect(page.getByLabel("Example title", { exact: true })).toHaveValue(
    "Keyboard entry",
  );
  await page.getByRole("checkbox", { name: "Example checkbox" }).check();
  await expect(
    page.getByRole("checkbox", { name: "Example checkbox" }),
  ).toBeChecked();
  await page.getByRole("switch", { name: "Example switch" }).check();
  await expect(
    page.getByRole("switch", { name: "Example switch" }),
  ).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Disabled action" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Saving example" }),
  ).toHaveAttribute("aria-busy", "true");
  await expect(page.getByLabel("Example required field")).toHaveAttribute(
    "aria-describedby",
    "demo-error-error",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect(failures).toEqual([]);
  const fontStatus = await page.evaluate(async () => {
    await document.fonts.ready;
    const style = getComputedStyle(document.documentElement);
    return ["--font-body", "--font-display"].map((name) => {
      const family = style
        .getPropertyValue(name)
        .split(",")[0]
        .trim()
        .replaceAll('"', "")
        .replaceAll("'", "");
      return [...document.fonts].some(
        (font) =>
          font.family.replaceAll('"', "").replaceAll("'", "") === family &&
          font.status === "loaded",
      );
    });
  });
  expect(fontStatus).toEqual([true, true]);
  expect(externalRequests).toEqual([]);
});

test("tabs and native dialogs retain keyboard focus and reduced motion", async ({
  page,
}) => {
  await page.goto("/dev/components");
  await page.getByRole("tab", { name: "First panel" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Second panel" })).toBeFocused();
  await expect(
    page.getByRole("tabpanel", { name: "Second panel" }),
  ).toContainText("Second panel content");
  for (const kind of ["dialog", "drawer", "sheet"]) {
    const trigger = page.getByRole("button", { name: `Open example ${kind}` });
    await trigger.click();
    const overlay = page.getByRole("dialog", { name: `Example ${kind}` });
    await expect(overlay).toBeVisible();
    expect(
      await overlay.evaluate((element) =>
        element.contains(document.activeElement),
      ),
    ).toBe(true);
    await page.keyboard.press("Escape");
    await expect(overlay).not.toBeVisible();
    await expect(trigger).toBeFocused();
  }
  expect(
    await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
  ).toBe(true);
});
