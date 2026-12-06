BEGIN;
SET search_path = goody_verse, pg_catalog;
-- AlterTable
ALTER TABLE "inventory_movements" ADD COLUMN     "actor_kind" TEXT NOT NULL DEFAULT 'admin',
ADD COLUMN     "guest_order_session_id" UUID,
ADD COLUMN     "order_id" UUID,
ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateTable
CREATE TABLE "commerce_policies" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'checkout',
    "version" INTEGER NOT NULL DEFAULT 0,
    "draft_revision_id" UUID,
    "published_revision_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "actor_id" UUID NOT NULL,

    CONSTRAINT "commerce_policies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commerce_policy_revisions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "policy_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "actor_id" UUID NOT NULL,
    "terms_snapshot_id" UUID,
    "returns_snapshot_id" UUID,

    CONSTRAINT "commerce_policy_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_zones" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "draft_revision_id" UUID,
    "published_revision_id" UUID,
    "published_at" TIMESTAMPTZ(6),
    "actor_id" UUID NOT NULL,

    CONSTRAINT "delivery_zones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_zone_revisions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "zone_id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "data" JSONB NOT NULL,
    "actor_id" UUID NOT NULL,

    CONSTRAINT "delivery_zone_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delivery_areas" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "zone_id" UUID NOT NULL,
    "revision_id" UUID NOT NULL,
    "area_key" VARCHAR(64) NOT NULL,
    "division" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "area" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "delivery_areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "guest_order_sessions" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "token_digest" VARCHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "guest_order_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_addresses" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "user_id" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "label" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address_line" TEXT NOT NULL,
    "postal_code" TEXT,
    "area_id" UUID NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "archived_at" TIMESTAMPTZ(6),

    CONSTRAINT "customer_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "number" TEXT NOT NULL,
    "user_id" UUID,
    "guest_order_session_id" UUID,
    "claimed_at" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'pending',
    "payment_status" TEXT NOT NULL DEFAULT 'unpaid',
    "version" INTEGER NOT NULL DEFAULT 0,
    "phone_digest" VARCHAR(64) NOT NULL,
    "contact_snapshot" JSONB NOT NULL,
    "address_snapshot" JSONB NOT NULL,
    "zone_snapshot" JSONB NOT NULL,
    "policy_snapshot" JSONB NOT NULL,
    "terms_snapshot" JSONB NOT NULL,
    "returns_snapshot" JSONB NOT NULL,
    "policy_revision_id" UUID NOT NULL,
    "zone_revision_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,
    "subtotal_poisha" INTEGER NOT NULL,
    "delivery_poisha" INTEGER NOT NULL,
    "vat_poisha" INTEGER NOT NULL,
    "added_vat_poisha" INTEGER NOT NULL,
    "total_poisha" INTEGER NOT NULL,
    "requires_phone_confirmation" BOOLEAN NOT NULL,
    "phone_confirmed_at" TIMESTAMPTZ(6),
    "carrier" TEXT,
    "tracking_reference" TEXT,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "order_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "edition" TEXT,
    "format" TEXT,
    "color" TEXT,
    "size" TEXT,
    "image_media_id" UUID,
    "image_snapshot" JSONB,
    "quantity" INTEGER NOT NULL,
    "unit_price_poisha" INTEGER NOT NULL,
    "subtotal_poisha" INTEGER NOT NULL,
    "vat_poisha" INTEGER NOT NULL,
    "added_vat_poisha" INTEGER NOT NULL,
    "total_poisha" INTEGER NOT NULL,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_events" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "order_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "actor_kind" TEXT NOT NULL,
    "actor_id" UUID,
    "guest_order_session_id" UUID,
    "request_id" UUID,
    "request_digest" VARCHAR(64),
    "data" JSONB NOT NULL,

    CONSTRAINT "order_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "checkout_receipts" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "request_id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "user_id" UUID,
    "guest_order_session_id" UUID,
    "owner_digest" VARCHAR(64) NOT NULL,
    "input_digest" VARCHAR(64) NOT NULL,
    "quote_digest" VARCHAR(64) NOT NULL,
    "order_id" UUID NOT NULL,

    CONSTRAINT "checkout_receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "order_id" UUID NOT NULL,
    "method" TEXT NOT NULL DEFAULT 'cod',
    "status" TEXT NOT NULL DEFAULT 'unpaid',
    "version" INTEGER NOT NULL DEFAULT 0,
    "amount_poisha" INTEGER NOT NULL,
    "settlement_request_id" UUID,
    "settlement_reference" TEXT,
    "settled_at" TIMESTAMPTZ(6),
    "settled_by_id" UUID,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_queue" (
    "id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "order_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "key" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "next_attempt_at" TIMESTAMPTZ(6),

    CONSTRAINT "notification_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "commerce_policies_key_key" ON "commerce_policies"("key");

