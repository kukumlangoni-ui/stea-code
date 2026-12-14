import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync, backup } from "node:sqlite";
import test from "node:test";

test("restore the pre-016 SQLite snapshot and migrate the restored copy", async t => {
  const folder = mkdtempSync(join(tmpdir(), "stea-otp-"));
  const snapshot = join(folder, "snapshot.sqlite");
  const db = new DatabaseSync(":memory:");
  t.after(() => {
    db.close();
    rmSync(folder, {recursive:true, force:true});
  });
  const sql = name => readFileSync(new URL("./migrations/"+name+".sql", import.meta.url), "utf8");
  db.exec(sql("010_users_sessions"));
  db.exec(sql("011_verification_codes"));
  db.exec(`
    INSERT INTO users(id,email,disabled) VALUES('one','test@example.invalid',1);
    INSERT INTO sessions VALUES('hash','one','test@example.invalid','2026','2027',NULL);
    INSERT INTO verification_codes(id,email,code_hash,created_at,expires_at)
      VALUES('old','test@example.invalid','digest','2026','2027');
  `);
  const rows = conn => ["users","sessions","verification_codes"].map(table =>
    conn.prepare("SELECT * FROM "+table).all());
  const original = rows(db);
  await backup(db, snapshot);
  const migration = sql("016_otp_attempts");
  db.exec(migration);
  const migrated = rows(db);
  assert.deepEqual(migrated.slice(0,2),original.slice(0,2));
  assert.equal(migrated[2][0].attempts,0);
  db.exec("UPDATE verification_codes SET attempts=2");
  const archive = new DatabaseSync(snapshot,{readOnly:true});
  try {
    assert.equal(archive.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
    assert.deepEqual(rows(archive),original);
    const copy = join(folder,"restored.sqlite");
    await backup(archive,copy);
    const recovered = new DatabaseSync(copy);
    try {
      assert.deepEqual(rows(recovered),original);
      recovered.exec(migration);
      assert.deepEqual(rows(recovered),migrated);
    } finally { recovered.close(); }
  } finally {
    archive.close();
  }
});
