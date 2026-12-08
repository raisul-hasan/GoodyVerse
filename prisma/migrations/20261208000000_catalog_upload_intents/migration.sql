SET search_path = goody_verse, pg_catalog;
CREATE TABLE media_upload_intents (
 id UUID PRIMARY KEY, created_at TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at TIMESTAMPTZ(6) NOT NULL, user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
 session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE RESTRICT,
 request_key UUID NOT NULL UNIQUE, object_key TEXT NOT NULL UNIQUE,
 metadata JSONB NOT NULL, declared_type TEXT NOT NULL, declared_bytes INTEGER NOT NULL,
 state TEXT NOT NULL DEFAULT 'prepared', expires_at TIMESTAMPTZ(6) NOT NULL,
 provider_expires_at TIMESTAMPTZ(6) NOT NULL, lease_at TIMESTAMPTZ(6), version INTEGER NOT NULL DEFAULT 0,
 allocated_asset_id UUID NOT NULL UNIQUE, media_asset_id UUID UNIQUE REFERENCES media_assets(id) ON DELETE RESTRICT,
 completed_at TIMESTAMPTZ(6), cleaned_at TIMESTAMPTZ(6),
 CONSTRAINT intent_bytes CHECK (declared_bytes > 0 AND declared_bytes <= 10000000),
 CONSTRAINT intent_type CHECK (declared_type IN ('image/jpeg','image/png','image/webp')),
 CONSTRAINT intent_state CHECK (state IN ('prepared','processing','completed','failed','expired','cleaned')),
 CONSTRAINT intent_key CHECK (object_key ~ '^quarantine/[0-9a-f-]{36}/[0-9a-f-]{36}$'),
 CONSTRAINT intent_dates CHECK (expires_at > created_at AND provider_expires_at >= expires_at),
 CONSTRAINT intent_version CHECK (version >= 0)
);
CREATE INDEX media_upload_intents_user_id_state_expires_at_idx ON media_upload_intents(user_id,state,expires_at);
CREATE INDEX media_upload_intents_state_provider_expires_at_idx ON media_upload_intents(state,provider_expires_at);
ALTER TABLE media_upload_intents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON media_upload_intents FROM PUBLIC;
GRANT SELECT,INSERT,UPDATE ON media_upload_intents TO goody_verse_runtime;
CREATE POLICY server_runtime_read ON media_upload_intents FOR SELECT TO goody_verse_runtime USING (true);
CREATE POLICY server_runtime_insert ON media_upload_intents FOR INSERT TO goody_verse_runtime WITH CHECK (true);
CREATE POLICY server_runtime_update ON media_upload_intents FOR UPDATE TO goody_verse_runtime USING (true) WITH CHECK (true);
