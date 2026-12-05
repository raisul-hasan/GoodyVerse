BEGIN;
SET search_path = goody_verse, pg_catalog;
ALTER TABLE carts ADD CONSTRAINT cart_owner_complete CHECK (
  (user_id IS NOT NULL AND guest_token_hash IS NULL
   AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL)
  OR
  (user_id IS NULL AND guest_token_hash IS NOT NULL
   AND guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL)
);
ALTER TABLE wishlists ADD CONSTRAINT wishlist_owner_complete CHECK (
  (user_id IS NOT NULL AND guest_token_hash IS NULL
   AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL)
  OR
  (user_id IS NULL AND guest_token_hash IS NOT NULL
   AND guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL)
);
COMMIT;
