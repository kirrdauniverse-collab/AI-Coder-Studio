/**
 * ensure-db.ts — a platform (Preview boot + Deploy build) `bun run db:push`
 * hívásához készült helyettesítő lépés.
 *
 * A Kódstúdió 0.3.0-tól NEM használ Prisma/adatbázist (minden adat a
 * böngésző localStorage-ában él), ezért az eredeti `prisma db push` nem
 * szükséges. A platform boot- és deploy-szkriptjei viszont elvárnak egy
 * sikeres `db:push` lépést és egy létező db fájlt, ezért itt csak
 * meggyőződünk róla, hogy egy (üres) SQLite fájl létezik-e a megadott útvonalon.
 *
 * Viselkedés:
 *  - DATABASE_URL környezeti változó `file:<út>` formában, ha nincs, akkor
 *    alapértelmezetten `db/custom.db` (a platform deploy-folyamatának alapbeállítása).
 *  - Ha a fájl nem létezik, létrehoz egy üres SQLite adatbázist.
 *  - Mindig 0-val tér vissza (sikeres), mert nincs szükség sémára.
 *
 * Futtatás: bun scripts/ensure-db.ts   (a package.json `db:push` scriptje hívja)
 */
import { Database } from "bun:sqlite";
import { mkdirSync, existsSync } from "node:fs";
import { dirname } from "node:path";

function targetPath(): string {
  const url = process.env.DATABASE_URL ?? "file:db/custom.db";
  return url.startsWith("file:") ? url.slice("file:".length) : url;
}

const path = targetPath();

try {
  if (!existsSync(path)) {
    mkdirSync(dirname(path), { recursive: true });
    const db = new Database(path);
    // Érvényes SQLite fejléc kiírása (különben a fájl 0 bájtos maradna),
    // majd azonnali lezárás — a tartalom irreleváns, az app nem használja.
    db.exec("CREATE TABLE IF NOT EXISTS _init (x INTEGER); DROP TABLE IF EXISTS _init;");
    db.close();
    console.log(`[db:push] Üres adatbázis létrehozva: ${path}`);
  } else {
    console.log(`[db:push] Adatbázis már létezik: ${path}`);
  }
  console.log(
    "[db:push] Az alkalmazás adatai a böngésző localStorage-ában tárolódnak — séma-szinkronizálás nem szükséges (0.3.0-tól Prisma nélkül).",
  );
  process.exit(0);
} catch (error) {
  console.error(`[db:push] Hiba az adatbázis előkészítésekor: ${path}`, error);
  process.exit(1);
}
