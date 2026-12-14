import fs from "fs";
import path from "path";
import { pool } from "../config/db";

async function runSeed(): Promise<void> {
  const seedFile = path.resolve(process.cwd(), "../database/seeds/001_seed_master_and_demo.sql");
  if (!fs.existsSync(seedFile)) {
    throw new Error(`Berkas seed tidak ditemukan: ${seedFile}`);
  }

  const client = await pool.connect();
  try {
    const existing = await client.query<{ total: string }>("SELECT COUNT(*) AS total FROM bandara");
    const count = Number(existing.rows[0]?.total ?? 0);
    if (count > 0) {
      console.log("Seed dilewati karena tabel bandara sudah berisi data.");
      return;
    }

    const sql = fs.readFileSync(seedFile, "utf8");
    console.log("Menjalankan seed data AeroTiket...");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("COMMIT");
      console.log("Seed data berhasil dijalankan.");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    }
  } finally {
    client.release();
    await pool.end();
  }
}

runSeed().catch((err) => {
  console.error("Seed gagal:", err instanceof Error ? err.message : err);
  process.exit(1);
});
