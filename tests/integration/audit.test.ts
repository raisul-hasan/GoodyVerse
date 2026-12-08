import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { database, migrationConnection } from "./setup";

describe("database access and append-only history", () => {
  it("keeps all 50 application tables in the private schema with RLS enabled", async () => {
    const result = await migrationConnection.query<{
      tables: string;
      protected: string;
    }>(
      "SELECT count(*)::text AS tables, count(*) FILTER (WHERE relrowsecurity)::text AS protected FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='goody_verse' AND c.relkind='r' AND c.relname <> '_prisma_migrations'",
    );
    expect(result.rows[0]).toEqual({ tables: "50", protected: "50" });
  });
  it("denies schema creation, role administration and audit/history rewrites to runtime", async () => {
    const role = await migrationConnection.query<{
      unsafe: boolean;
      schema_create: boolean;
      audit_update: boolean;
      audit_delete: boolean;
      snapshot_update: boolean;
      movement_update: boolean;
    }>(
      "SELECT (rolsuper OR rolcreatedb OR rolcreaterole OR rolbypassrls OR rolreplication) AS unsafe, has_schema_privilege(rolname, 'goody_verse', 'CREATE') AS schema_create, has_table_privilege(rolname, 'goody_verse.audit_logs', 'UPDATE') AS audit_update, has_table_privilege(rolname, 'goody_verse.audit_logs', 'DELETE') AS audit_delete, has_table_privilege(rolname, 'goody_verse.publication_snapshots', 'UPDATE') AS snapshot_update, has_table_privilege(rolname, 'goody_verse.inventory_movements', 'UPDATE') AS movement_update FROM pg_roles WHERE rolname='goody_verse_runtime'",
    );
    expect(role.rows[0]).toEqual({
      unsafe: false,
      schema_create: false,
      audit_update: false,
      audit_delete: false,
      snapshot_update: false,
      movement_update: false,
    });
  });
  it("grants no application table privileges to PUBLIC", async () => {
    const result = await migrationConnection.query<{ count: string }>(
      "SELECT count(*)::text FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace CROSS JOIN LATERAL aclexplode(c.relacl) a WHERE n.nspname='goody_verse' AND a.grantee=0",
    );
    expect(result.rows[0].count).toBe("0");
  });
  it("allows an audit append and rejects rewriting it with runtime credentials", async () => {
    const entry = await database.auditLog.create({
      data: {
        action: "test.append",
        entity: "integration",
        entityId: randomUUID(),
      },
    });
    await expect(
      database.auditLog.update({
        where: { id: entry.id },
        data: { action: "test.rewrite" },
      }),
    ).rejects.toThrow();
    expect(
      (await database.auditLog.findUniqueOrThrow({ where: { id: entry.id } }))
        .action,
    ).toBe("test.append");
  });
});
