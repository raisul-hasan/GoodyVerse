BEGIN;
SET search_path = goody_verse, pg_catalog;
-- CreateTable
CREATE TABLE "carts" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "user_id" UUID,
    "guest_token_hash" VARCHAR(64),
    "expires_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 0,
    "consumed_at" TIMESTAMPTZ(6),
    "merged_into_id" UUID,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "cart_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "observed_price_poisha" INTEGER,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlists" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "user_id" UUID,
    "guest_token_hash" VARCHAR(64),
    "expires_at" TIMESTAMPTZ(6),
    "version" INTEGER NOT NULL DEFAULT 0,
    "consumed_at" TIMESTAMPTZ(6),
    "merged_into_id" UUID,
    "share_token_hash" VARCHAR(64),
    "share_expires_at" TIMESTAMPTZ(6),

    CONSTRAINT "wishlists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishlist_items" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "wishlist_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID,

    CONSTRAINT "wishlist_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_operations" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cart_id" UUID NOT NULL,
    "request_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "request_digest" VARCHAR(64) NOT NULL,
    "result" JSONB NOT NULL,

    CONSTRAINT "cart_operations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "carts_user_id_key" ON "carts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "carts_guest_token_hash_key" ON "carts"("guest_token_hash");

-- CreateIndex
CREATE INDEX "carts_expires_at_idx" ON "carts"("expires_at");

-- CreateIndex
CREATE INDEX "carts_merged_into_id_idx" ON "carts"("merged_into_id");

-- CreateIndex
CREATE INDEX "cart_items_variant_id_idx" ON "cart_items"("variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_cart_id_variant_id_key" ON "cart_items"("cart_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "wishlists_user_id_key" ON "wishlists"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "wishlists_guest_token_hash_key" ON "wishlists"("guest_token_hash");

-- CreateIndex
CREATE UNIQUE INDEX "wishlists_share_token_hash_key" ON "wishlists"("share_token_hash");

-- CreateIndex
CREATE INDEX "wishlists_expires_at_idx" ON "wishlists"("expires_at");

-- CreateIndex
CREATE INDEX "wishlists_merged_into_id_idx" ON "wishlists"("merged_into_id");

-- CreateIndex
CREATE INDEX "wishlist_items_product_id_idx" ON "wishlist_items"("product_id");

-- CreateIndex
CREATE INDEX "wishlist_items_variant_id_product_id_idx" ON "wishlist_items"("variant_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "wishlist_items_wishlist_id_product_id_key" ON "wishlist_items"("wishlist_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_operations_cart_id_request_id_key" ON "cart_operations"("cart_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "variants_id_product_id_key" ON "variants"("id", "product_id");

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_merged_into_id_fkey" FOREIGN KEY ("merged_into_id") REFERENCES "carts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlists" ADD CONSTRAINT "wishlists_merged_into_id_fkey" FOREIGN KEY ("merged_into_id") REFERENCES "wishlists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_wishlist_id_fkey" FOREIGN KEY ("wishlist_id") REFERENCES "wishlists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishlist_items" ADD CONSTRAINT "wishlist_items_variant_id_product_id_fkey" FOREIGN KEY ("variant_id", "product_id") REFERENCES "variants"("id", "product_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cart_operations" ADD CONSTRAINT "cart_operations_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE carts ADD CONSTRAINT cart_owner_valid CHECK (
 num_nonnulls(user_id,guest_token_hash)=1 AND
 ((user_id IS NOT NULL AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL) OR
  (guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL))),
 ADD CONSTRAINT cart_version_valid CHECK (version>=0),
 ADD CONSTRAINT cart_consumption_valid CHECK ((consumed_at IS NULL)=(merged_into_id IS NULL) AND merged_into_id IS DISTINCT FROM id);
ALTER TABLE wishlists ADD CONSTRAINT wishlist_owner_valid CHECK (
 num_nonnulls(user_id,guest_token_hash)=1 AND
 ((user_id IS NOT NULL AND expires_at IS NULL AND consumed_at IS NULL AND merged_into_id IS NULL) OR
  (guest_token_hash ~ '^[a-f0-9]{64}$' AND expires_at IS NOT NULL))),
 ADD CONSTRAINT wishlist_version_valid CHECK (version>=0),
 ADD CONSTRAINT wishlist_consumption_valid CHECK ((consumed_at IS NULL)=(merged_into_id IS NULL) AND merged_into_id IS DISTINCT FROM id),
 ADD CONSTRAINT wishlist_share_valid CHECK ((share_token_hash IS NULL)=(share_expires_at IS NULL) AND (share_token_hash IS NULL OR share_token_hash ~ '^[a-f0-9]{64}$'));
ALTER TABLE cart_items ADD CONSTRAINT cart_quantity_valid CHECK (quantity BETWEEN 1 AND 10),
 ADD CONSTRAINT cart_observed_price_valid CHECK (observed_price_poisha IS NULL OR observed_price_poisha>=0);
ALTER TABLE cart_operations ADD CONSTRAINT cart_receipt_valid CHECK (
 request_digest ~ '^[a-f0-9]{64}$' AND action IN ('add','update','remove','add-favorites') AND jsonb_typeof(result)='object' AND octet_length(result::text)<=16384);
CREATE TRIGGER cart_operation_history_guard BEFORE UPDATE OR DELETE ON cart_operations
 FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
ALTER TABLE carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_operations ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON carts FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
CREATE POLICY server_runtime ON cart_items FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
CREATE POLICY server_runtime ON wishlists FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
CREATE POLICY server_runtime ON wishlist_items FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
CREATE POLICY server_runtime ON cart_operations FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON cart_operations FOR INSERT TO goody_verse_runtime WITH CHECK (true);
REVOKE ALL ON carts,cart_items,wishlists,wishlist_items,cart_operations FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON carts,wishlists TO goody_verse_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON cart_items,wishlist_items TO goody_verse_runtime;
GRANT SELECT,INSERT ON cart_operations TO goody_verse_runtime;
COMMIT;
