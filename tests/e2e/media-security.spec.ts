import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import {
  createBrowserAdministrator,
  passwordSignInThroughApi,
  enrollThroughApi,
  browserTestDatabase,
} from "../helpers/accounts";
import { fixtureImage } from "../helpers/media";

const origin = "https://127.0.0.1:3100";
test("media HTTP routes reject anonymous, password-only, cross-origin and changed-role access", async ({
  page,
}) => {
  expect((await page.request.get("/api/admin/media")).status()).toBe(401);
  expect(
    (
      await page.request.post("/api/admin/media", {
        headers: { origin },
        data: {},
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await page.request.post("/api/admin/media", {
        headers: { origin: "https://untrusted.invalid" },
        data: {},
      })
    ).status(),
  ).toBe(403);
  const id = randomUUID();
  expect((await page.request.get("/api/media/" + id)).status()).toBe(404);
  expect(
    (await page.request.get("/api/media/" + id + "?preview=1")).status(),
  ).toBe(404);
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  expect((await page.request.get("/api/admin/media")).status()).toBe(403);
  expect(
    (
      await page.request.post("/api/admin/media", {
        headers: { origin },
        data: {},
      })
    ).status(),
  ).toBe(403);
  await enrollThroughApi(page);
  expect((await page.request.get("/api/admin/media")).status()).toBe(200);
  for (const role of ["staff", "customer"] as const) {
    await browserTestDatabase().user.update({
      where: { id: account.id },
      data: { role },
    });
    expect((await page.request.get("/api/admin/media")).status()).toBe(401);
    expect(
      (
        await page.request.post("/api/admin/media", {
          headers: { origin },
          data: {},
        })
      ).status(),
    ).toBe(401);
  }
});

test("image upload normalizes bytes and keeps unreferenced content private", async ({
  page,
  playwright,
}) => {
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const uploaded = await page.request.post("/api/admin/media", {
    headers: { origin },
    multipart: {
      image: {
        name: "fixture.png",
        mimeType: "image/png",
        buffer: await fixtureImage(),
      },
      metadata: JSON.stringify({
        alt: "Browser fixture cover",
        caption: "",
        focalX: 50,
        focalY: 50,
      }),
    },
  });
  expect(uploaded.status()).toBe(200);
  const reply = (await uploaded.json()) as {
    ok: boolean;
    media: { id: string; status: string; [key: string]: unknown };
  };
  expect(reply.ok && reply.media.status === "ready").toBe(true);
  expect(
    ["objectKey", "bucket", "renditions", "uploadedById"].some(
      (key) => key in reply.media,
    ),
  ).toBe(false);
  const preview = await page.request.get(
    "/api/media/" + reply.media.id + "?preview=1&rendition=360",
  );
  expect(preview.status()).toBe(200);
  expect(preview.headers()["content-type"]).toBe("image/webp");
  expect(preview.headers()["cache-control"].includes("no-store")).toBe(true);
  expect(
    (await page.request.get("/api/media/" + reply.media.id)).status(),
  ).toBe(404);
  expect(
    (
      await page.request.get(
        "/api/media/" + reply.media.id + "?preview=1&rendition=../../secret",
      )
    ).status(),
  ).toBe(404);
  const guest = await playwright.request.newContext({
    baseURL: origin,
    ignoreHTTPSErrors: true,
  });
  try {
    expect(
      (await guest.get("/api/media/" + reply.media.id + "?preview=1")).status(),
    ).toBe(404);
    expect((await guest.get("/api/media/" + reply.media.id)).status()).toBe(
      404,
    );
  } finally {
    await guest.dispose();
  }
});

test("image HTTP input rejects active content, spoofed bytes and the 10 MB boundary", async ({
  page,
}) => {
  const account = await createBrowserAdministrator();
  await passwordSignInThroughApi(page, account);
  await enrollThroughApi(page);
  const before = await browserTestDatabase().mediaAsset.count({
    where: { uploadedById: account.id },
  });
  for (const image of [
    {
      name: "fixture.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      ),
    },
    {
      name: "spoof.png",
      mimeType: "image/png",
      buffer: Buffer.from("This is not an image"),
    },
    {
      name: "too-large.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(10_000_001),
    },
  ]) {
    const response = await page.request.post("/api/admin/media", {
      headers: { origin },
      multipart: {
        image,
        metadata: JSON.stringify({
          alt: "Invalid fixture",
          caption: "",
          focalX: 50,
          focalY: 50,
        }),
      },
    });
    expect(response.status()).toBe(400);
  }
  expect(
    await browserTestDatabase().mediaAsset.count({
      where: { uploadedById: account.id },
    }),
  ).toBe(before);
});
