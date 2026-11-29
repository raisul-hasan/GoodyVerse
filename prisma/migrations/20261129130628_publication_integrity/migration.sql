BEGIN;
SET search_path = goody_verse, pg_catalog;
-- CreateIndex
CREATE INDEX "publication_snapshots_created_by_created_at_idx" ON "publication_snapshots"("created_by", "created_at");
-- Publication identity, append-only history, ledger consistency and least-privilege runtime.
SET search_path = goody_verse, pg_catalog;
ALTER TABLE publication_snapshots ADD CONSTRAINT snapshot_one_source CHECK (
  num_nonnulls(author_id, category_id, tag_id, product_id, collection_id,
    homepage_section_id, banner_id, page_id, navigation_menu_id, setting_id) = 1),
  ADD CONSTRAINT snapshot_revision_positive CHECK (revision > 0),
  ADD CONSTRAINT snapshot_data_object CHECK (jsonb_typeof(data) = 'object');
ALTER TABLE content_revisions ADD CONSTRAINT content_revision_positive CHECK (revision_number > 0);
CREATE FUNCTION reject_history_mutation() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  RAISE EXCEPTION 'History is append-only' USING ERRCODE = '23514';
END;
$$;
CREATE FUNCTION verify_publication_pointer() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, goody_verse AS $$
DECLARE source jsonb;
BEGIN
  IF NEW.published_snapshot_id IS NOT NULL THEN
    SELECT to_jsonb(s) INTO source FROM goody_verse.publication_snapshots s WHERE s.id = NEW.published_snapshot_id;
    IF source IS NULL OR (source ->> TG_ARGV[0]) IS DISTINCT FROM NEW.id::text THEN
      RAISE EXCEPTION 'Publication must reference its own snapshot' USING ERRCODE = '23514';
    END IF;
  END IF;
  IF NEW.status = 'published' AND to_jsonb(NEW) ? 'published_slug' THEN
    IF coalesce(to_jsonb(NEW)->>'published_slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       OR (source->'data'->>'slug') IS DISTINCT FROM (to_jsonb(NEW)->>'published_slug') THEN
      RAISE EXCEPTION 'Live URL must match its own published snapshot' USING ERRCODE = '23514';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE FUNCTION verify_stock_ledger() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, goody_verse AS $$
DECLARE target uuid; current_stock integer; ledger_stock bigint;
BEGIN
  IF TG_TABLE_NAME = 'variants' THEN target := NEW.id; ELSE target := NEW.variant_id; END IF;
  SELECT stock INTO current_stock FROM goody_verse.variants WHERE id = target FOR UPDATE;
  SELECT coalesce(sum(delta::bigint), 0) INTO ledger_stock FROM goody_verse.inventory_movements WHERE variant_id = target;
  IF current_stock IS DISTINCT FROM ledger_stock THEN
    RAISE EXCEPTION 'Stock must match its movement ledger' USING ERRCODE = '23514';
  END IF;
  RETURN NULL;
END;
$$;
CREATE CONSTRAINT TRIGGER variant_ledger_guard AFTER INSERT OR UPDATE ON variants
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verify_stock_ledger();
CREATE CONSTRAINT TRIGGER movement_ledger_guard AFTER INSERT ON inventory_movements
DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verify_stock_ledger();
ALTER TABLE authors ADD CONSTRAINT authors_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT authors_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER authors_snapshot_guard BEFORE INSERT OR UPDATE ON authors
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('author_id');
ALTER TABLE categories ADD CONSTRAINT categories_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT categories_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER categories_snapshot_guard BEFORE INSERT OR UPDATE ON categories
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('category_id');
ALTER TABLE tags ADD CONSTRAINT tags_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT tags_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER tags_snapshot_guard BEFORE INSERT OR UPDATE ON tags
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('tag_id');
ALTER TABLE products ADD CONSTRAINT products_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT products_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER products_snapshot_guard BEFORE INSERT OR UPDATE ON products
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('product_id');
ALTER TABLE collections ADD CONSTRAINT collections_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT collections_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER collections_snapshot_guard BEFORE INSERT OR UPDATE ON collections
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('collection_id');
ALTER TABLE homepage_sections ADD CONSTRAINT homepage_sections_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT homepage_sections_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER homepage_sections_snapshot_guard BEFORE INSERT OR UPDATE ON homepage_sections
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('homepage_section_id');
ALTER TABLE banners ADD CONSTRAINT banners_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT banners_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER banners_snapshot_guard BEFORE INSERT OR UPDATE ON banners
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('banner_id');
ALTER TABLE pages ADD CONSTRAINT pages_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT pages_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER pages_snapshot_guard BEFORE INSERT OR UPDATE ON pages
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('page_id');
ALTER TABLE navigation_menus ADD CONSTRAINT navigation_menus_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT navigation_menus_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER navigation_menus_snapshot_guard BEFORE INSERT OR UPDATE ON navigation_menus
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('navigation_menu_id');
ALTER TABLE settings ADD CONSTRAINT settings_version_nonnegative CHECK (version >= 0),
  ADD CONSTRAINT settings_live_snapshot_required CHECK (status <> 'published' OR (published_snapshot_id IS NOT NULL AND published_at IS NOT NULL));
CREATE TRIGGER settings_snapshot_guard BEFORE INSERT OR UPDATE ON settings
FOR EACH ROW EXECUTE FUNCTION verify_publication_pointer('setting_id');
CREATE TRIGGER audit_logs_append_only BEFORE UPDATE OR DELETE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER publication_snapshots_append_only BEFORE UPDATE OR DELETE ON publication_snapshots
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER content_revisions_append_only BEFORE UPDATE OR DELETE ON content_revisions
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER inventory_movements_append_only BEFORE UPDATE OR DELETE ON inventory_movements
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER bootstrap_events_append_only BEFORE UPDATE OR DELETE ON bootstrap_events
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
CREATE TRIGGER media_usages_append_only BEFORE UPDATE OR DELETE ON media_usages
FOR EACH ROW EXECUTE FUNCTION reject_history_mutation();
REVOKE ALL ON SCHEMA goody_verse FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA goody_verse FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA goody_verse FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA goody_verse FROM PUBLIC;
GRANT USAGE ON SCHEMA goody_verse TO goody_verse_runtime;

CREATE FUNCTION protect_ready_media() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, goody_verse AS $$
BEGIN
  IF OLD.status = 'ready' AND
    (OLD.storage_provider, OLD.bucket, OLD.object_key, OLD.content_type, OLD.bytes, OLD.width, OLD.height, OLD.renditions)
    IS DISTINCT FROM
    (NEW.storage_provider, NEW.bucket, NEW.object_key, NEW.content_type, NEW.bytes, NEW.width, NEW.height, NEW.renditions) THEN
    RAISE EXCEPTION 'Ready image bytes are immutable; upload a new asset' USING ERRCODE = '23514';
  END IF;
  IF NEW.status = 'archived' AND (
    EXISTS (SELECT 1 FROM goody_verse.media_usages WHERE media_asset_id = NEW.id) OR
    EXISTS (SELECT 1 FROM goody_verse.product_images WHERE media_asset_id = NEW.id) OR
    EXISTS (SELECT 1 FROM goody_verse.authors WHERE portrait_media_id = NEW.id) OR
    EXISTS (SELECT 1 FROM goody_verse.categories WHERE image_media_id = NEW.id) OR
    EXISTS (SELECT 1 FROM goody_verse.collections WHERE image_media_id = NEW.id) OR
    EXISTS (SELECT 1 FROM goody_verse.banners WHERE image_media_id = NEW.id)
  ) THEN
    RAISE EXCEPTION 'Referenced media cannot be archived' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER ready_media_guard BEFORE UPDATE ON media_assets FOR EACH ROW EXECUTE FUNCTION protect_ready_media();
CREATE FUNCTION verify_snapshot_media() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, goody_verse AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM goody_verse.media_assets WHERE id=NEW.media_asset_id AND status='ready' AND length(btrim(alt)) > 0) THEN
    RAISE EXCEPTION 'Snapshots require ready media with alt text' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER snapshot_media_guard BEFORE INSERT ON media_usages FOR EACH ROW EXECUTE FUNCTION verify_snapshot_media();
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON users FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON users TO goody_verse_runtime;
ALTER TABLE auth_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON auth_accounts FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON auth_accounts TO goody_verse_runtime;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON sessions FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON sessions TO goody_verse_runtime;
ALTER TABLE verification_tokens ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON verification_tokens FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON verification_tokens TO goody_verse_runtime;
ALTER TABLE admin_two_factors ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON admin_two_factors FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON admin_two_factors TO goody_verse_runtime;
ALTER TABLE admin_session_assurances ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON admin_session_assurances FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON admin_session_assurances TO goody_verse_runtime;
ALTER TABLE recovery_codes ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON recovery_codes FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON recovery_codes TO goody_verse_runtime;
ALTER TABLE bootstrap_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON bootstrap_events FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON bootstrap_events TO goody_verse_runtime;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON rate_limits FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON rate_limits TO goody_verse_runtime;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON audit_logs FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON audit_logs TO goody_verse_runtime;
ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON media_assets FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON media_assets TO goody_verse_runtime;
ALTER TABLE authors ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON authors FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON authors TO goody_verse_runtime;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON categories FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON categories TO goody_verse_runtime;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON tags FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON tags TO goody_verse_runtime;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON products FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON products TO goody_verse_runtime;
ALTER TABLE variants ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON variants FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON variants TO goody_verse_runtime;
ALTER TABLE product_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON product_categories FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON product_categories TO goody_verse_runtime;
ALTER TABLE product_tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON product_tags FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON product_tags TO goody_verse_runtime;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON product_images FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON product_images TO goody_verse_runtime;
ALTER TABLE collections ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON collections FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON collections TO goody_verse_runtime;
ALTER TABLE collection_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON collection_products FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON collection_products TO goody_verse_runtime;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON inventory_movements FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON inventory_movements TO goody_verse_runtime;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON homepage_sections FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON homepage_sections TO goody_verse_runtime;
ALTER TABLE banners ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON banners FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON banners TO goody_verse_runtime;
ALTER TABLE pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON pages FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON pages TO goody_verse_runtime;
ALTER TABLE navigation_menus ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON navigation_menus FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON navigation_menus TO goody_verse_runtime;
ALTER TABLE navigation_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON navigation_items FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON navigation_items TO goody_verse_runtime;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON settings FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON settings TO goody_verse_runtime;
ALTER TABLE publication_snapshots ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON publication_snapshots FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON publication_snapshots TO goody_verse_runtime;
ALTER TABLE content_revisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON content_revisions FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON content_revisions TO goody_verse_runtime;
ALTER TABLE media_usages ENABLE ROW LEVEL SECURITY;
CREATE POLICY server_runtime ON media_usages FOR ALL TO goody_verse_runtime USING (true) WITH CHECK (true);
GRANT SELECT, INSERT ON media_usages TO goody_verse_runtime;
GRANT DELETE ON sessions, verification_tokens, admin_session_assurances, admin_two_factors, recovery_codes TO goody_verse_runtime;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA goody_verse FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA goody_verse REVOKE ALL ON TABLES FROM PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA goody_verse REVOKE ALL ON FUNCTIONS FROM PUBLIC;

CREATE FUNCTION verify_assurance_session_owner() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, goody_verse AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM goody_verse.sessions
      WHERE id = NEW.session_id AND user_id = NEW.user_id AND expires_at >= NEW.expires_at) THEN
    RAISE EXCEPTION 'Second-factor assurance must belong to its session' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER assurance_session_owner_guard BEFORE INSERT OR UPDATE ON admin_session_assurances
FOR EACH ROW EXECUTE FUNCTION verify_assurance_session_owner();
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA goody_verse FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON SCHEMA goody_verse FROM anon;
    REVOKE ALL ON ALL TABLES IN SCHEMA goody_verse FROM anon;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA goody_verse FROM anon;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA goody_verse FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON SCHEMA goody_verse FROM authenticated;
    REVOKE ALL ON ALL TABLES IN SCHEMA goody_verse FROM authenticated;
    REVOKE ALL ON ALL SEQUENCES IN SCHEMA goody_verse FROM authenticated;
    REVOKE ALL ON ALL FUNCTIONS IN SCHEMA goody_verse FROM authenticated;
  END IF;
END;
$$;
COMMIT;
