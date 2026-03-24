// backend/db/seed.js — Initialise les coiffeurs avec PIN hashé bcrypt
// Usage: node seed.js

require("dotenv").config({ path: "../.env" });
const { Pool } = require("pg");
const bcrypt = require("bcrypt");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const HAIRDRESSERS = [
  { id: "y", name: "Y", pin: process.env.PIN_Y || "1111" },
  { id: "z", name: "Z", pin: process.env.PIN_Z || "2222" },
];

async function seed() {
  const client = await pool.connect();
  try {
    console.log("🌱 Seeding hairdressers...");
    for (const h of HAIRDRESSERS) {
      const hash = await bcrypt.hash(h.pin, 12);
      await client.query(
        `INSERT INTO hairdressers (id, name, pin_hash)
         VALUES ($1, $2, $3)
         ON CONFLICT (id) DO UPDATE SET name=$2, pin_hash=$3`,
        [h.id, h.name, hash]
      );
      console.log(`  ✓ ${h.name} (PIN hashé avec bcrypt rounds=12)`);
    }
    console.log("✅ Seed terminé.");
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch(e => { console.error(e); process.exit(1); });
