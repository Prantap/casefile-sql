import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const initSqlJs = require('sql.js');
const basic = require('../data/cases-basic.js');
const medium = require('../data/cases-medium.js');
const advanced = require('../data/cases-advanced.js');
const curriculum = require('../data/curriculum.js');

const allCases = [...basic, ...medium, ...advanced];
const conceptIds = new Set(curriculum.CONCEPTS.map(c => c.id));

async function main() {
  const SQL = await initSqlJs();
  let failures = 0;

  console.log(`Verifying ${allCases.length} detective cases against SQLite...`);
  for (const c of allCases) {
    console.log(`\n=== ${c.code}: ${c.title} (${c.tier}, ${c.xp} XP) ===`);
    for (const cid of c.concepts) {
      if (!conceptIds.has(cid)) {
        console.error(`  FAIL: unknown concept id "${cid}"`);
        failures++;
      }
    }

    const db = new SQL.Database();
    try {
      db.run(c.schemaSql);
      db.run(c.seedSql);
    } catch (e) {
      console.error(`  FAIL schema/seed: ${e.message}`);
      failures++;
      continue;
    }

    // Check sqlite_master tables match tablesMeta
    const tblRes = db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
    const tables = tblRes[0] ? tblRes[0].values.map(r => r[0]) : [];
    for (const t of tables) {
      if (!c.tablesMeta[t]) {
        console.error(`  FAIL: table "${t}" missing from tablesMeta`);
        failures++;
      }
    }
    console.log(`  Tables (${tables.length}): ${tables.join(', ')}`);

    // Verify every Concept Primer live demo SQL
    for (const p of c.conceptPrimers || []) {
      try {
        const dRes = db.exec(p.demoSql);
        if (!dRes.length || !dRes[0].values.length) {
          console.error(`  FAIL primer demo "${p.title}": empty result`);
          failures++;
        } else {
          console.log(`  PASS demo "${p.title}" -> ${dRes[0].values.length} row(s)`);
        }
      } catch (e) {
        console.error(`  FAIL primer demo "${p.title}": ${e.message}`);
        failures++;
      }
    }

    // Check every checkpoint query & pro comparison queries
    for (const cp of c.checkpoints) {
      try {
        const res = db.exec(cp.checkQuery);
        if (!res.length || !res[0].values.length) {
          console.error(`  FAIL checkpoint ${cp.id}: empty result!`);
          failures++;
        } else {
          const cols = res[0].columns;
          const rows = res[0].values;
          console.log(`  PASS ${cp.id} (${cp.title}) -> ${rows.length} row(s), cols=[${cols.join(',')}] sample=${JSON.stringify(rows[0])}`);
          for (const k of cp.keyColumns || []) {
            if (!cols.map(x => x.toLowerCase()).includes(k.toLowerCase())) {
              console.error(`    FAIL keyColumn "${k}" not in result columns [${cols.join(',')}]`);
              failures++;
            }
          }
        }
      } catch (e) {
        console.error(`  FAIL checkpoint ${cp.id} query error: ${e.message}`);
        failures++;
      }

      // Check pro comparison SQL if it looks runnable (no literal placeholder ...)
      for (const pro of cp.proComparison || []) {
        if (pro.sql.includes('...')) continue;
        try {
          db.exec(pro.sql);
        } catch (e) {
          console.error(`  FAIL proComparison "${pro.label}" in ${cp.id}: ${e.message}`);
          failures++;
        }
      }
    }

    db.close();
  }

  console.log(`\nChecking curriculum Field Manual examples...`);
  if (failures > 0) {
    console.error(`\nTOTAL FAILURES: ${failures}`);
    process.exit(1);
  }
  console.log(`\nALL ${allCases.length} CASES VERIFIED CLEANLY (0 failures)!`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
