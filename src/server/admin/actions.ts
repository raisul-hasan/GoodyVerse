"use server";
import { headers } from "next/headers";
import { readPasswordSession } from "../auth/admin-session";
import { getAuthConfiguration } from "../config/env";
import { assertSameOrigin } from "../security/origin";
import { CatalogError } from "../catalog/schemas";
import {
  createProductDraft,
  getProductDraft,
  saveProductDraft,
  listProductDrafts,
} from "../catalog/admin";
import { publishProduct, archiveProduct } from "../catalog/publication";
import { saveTaxonomyDraft, setTaxonomyPublication } from "../catalog/taxonomy";
import {
  saveCollectionDraft,
  getCollectionDraft,
  setCollectionPublication,
} from "../catalog/collections";
import { adjustInventory } from "../inventory/service";
import { archiveMedia, updateMedia } from "../media/service";
import {
  saveCmsDraft,
  getCmsDraft,
  getCmsReferenceChoices,
} from "../cms/admin";
import { setCmsPublication } from "../cms/publication";
import {
  revalidateAdminCatalog,
  revalidateCatalog,
  revalidateContent,
} from "../publishing/revalidate";

async function perform<T>(
  operation: (sessionId: string) => Promise<T>,
  publicChange = false,
  refresh = true,
  contentChange = false,
) {
  try {
    const requestHeaders = new Headers(await headers());
    const base = getAuthConfiguration().BETTER_AUTH_URL;
    assertSameOrigin(new Request(base, { headers: requestHeaders }), base);
    const session = await readPasswordSession(requestHeaders);
    if (!session) throw new CatalogError("Please sign in again before saving.");
    // Each service independently rechecks its exact action and current 2FA inside its transaction.
    const data = await operation(session.id);
    let refreshPending = false;
    try {
      if (refresh) revalidateAdminCatalog();
      if (refresh && publicChange) revalidateCatalog();
      if (refresh && contentChange) revalidateContent();
    } catch {
      refreshPending = true;
    }
    return { ok: true as const, data, refreshPending };
  } catch (error) {
    const duplicate =
      error instanceof Error && "code" in error && error.code === "P2002";
    return {
      ok: false as const,
      error:
        error instanceof CatalogError
          ? error.message
          : duplicate
            ? "That SKU, URL or content key is already in use, or this draft changed in another window. Reload and check before saving again."
            : "This request could not complete. Reload the page, check your sign-in and try again.",
    };
  }
}
export async function createProductAction(input: unknown) {
  return perform((sessionId) => createProductDraft(sessionId, input));
}
export async function getProductAction(id: unknown) {
  return perform((sessionId) => getProductDraft(sessionId, id), false, false);
}
export async function saveProductAction(input: unknown) {
  return perform(async (sessionId) => {
    const saved = await saveProductDraft(sessionId, input);
    return getProductDraft(sessionId, saved.id);
  });
}
export async function publishProductAction(input: unknown) {
  return perform((sessionId) => publishProduct(sessionId, input), true);
}
export async function archiveProductAction(input: unknown) {
  return perform((sessionId) => archiveProduct(sessionId, input), true);
}
export async function saveTaxonomyAction(input: unknown) {
  return perform((sessionId) => saveTaxonomyDraft(sessionId, input));
}
export async function publishTaxonomyAction(input: unknown) {
  return perform((sessionId) => setTaxonomyPublication(sessionId, input), true);
}
export async function adjustInventoryAction(input: unknown) {
  return perform((sessionId) => adjustInventory(sessionId, input), true);
}
export async function updateMediaAction(input: unknown) {
  return perform((sessionId) => updateMedia(sessionId, input), true);
}
export async function archiveMediaAction(input: unknown) {
  return perform((sessionId) => archiveMedia(sessionId, input), true);
}
export async function saveCollectionAction(input: unknown) {
  return perform(async (sessionId) => {
    const saved = await saveCollectionDraft(sessionId, input);
    return getCollectionDraft(sessionId, saved.id);
  });
}
export async function publishCollectionAction(input: unknown) {
  return perform(async (sessionId) => {
    const saved = await setCollectionPublication(sessionId, input);
    return getCollectionDraft(sessionId, saved.id);
  }, true);
}
export async function searchCollectionProductsAction(search: unknown) {
  return perform(
    async (sessionId) => {
      if (typeof search !== "string")
        throw new CatalogError("Enter a title or SKU.");
      const products = await listProductDrafts(sessionId, search);
      return products
        .filter((product) => product.status !== "archived")
        .map(({ id, title, status }) => ({ id, title, status }));
    },
    false,
    false,
  );
}
export async function saveCmsAction(input: unknown) {
  return perform(async (sessionId) => {
    const saved = await saveCmsDraft(sessionId, input);
    try {
      return await getCmsDraft(sessionId, { id: saved.id, kind: saved.kind });
    } catch (error) {
      const code =
        error !== null && typeof error === "object" && "code" in error
          ? error.code
          : null;
      const category =
        typeof code === "string" &&
        [
          "P1001",
          "P1002",
          "P1008",
          "P1017",
          "P2024",
          "P2028",
          "P2034",
        ].includes(code)
          ? code
          : "unexpected";
      console.error(`CMS readback unavailable (${category}).`);
      throw error;
    }
  });
}
export async function publishCmsAction(input: unknown) {
  return perform(
    async (sessionId) => {
      const saved = await setCmsPublication(sessionId, input);
      return getCmsDraft(sessionId, { id: saved.id, kind: saved.kind });
    },
    true,
    true,
    true,
  );
}
export async function searchCmsReferencesAction(input: unknown) {
  return perform(
    (sessionId) => getCmsReferenceChoices(sessionId, input),
    false,
    false,
  );
}
