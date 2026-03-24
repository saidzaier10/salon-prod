#!/usr/bin/env node

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { Client } = require("pg");

const MIGRATIONS_DIR = path.join(__dirname, "..", "db", "migrations");
const LOCK_ID = 420042;

function getChecksum(content) {
  return crypto.createHash("sha256").update(content).digest("hex");
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id BIGSERIAL PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      checksum TEXT NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

function listMigrationFiles() {
  if (!fs.existsSync(MIGRATIONS_DIR)) {
    return [];
  }

  return fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

async function getAppliedMigrations(client) {
  const { rows } = await client.query("SELECT filename, checksum FROM schema_migrations");
  return new Map(rows.map((row) => [row.filename, row.checksum]));
}

async function applyMigration(client, filename) {
  const fullPath = path.join(MIGRATIONS_DIR, filename);
  const sql = fs.readFileSync(fullPath, "utf8");
  const checksum = getChecksum(sql);

  console.log(`-> Applying ${filename}`);
  await client.query(sql);
  await client.query(
    "INSERT INTO schema_migrations (filename, checksum) VALUES ($1, $2)",
    [filename, checksum]
  );
  console.log(`   Applied ${filename}`);
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is required.");
    process.exit(1);
  }

  const client = new Client({ connectionString: process.env.DATABASE_URL });

  try {
    await client.connect();
    await client.query("SELECT pg_advisory_lock($1)", [LOCK_ID]);

    await ensureMigrationsTable(client);

    const files = listMigrationFiles();
    if (!files.length) {
      console.log("No migration files found.");
      return;
    }

    const applied = await getAppliedMigrations(client);

    for (const file of files) {
      const fullPath = path.join(MIGRATIONS_DIR, file);
      const sql = fs.readFileSync(fullPath, "utf8");
      const checksum = getChecksum(sql);

      if (applied.has(file)) {
        if (applied.get(file) !== checksum) {
          throw new Error(
            `Checksum mismatch for already applied migration: ${file}. Create a new migration instead of editing applied files.`
          );
        }
        console.log(`-> Skipping ${file} (already applied)`);
        continue;
      }

      await applyMigration(client, file);
    }

    console.log("Migration run completed.");
  } catch (error) {
    console.error("Migration failed:", error.message);
    process.exitCode = 1;
  } finally {
    try {
      await client.query("SELECT pg_advisory_unlock($1)", [LOCK_ID]);
    } catch (_e) {
      // Ignore unlock failures when connection is already closed.
    }
    await client.end();
  }
}

main();
