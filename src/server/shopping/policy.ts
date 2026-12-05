export const shoppingCookieName = "__Secure-goody-verse-shopping";
export const guestSeconds = 30 * 24 * 60 * 60;
export const shareSeconds = 7 * 24 * 60 * 60;
export const maximumQuantity = 10;
export const maximumCartLines = 100;
export const maximumFavorites = 200;
export class ShoppingError extends Error {
  constructor(
    message: string,
    public readonly status: 400 | 401 | 403 | 404 | 409 | 503 = 400,
  ) {
    super(message);
  }
}
export const conflictMessage =
  "Your list changed. Review the refreshed list and try again.";
export const sharedUnavailable =
  "This shared list is unavailable or has expired.";