-- CreateIndex
CREATE UNIQUE INDEX "commerce_policies_draft_revision_id_key" ON "commerce_policies"("draft_revision_id");

-- CreateIndex
CREATE UNIQUE INDEX "commerce_policies_published_revision_id_key" ON "commerce_policies"("published_revision_id");

-- CreateIndex
CREATE INDEX "commerce_policies_actor_id_idx" ON "commerce_policies"("actor_id");

-- CreateIndex
CREATE INDEX "commerce_policy_revisions_actor_id_idx" ON "commerce_policy_revisions"("actor_id");

-- CreateIndex
CREATE INDEX "commerce_policy_revisions_terms_snapshot_id_idx" ON "commerce_policy_revisions"("terms_snapshot_id");

-- CreateIndex
CREATE INDEX "commerce_policy_revisions_returns_snapshot_id_idx" ON "commerce_policy_revisions"("returns_snapshot_id");

-- CreateIndex
CREATE UNIQUE INDEX "commerce_policy_revisions_policy_id_revision_key" ON "commerce_policy_revisions"("policy_id", "revision");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_zones_draft_revision_id_key" ON "delivery_zones"("draft_revision_id");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_zones_published_revision_id_key" ON "delivery_zones"("published_revision_id");

-- CreateIndex
CREATE INDEX "delivery_zones_actor_id_idx" ON "delivery_zones"("actor_id");

-- CreateIndex
CREATE INDEX "delivery_zones_status_published_at_idx" ON "delivery_zones"("status", "published_at");

-- CreateIndex
CREATE INDEX "delivery_zone_revisions_actor_id_idx" ON "delivery_zone_revisions"("actor_id");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_zone_revisions_zone_id_revision_key" ON "delivery_zone_revisions"("zone_id", "revision");

-- CreateIndex
CREATE INDEX "delivery_areas_revision_id_idx" ON "delivery_areas"("revision_id");

-- CreateIndex
CREATE INDEX "delivery_areas_is_active_division_district_area_idx" ON "delivery_areas"("is_active", "division", "district", "area");

-- CreateIndex
CREATE UNIQUE INDEX "delivery_areas_zone_id_area_key_key" ON "delivery_areas"("zone_id", "area_key");

-- CreateIndex
CREATE UNIQUE INDEX "guest_order_sessions_token_digest_key" ON "guest_order_sessions"("token_digest");

-- CreateIndex
CREATE INDEX "guest_order_sessions_expires_at_idx" ON "guest_order_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "customer_addresses_user_id_archived_at_created_at_idx" ON "customer_addresses"("user_id", "archived_at", "created_at");

-- CreateIndex
CREATE INDEX "customer_addresses_area_id_idx" ON "customer_addresses"("area_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_number_key" ON "orders"("number");

-- CreateIndex
CREATE INDEX "orders_user_id_created_at_id_idx" ON "orders"("user_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "orders_guest_order_session_id_created_at_id_idx" ON "orders"("guest_order_session_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "orders_status_created_at_id_idx" ON "orders"("status", "created_at", "id");

-- CreateIndex
CREATE INDEX "orders_phone_digest_status_idx" ON "orders"("phone_digest", "status");

-- CreateIndex
CREATE INDEX "orders_policy_revision_id_idx" ON "orders"("policy_revision_id");

-- CreateIndex
CREATE INDEX "orders_zone_revision_id_idx" ON "orders"("zone_revision_id");

-- CreateIndex
CREATE INDEX "orders_area_id_idx" ON "orders"("area_id");

-- CreateIndex
CREATE UNIQUE INDEX "orders_id_guest_order_session_id_key" ON "orders"("id", "guest_order_session_id");

-- CreateIndex
CREATE INDEX "order_items_variant_id_idx" ON "order_items"("variant_id");

-- CreateIndex
CREATE INDEX "order_items_image_media_id_idx" ON "order_items"("image_media_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_order_id_variant_id_key" ON "order_items"("order_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_events_key_key" ON "order_events"("key");

-- CreateIndex
CREATE UNIQUE INDEX "order_events_request_id_key" ON "order_events"("request_id");

-- CreateIndex
CREATE INDEX "order_events_order_id_created_at_id_idx" ON "order_events"("order_id", "created_at", "id");

-- CreateIndex
CREATE INDEX "order_events_actor_id_idx" ON "order_events"("actor_id");

-- CreateIndex
CREATE INDEX "order_events_guest_order_session_id_idx" ON "order_events"("guest_order_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "checkout_receipts_request_id_key" ON "checkout_receipts"("request_id");

-- CreateIndex
CREATE UNIQUE INDEX "checkout_receipts_order_id_key" ON "checkout_receipts"("order_id");

-- CreateIndex
CREATE INDEX "checkout_receipts_cart_id_idx" ON "checkout_receipts"("cart_id");

-- CreateIndex
CREATE INDEX "checkout_receipts_user_id_idx" ON "checkout_receipts"("user_id");

-- CreateIndex
CREATE INDEX "checkout_receipts_guest_order_session_id_idx" ON "checkout_receipts"("guest_order_session_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_order_id_key" ON "payments"("order_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_settlement_request_id_key" ON "payments"("settlement_request_id");

-- CreateIndex
CREATE UNIQUE INDEX "payments_settlement_reference_key" ON "payments"("settlement_reference");

-- CreateIndex
CREATE INDEX "payments_settled_by_id_idx" ON "payments"("settled_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "notification_queue_key_key" ON "notification_queue"("key");

-- CreateIndex
CREATE INDEX "notification_queue_order_id_idx" ON "notification_queue"("order_id");

-- CreateIndex
CREATE INDEX "notification_queue_status_next_attempt_at_idx" ON "notification_queue"("status", "next_attempt_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_queue_event_id_template_key" ON "notification_queue"("event_id", "template");

-- CreateIndex
CREATE INDEX "inventory_movements_user_id_idx" ON "inventory_movements"("user_id");

-- CreateIndex
CREATE INDEX "inventory_movements_order_id_guest_order_session_id_idx" ON "inventory_movements"("order_id", "guest_order_session_id");

-- CreateIndex
CREATE INDEX "inventory_movements_guest_order_session_id_idx" ON "inventory_movements"("guest_order_session_id");

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_guest_order_session_id_fkey" FOREIGN KEY ("guest_order_session_id") REFERENCES "guest_order_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_order_id_guest_order_session_id_fkey" FOREIGN KEY ("order_id", "guest_order_session_id") REFERENCES "orders"("id", "guest_order_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policies" ADD CONSTRAINT "commerce_policies_draft_revision_id_fkey" FOREIGN KEY ("draft_revision_id") REFERENCES "commerce_policy_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policies" ADD CONSTRAINT "commerce_policies_published_revision_id_fkey" FOREIGN KEY ("published_revision_id") REFERENCES "commerce_policy_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policies" ADD CONSTRAINT "commerce_policies_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policy_revisions" ADD CONSTRAINT "commerce_policy_revisions_policy_id_fkey" FOREIGN KEY ("policy_id") REFERENCES "commerce_policies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policy_revisions" ADD CONSTRAINT "commerce_policy_revisions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policy_revisions" ADD CONSTRAINT "commerce_policy_revisions_terms_snapshot_id_fkey" FOREIGN KEY ("terms_snapshot_id") REFERENCES "publication_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commerce_policy_revisions" ADD CONSTRAINT "commerce_policy_revisions_returns_snapshot_id_fkey" FOREIGN KEY ("returns_snapshot_id") REFERENCES "publication_snapshots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zones" ADD CONSTRAINT "delivery_zones_draft_revision_id_fkey" FOREIGN KEY ("draft_revision_id") REFERENCES "delivery_zone_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zones" ADD CONSTRAINT "delivery_zones_published_revision_id_fkey" FOREIGN KEY ("published_revision_id") REFERENCES "delivery_zone_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zones" ADD CONSTRAINT "delivery_zones_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zone_revisions" ADD CONSTRAINT "delivery_zone_revisions_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "delivery_zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_zone_revisions" ADD CONSTRAINT "delivery_zone_revisions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_areas" ADD CONSTRAINT "delivery_areas_zone_id_fkey" FOREIGN KEY ("zone_id") REFERENCES "delivery_zones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delivery_areas" ADD CONSTRAINT "delivery_areas_revision_id_fkey" FOREIGN KEY ("revision_id") REFERENCES "delivery_zone_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_addresses" ADD CONSTRAINT "customer_addresses_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "delivery_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_guest_order_session_id_fkey" FOREIGN KEY ("guest_order_session_id") REFERENCES "guest_order_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_policy_revision_id_fkey" FOREIGN KEY ("policy_revision_id") REFERENCES "commerce_policy_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_zone_revision_id_fkey" FOREIGN KEY ("zone_revision_id") REFERENCES "delivery_zone_revisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "delivery_areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_image_media_id_fkey" FOREIGN KEY ("image_media_id") REFERENCES "media_assets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_events" ADD CONSTRAINT "order_events_guest_order_session_id_fkey" FOREIGN KEY ("guest_order_session_id") REFERENCES "guest_order_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_receipts" ADD CONSTRAINT "checkout_receipts_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_receipts" ADD CONSTRAINT "checkout_receipts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_receipts" ADD CONSTRAINT "checkout_receipts_guest_order_session_id_fkey" FOREIGN KEY ("guest_order_session_id") REFERENCES "guest_order_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkout_receipts" ADD CONSTRAINT "checkout_receipts_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_settled_by_id_fkey" FOREIGN KEY ("settled_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_queue" ADD CONSTRAINT "notification_queue_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "order_events"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Owner-confirmed policy values remain unconfigured until guarded publication.
CREATE SEQUENCE orders_number_seq AS BIGINT MINVALUE 1 START WITH 1 NO CYCLE;
REVOKE ALL ON SEQUENCE orders_number_seq FROM PUBLIC;
GRANT USAGE ON SEQUENCE orders_number_seq TO goody_verse_runtime;

ALTER TABLE commerce_policies ADD CONSTRAINT commerce_policy_singleton CHECK (key='checkout' AND version>=0),
 ADD CONSTRAINT commerce_policy_publication_shape CHECK ((published_revision_id IS NULL)=(published_at IS NULL));
ALTER TABLE commerce_policy_revisions ADD CONSTRAINT commerce_policy_revision_shape CHECK (
 revision>0 AND jsonb_typeof(data)='object' AND octet_length(data::text)<=1048576);
ALTER TABLE delivery_zones ADD CONSTRAINT delivery_zone_state CHECK (
 version>=0 AND status IN ('draft','published','archived') AND
 (status<>'published' OR (published_revision_id IS NOT NULL AND published_at IS NOT NULL)));
ALTER TABLE delivery_zone_revisions ADD CONSTRAINT delivery_revision_shape CHECK (
 revision>0 AND jsonb_typeof(data)='object' AND octet_length(data::text)<=1048576);
ALTER TABLE delivery_areas ADD CONSTRAINT delivery_area_shape CHECK (
 area_key ~ '^[a-f0-9]{64}$' AND length(btrim(division)) BETWEEN 1 AND 100 AND
 length(btrim(district)) BETWEEN 1 AND 100 AND length(btrim(area)) BETWEEN 1 AND 100);
CREATE UNIQUE INDEX delivery_area_active_assignment ON delivery_areas(area_key) WHERE is_active;
ALTER TABLE guest_order_sessions ADD CONSTRAINT guest_order_session_shape CHECK (
 token_digest ~ '^[a-f0-9]{64}$' AND expires_at>created_at);
ALTER TABLE customer_addresses ADD CONSTRAINT customer_address_shape CHECK (
 version>=0 AND length(btrim(label)) BETWEEN 1 AND 80 AND
 length(btrim(recipient_name)) BETWEEN 1 AND 120 AND phone ~ '^01[0-9]{9}$' AND
 length(btrim(address_line)) BETWEEN 1 AND 500 AND
 (postal_code IS NULL OR postal_code ~ '^[0-9]{4}$') AND (archived_at IS NULL OR NOT is_default));
CREATE UNIQUE INDEX customer_address_active_default ON customer_addresses(user_id)
 WHERE is_default AND archived_at IS NULL;
ALTER TABLE orders ADD CONSTRAINT order_owner_shape CHECK (
 (user_id IS NOT NULL AND guest_order_session_id IS NULL AND claimed_at IS NULL) OR
 (user_id IS NULL AND guest_order_session_id IS NOT NULL AND claimed_at IS NULL) OR
 (user_id IS NOT NULL AND guest_order_session_id IS NOT NULL AND claimed_at IS NOT NULL)),
 ADD CONSTRAINT order_state_shape CHECK (version>=0 AND
 status IN ('pending','confirmed','packed','shipped','delivered','cancelled') AND
 payment_status IN ('unpaid','cash_collected') AND (payment_status<>'cash_collected' OR status='delivered')),
 ADD CONSTRAINT order_reference_shape CHECK (number ~ '^GV-[0-9]{1,20}$' AND phone_digest ~ '^[a-f0-9]{64}$'),
 ADD CONSTRAINT order_amount_shape CHECK (
 subtotal_poisha>=0 AND delivery_poisha>=0 AND vat_poisha>=0 AND added_vat_poisha>=0 AND
 added_vat_poisha<=vat_poisha AND total_poisha>=0 AND
 subtotal_poisha::bigint+delivery_poisha+added_vat_poisha=total_poisha),
 ADD CONSTRAINT order_snapshot_shape CHECK (
 jsonb_typeof(contact_snapshot)='object' AND octet_length(contact_snapshot::text)<=16384 AND
 jsonb_typeof(address_snapshot)='object' AND octet_length(address_snapshot::text)<=16384 AND
 jsonb_typeof(zone_snapshot)='object' AND octet_length(zone_snapshot::text)<=1048576 AND
 jsonb_typeof(policy_snapshot)='object' AND octet_length(policy_snapshot::text)<=1048576 AND
 jsonb_typeof(terms_snapshot)='object' AND octet_length(terms_snapshot::text)<=1048576 AND
 jsonb_typeof(returns_snapshot)='object' AND octet_length(returns_snapshot::text)<=1048576),
 ADD CONSTRAINT order_shipping_shape CHECK (
 (carrier IS NULL)=(tracking_reference IS NULL) AND
 (carrier IS NULL OR (length(btrim(carrier)) BETWEEN 1 AND 80 AND length(btrim(tracking_reference)) BETWEEN 1 AND 120)) AND
 (status NOT IN ('shipped','delivered') OR carrier IS NOT NULL));
ALTER TABLE order_items ADD CONSTRAINT order_item_shape CHECK (
 quantity BETWEEN 1 AND 10 AND length(btrim(title)) BETWEEN 1 AND 250 AND length(btrim(sku)) BETWEEN 1 AND 100 AND
 unit_price_poisha>=0 AND subtotal_poisha>=0 AND vat_poisha>=0 AND added_vat_poisha>=0 AND total_poisha>=0 AND
 added_vat_poisha<=vat_poisha AND unit_price_poisha::bigint*quantity=subtotal_poisha AND
 subtotal_poisha::bigint+added_vat_poisha=total_poisha AND
 ((image_media_id IS NULL AND image_snapshot IS NULL) OR
  (image_media_id IS NOT NULL AND image_snapshot IS NOT NULL AND jsonb_typeof(image_snapshot)='object' AND octet_length(image_snapshot::text)<=16384)));
ALTER TABLE order_events ADD CONSTRAINT order_event_shape CHECK (
 kind IN ('created','confirmed','packed','shipped','delivered','cancelled','claimed','cash_collected') AND
 length(key) BETWEEN 1 AND 200 AND jsonb_typeof(data)='object' AND octet_length(data::text)<=16384 AND
 ((actor_kind IN ('admin','customer') AND actor_id IS NOT NULL AND guest_order_session_id IS NULL) OR
  (actor_kind='guest' AND actor_id IS NULL AND guest_order_session_id IS NOT NULL)) AND
 ((request_id IS NULL AND request_digest IS NULL) OR
  (request_id IS NOT NULL AND request_digest IS NOT NULL AND request_digest ~ '^[a-f0-9]{64}$')));
ALTER TABLE checkout_receipts ADD CONSTRAINT checkout_receipt_shape CHECK (
 num_nonnulls(user_id,guest_order_session_id)=1 AND
 owner_digest ~ '^[a-f0-9]{64}$' AND input_digest ~ '^[a-f0-9]{64}$' AND quote_digest ~ '^[a-f0-9]{64}$');
ALTER TABLE payments ADD CONSTRAINT cod_payment_shape CHECK (
 method='cod' AND version>=0 AND amount_poisha>=0 AND
 ((status='unpaid' AND settlement_request_id IS NULL AND settlement_reference IS NULL AND settled_at IS NULL AND settled_by_id IS NULL) OR
  (status='cash_collected' AND settlement_request_id IS NOT NULL AND settlement_reference IS NOT NULL AND
   length(btrim(settlement_reference)) BETWEEN 1 AND 120 AND settled_at IS NOT NULL AND settled_by_id IS NOT NULL)));
ALTER TABLE notification_queue ADD CONSTRAINT unsent_outbox_shape CHECK (
 status='pending' AND attempts=0 AND next_attempt_at IS NULL AND length(key) BETWEEN 1 AND 200 AND
 template IN ('order_received','order_confirmed','order_packed','order_shipped','order_delivered','order_cancelled','cod_collected'));

-- Existing movements retain their actor and reason. Only the explicit guest-order shape can omit user_id.
ALTER TABLE inventory_movements ADD CONSTRAINT inventory_actor_provenance CHECK (
 (actor_kind='admin' AND user_id IS NOT NULL AND guest_order_session_id IS NULL AND
  (order_id IS NULL OR reason='cancel')) OR
 (actor_kind='customer' AND user_id IS NOT NULL AND guest_order_session_id IS NULL AND order_id IS NOT NULL AND reason IN ('sale','cancel')) OR
 (actor_kind='guest' AND user_id IS NULL AND guest_order_session_id IS NOT NULL AND order_id IS NOT NULL AND reason IN ('sale','cancel')));
CREATE UNIQUE INDEX inventory_order_variant_reason_unique ON inventory_movements(order_id,variant_id,reason)
 WHERE order_id IS NOT NULL;

CREATE FUNCTION verify_commerce_pointer() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
 SET search_path=pg_catalog,goody_verse AS $$
BEGIN
 IF TG_TABLE_NAME='commerce_policies' THEN
  IF NEW.draft_revision_id IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM goody_verse.commerce_policy_revisions WHERE id=NEW.draft_revision_id AND policy_id=NEW.id
  ) THEN RAISE EXCEPTION 'Invalid policy draft pointer' USING ERRCODE='23514'; END IF;
  IF NEW.published_revision_id IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM goody_verse.commerce_policy_revisions WHERE id=NEW.published_revision_id AND policy_id=NEW.id
  ) THEN RAISE EXCEPTION 'Invalid policy publication pointer' USING ERRCODE='23514'; END IF;
 ELSE
  IF NEW.draft_revision_id IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM goody_verse.delivery_zone_revisions WHERE id=NEW.draft_revision_id AND zone_id=NEW.id
  ) THEN RAISE EXCEPTION 'Invalid delivery draft pointer' USING ERRCODE='23514'; END IF;
  IF NEW.published_revision_id IS NOT NULL AND NOT EXISTS (
   SELECT 1 FROM goody_verse.delivery_zone_revisions WHERE id=NEW.published_revision_id AND zone_id=NEW.id
  ) THEN RAISE EXCEPTION 'Invalid delivery publication pointer' USING ERRCODE='23514'; END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER commerce_policy_pointer_guard BEFORE INSERT OR UPDATE ON commerce_policies
 FOR EACH ROW EXECUTE FUNCTION verify_commerce_pointer();
CREATE TRIGGER delivery_zone_pointer_guard BEFORE INSERT OR UPDATE ON delivery_zones
 FOR EACH ROW EXECUTE FUNCTION verify_commerce_pointer();

CREATE FUNCTION protect_order_history() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
 SET search_path=pg_catalog,goody_verse AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'pending' OR NEW.payment_status<>'unpaid' OR NEW.version<>0 OR NEW.claimed_at IS NOT NULL OR
   NEW.phone_confirmed_at IS NOT NULL OR NEW.carrier IS NOT NULL THEN
   RAISE EXCEPTION 'Invalid initial order state' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
 END IF;
 IF NEW.version<>OLD.version+1 OR
  (to_jsonb(NEW)-ARRAY['updated_at','version','status','payment_status','user_id','claimed_at','phone_confirmed_at','carrier','tracking_reference'])
  IS DISTINCT FROM
  (to_jsonb(OLD)-ARRAY['updated_at','version','status','payment_status','user_id','claimed_at','phone_confirmed_at','carrier','tracking_reference'])
 THEN RAISE EXCEPTION 'Order snapshots are immutable' USING ERRCODE='23514'; END IF;
 IF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.claimed_at IS DISTINCT FROM OLD.claimed_at THEN
  IF OLD.user_id IS NOT NULL OR OLD.claimed_at IS NOT NULL OR OLD.guest_order_session_id IS NULL OR
   NEW.user_id IS NULL OR NEW.claimed_at IS NULL OR NEW.status<>OLD.status OR NEW.payment_status<>OLD.payment_status OR
   NOT EXISTS (SELECT 1 FROM goody_verse.users u WHERE u.id=NEW.user_id AND u.role='customer' AND u.status='active' AND
    u.email_verified AND u.email_verified_at IS NOT NULL AND
    nullif(lower(btrim(OLD.contact_snapshot->>'email')),'') IS NOT NULL AND
    lower(u.email)=lower(btrim(OLD.contact_snapshot->>'email')))
  THEN RAISE EXCEPTION 'Invalid order claim' USING ERRCODE='23514'; END IF;
 END IF;
 IF NEW.status<>OLD.status AND NOT (
  (OLD.status='pending' AND NEW.status IN ('confirmed','cancelled')) OR
  (OLD.status='confirmed' AND NEW.status IN ('packed','cancelled')) OR
  (OLD.status='packed' AND NEW.status IN ('shipped','cancelled')) OR
  (OLD.status='shipped' AND NEW.status='delivered')
 ) THEN RAISE EXCEPTION 'Invalid order transition' USING ERRCODE='23514'; END IF;
 IF OLD.phone_confirmed_at IS NOT NULL AND NEW.phone_confirmed_at IS DISTINCT FROM OLD.phone_confirmed_at THEN
  RAISE EXCEPTION 'Phone confirmation is immutable' USING ERRCODE='23514';
 END IF;
 IF NEW.phone_confirmed_at IS DISTINCT FROM OLD.phone_confirmed_at AND
  NOT (OLD.status='pending' AND NEW.status='confirmed' AND NEW.phone_confirmed_at IS NOT NULL)
 THEN RAISE EXCEPTION 'Invalid phone confirmation' USING ERRCODE='23514'; END IF;
 IF NEW.status='confirmed' AND NEW.requires_phone_confirmation AND NEW.phone_confirmed_at IS NULL THEN
  RAISE EXCEPTION 'Human confirmation required' USING ERRCODE='23514';
 END IF;
 IF NEW.carrier IS DISTINCT FROM OLD.carrier OR NEW.tracking_reference IS DISTINCT FROM OLD.tracking_reference THEN
  IF OLD.status<>'packed' OR NEW.status<>'shipped' OR OLD.carrier IS NOT NULL OR NEW.carrier IS NULL THEN
   RAISE EXCEPTION 'Invalid shipping reference change' USING ERRCODE='23514';
  END IF;
 END IF;
 IF NEW.payment_status<>OLD.payment_status AND NOT (
  OLD.payment_status='unpaid' AND NEW.payment_status='cash_collected' AND NEW.status='delivered' AND
  EXISTS (SELECT 1 FROM goody_verse.payments p WHERE p.order_id=NEW.id AND p.method='cod' AND
   p.status='cash_collected' AND p.amount_poisha=NEW.total_poisha)
 ) THEN RAISE EXCEPTION 'Invalid COD settlement' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER order_history_guard BEFORE INSERT OR UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION protect_order_history();
CREATE TRIGGER order_delete_guard BEFORE DELETE ON orders FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

CREATE FUNCTION protect_cod_payment() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
 SET search_path=pg_catalog,goody_verse AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'unpaid' OR NEW.version<>0 THEN
   RAISE EXCEPTION 'COD must begin unpaid' USING ERRCODE='23514';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM goody_verse.orders o WHERE o.id=NEW.order_id AND o.total_poisha=NEW.amount_poisha) THEN
   RAISE EXCEPTION 'COD amount mismatch' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
 END IF;
 IF (to_jsonb(NEW)-ARRAY['updated_at','version','status','settlement_request_id','settlement_reference','settled_at','settled_by_id'])
  IS DISTINCT FROM
  (to_jsonb(OLD)-ARRAY['updated_at','version','status','settlement_request_id','settlement_reference','settled_at','settled_by_id'])
  OR NEW.version<>OLD.version+1 OR OLD.status<>'unpaid' OR NEW.status<>'cash_collected' OR
  NOT EXISTS (SELECT 1 FROM goody_verse.orders o WHERE o.id=NEW.order_id AND o.status='delivered' AND o.total_poisha=NEW.amount_poisha) OR
  NOT EXISTS (SELECT 1 FROM goody_verse.users u WHERE u.id=NEW.settled_by_id AND u.role='admin' AND u.status='active')
 THEN RAISE EXCEPTION 'Invalid COD settlement' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER cod_payment_guard BEFORE INSERT OR UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION protect_cod_payment();

CREATE FUNCTION verify_commerce_provenance() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
 SET search_path=pg_catalog,goody_verse AS $$
BEGIN
 IF TG_TABLE_NAME='inventory_movements' THEN
  IF NEW.actor_kind='admin' AND NOT EXISTS (
   SELECT 1 FROM goody_verse.users WHERE id=NEW.user_id AND role='admin' AND status='active'
  ) THEN RAISE EXCEPTION 'Invalid inventory administrator' USING ERRCODE='23514'; END IF;
  IF NEW.actor_kind='customer' AND NOT EXISTS (
   SELECT 1 FROM goody_verse.orders WHERE id=NEW.order_id AND user_id=NEW.user_id
  ) THEN RAISE EXCEPTION 'Invalid inventory customer' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='delivery_areas' THEN
  IF NOT EXISTS (SELECT 1 FROM goody_verse.delivery_zone_revisions WHERE id=NEW.revision_id AND zone_id=NEW.zone_id) THEN
   RAISE EXCEPTION 'Invalid delivery area revision' USING ERRCODE='23514';
  END IF;
 ELSIF TG_TABLE_NAME='order_events' THEN
  IF NEW.actor_kind='guest' AND NOT EXISTS (
   SELECT 1 FROM goody_verse.orders WHERE id=NEW.order_id AND guest_order_session_id=NEW.guest_order_session_id AND user_id IS NULL
  ) THEN RAISE EXCEPTION 'Invalid guest event' USING ERRCODE='23514'; END IF;
 ELSIF TG_TABLE_NAME='notification_queue' THEN
  IF NOT EXISTS (SELECT 1 FROM goody_verse.order_events WHERE id=NEW.event_id AND order_id=NEW.order_id) THEN
   RAISE EXCEPTION 'Invalid outbox event' USING ERRCODE='23514';
  END IF;
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER inventory_commerce_actor_guard BEFORE INSERT ON inventory_movements FOR EACH ROW EXECUTE FUNCTION verify_commerce_provenance();
CREATE TRIGGER delivery_area_revision_guard BEFORE INSERT OR UPDATE ON delivery_areas FOR EACH ROW EXECUTE FUNCTION verify_commerce_provenance();
CREATE TRIGGER order_event_provenance_guard BEFORE INSERT ON order_events FOR EACH ROW EXECUTE FUNCTION verify_commerce_provenance();
CREATE TRIGGER outbox_event_guard BEFORE INSERT ON notification_queue FOR EACH ROW EXECUTE FUNCTION verify_commerce_provenance();

REVOKE ALL ON FUNCTION verify_commerce_pointer(),protect_order_history(),protect_cod_payment(),verify_commerce_provenance() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION verify_commerce_pointer(),protect_order_history(),protect_cod_payment(),verify_commerce_provenance() TO goody_verse_runtime;

ALTER TABLE commerce_policies ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON commerce_policies FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON commerce_policies TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON commerce_policies FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON commerce_policies FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON commerce_policies FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE commerce_policy_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON commerce_policy_revisions FROM PUBLIC;
GRANT SELECT,INSERT ON commerce_policy_revisions TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON commerce_policy_revisions FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON commerce_policy_revisions FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE TRIGGER commerce_policy_revisions_history_guard BEFORE UPDATE OR DELETE ON commerce_policy_revisions FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON delivery_zones FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON delivery_zones TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON delivery_zones FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON delivery_zones FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON delivery_zones FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE delivery_zone_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON delivery_zone_revisions FROM PUBLIC;
GRANT SELECT,INSERT ON delivery_zone_revisions TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON delivery_zone_revisions FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON delivery_zone_revisions FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE TRIGGER delivery_zone_revisions_history_guard BEFORE UPDATE OR DELETE ON delivery_zone_revisions FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

ALTER TABLE delivery_areas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON delivery_areas FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON delivery_areas TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON delivery_areas FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON delivery_areas FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON delivery_areas FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE guest_order_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON guest_order_sessions FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON guest_order_sessions TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON guest_order_sessions FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON guest_order_sessions FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON guest_order_sessions FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE customer_addresses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON customer_addresses FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON customer_addresses TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON customer_addresses FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON customer_addresses FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON customer_addresses FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON orders FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON orders TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON orders FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON orders FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON orders FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_items FROM PUBLIC;
GRANT SELECT,INSERT ON order_items TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON order_items FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON order_items FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE TRIGGER order_items_history_guard BEFORE UPDATE OR DELETE ON order_items FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON order_events FROM PUBLIC;
GRANT SELECT,INSERT ON order_events TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON order_events FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON order_events FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE TRIGGER order_events_history_guard BEFORE UPDATE OR DELETE ON order_events FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

ALTER TABLE checkout_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON checkout_receipts FROM PUBLIC;
GRANT SELECT,INSERT ON checkout_receipts TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON checkout_receipts FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON checkout_receipts FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE TRIGGER checkout_receipts_history_guard BEFORE UPDATE OR DELETE ON checkout_receipts FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON payments FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON payments TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON payments FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON payments FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON payments FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);

ALTER TABLE notification_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON notification_queue FROM PUBLIC;
GRANT SELECT,INSERT ON notification_queue TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON notification_queue FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON notification_queue FOR INSERT TO goody_verse_runtime WITH CHECK (true);

-- Supabase roles may be absent in the isolated test cluster. Neither browser role receives access.
DO $$
DECLARE browser_role text;
BEGIN
 FOREACH browser_role IN ARRAY ARRAY['anon','authenticated'] LOOP
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname=browser_role) THEN
   EXECUTE format('REVOKE ALL ON commerce_policies,commerce_policy_revisions,delivery_zones,delivery_zone_revisions,delivery_areas,guest_order_sessions,customer_addresses,orders,order_items,order_events,checkout_receipts,payments,notification_queue FROM %I',browser_role);
   EXECUTE format('REVOKE ALL ON SEQUENCE goody_verse.orders_number_seq FROM %I',browser_role);
  END IF;
 END LOOP;
END;
$$;
COMMIT;
