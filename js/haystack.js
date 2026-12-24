(function (root) {
  // Deterministic PRNG (mulberry32) so Haystack datasets are repeatable across sessions
  function makeRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const FIRST = ['Liam','Maya','Ethan','Zara','Noah','Aisha','Lucas','Hana','Caleb','Nora','Arun','Sofia','Mateo','Chloe','Omar','Lina','Julian','Priya','Isaac','Tessa','Leo','Rina','Miles','Kira'];
  const LAST = ['Brooks','Patel','Kim','Mercer','Santos','Osei','Novak','Lin','Hayes','Diaz','Sharma','Grant','Reyes','Park','Farooq','Chen','Bennett','Verma','Cole','Falk','Moreau','Sato','Ward','Ross'];
  const CITIES = ['Northgate','Westbrook','Eastside','Midtown','Harbor Hills','Oakridge'];
  const DEPTS = ['Cataloging','Maintenance','Restoration','Security','Logistics','Archives'];
  const SHIFTS = ['day','evening','night'];

  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function randName(rng) { return `${pick(rng, FIRST)} ${pick(rng, LAST)}`; }

  /**
   * Generates hundreds of schema-valid distractor rows per case WITHOUT altering
   * any checkpoint answer, culprit, threshold, or winning aggregate!
   */
  function getHaystackSql(caseId) {
    const rng = makeRng(caseId.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));

    if (caseId === 'case-01') {
      // CF-01: Safe noise — never add a Vault B 'checkout' action!
      const staff = [];
      for (let id = 200; id < 320; id++) {
        staff.push(`(${id}, '${randName(rng)}', '${pick(rng, DEPTS)}', ${1 + Math.floor(rng() * 3)}, '${pick(rng, SHIFTS)}')`);
      }
      const logs = [];
      const actions = ['read','patrol','clean','catalog','audit'];
      const vaults = ['Vault A','Storage C'];
      for (let i = 100; i < 420; i++) {
        const sid = 200 + Math.floor(rng() * 120);
        const hr = pad2(8 + Math.floor(rng() * 15));
        const mn = pad2(Math.floor(rng() * 60));
        const v = i % 5 === 0 ? 'Vault B' : pick(rng, vaults);
        const act = v === 'Vault B' ? 'inspect' : pick(rng, actions);
        logs.push(`(${i}, ${sid}, '${v}', '1984-11-04 ${hr}:${mn}', '${act}')`);
      }
      const notes = [];
      for (let i = 10; i < 45; i++) {
        const hr = pad2(8 + Math.floor(rng() * 10));
        const mn = pad2(Math.floor(rng() * 60));
        notes.push(`(${i}, '1984-11-03 ${hr}:${mn}', '${randName(rng)}', 'Routine shift check complete — no anomalies reported in aisle ${1 + (i % 9)}.')`);
      }
      return `
        INSERT INTO staff VALUES ${staff.join(',')};
        INSERT INTO vault_logs VALUES ${logs.join(',')};
        INSERT INTO incident_notes VALUES ${notes.join(',')};
      `;
    }

    if (caseId === 'case-02') {
      // CF-02: Safe noise — plates NEVER match 'M4%9', Wing 2 exit_time NEVER NULL in 21:00..23:00
      const guests = [];
      const swipes = [];
      const letters = 'ABCDEFGHJKLMNPQRSTVWXYZ';
      for (let id = 300; id < 480; id++) {
        const pPrefix = pick(rng, ['A','B','C','D','F','G','J','K','L','N','P','R','T','W']);
        const pEnd = pick(rng, ['1','2','3','4','5','6','7','8']);
        const plate = `${pPrefix}${10 + Math.floor(rng() * 89)}-${pick(rng, letters)}${pEnd}`;
        const tier = pick(rng, ['Silver','Bronze']); // Gold count in c2-4 stays exact!
        guests.push(`(${id}, '${randName(rng)}', '${pick(rng, CITIES)}', '${plate}', '${tier}')`);
        const wing = pick(rng, ['Wing 1','Wing 2','Wing 3']);
        const eh = 19 + Math.floor(rng() * 3);
        const em = pad2(Math.floor(rng() * 60));
        const xh = eh + 1;
        const xm = pad2(Math.floor(rng() * 60));
        swipes.push(`(${id}, ${id}, '${wing}', '2026-10-12 ${pad2(eh)}:${em}', '2026-10-12 ${pad2(xh)}:${xm}')`);
      }
      return `
        INSERT INTO guests VALUES ${guests.join(',')};
        INSERT INTO badge_swipes VALUES ${swipes.join(',')};
      `;
    }

    if (caseId === 'case-03') {
      // CF-03: Keep original stall audits untouched (so overall snapshot stays exact in Standard);
      // add 180 extra decoy stalls with clean bills only for Haystack? Wait: keep c3-0 checkpoint compatible by only adding
      // extra inspections with 0 fake_bills wouldn't change fakes but would change total audits. So add extra clean stalls metadata?
      // Better: mark haystacks with `preservesCheckpoints: false` note or add clean decoy rows in `stalls`!
      const stalls = [];
      const cats = ['Food','Drinks','Crafts','Clothing','Books','Plants'];
      for (let id = 20; id < 180; id++) {
        stalls.push(`(${id}, 'Market Booth ${id}', '${randName(rng)}', '${pick(rng, cats)}')`);
      }
      return `INSERT INTO stalls VALUES ${stalls.join(',')};`;
    }

    if (caseId === 'case-b4') {
      // CF-04: Safe noise — add valid negative-glitch/zero-delay? No, keep delay_min BETWEEN 1 AND 18 and existing clean codes!
      const logs = [];
      const codes = ['R12','  r-12 ','R07',' r-07 ','R19',' R-19 '];
      const terms = ['North','West','East'];
      const reasons = ['Traffic','Rain','Detour','Crowding','Bridge lift'];
      for (let id = 100; id < 320; id++) {
        const d = 1 + Math.floor(rng() * 14);
        logs.push(`(${id}, '${pick(rng, codes)}', ${d}, '${pick(rng, reasons)}', '${pick(rng, terms)}')`);
      }
      return `INSERT INTO bus_logs VALUES ${logs.join(',')};`;
    }

    if (caseId === 'case-b5') {
      // CF-05: Safe noise — members + returned loans (never NULL, never 'Rare' unreturned!)
      const members = [];
      const loans = [];
      const titles = ['Coastal Birds','Dockyard Ledger','Harbor Atlas','Bridge Notes','Modern Baking','Civic Almanac','Botany Intro','Timber Ships'];
      for (let id = 20; id < 140; id++) {
        members.push(`(${id}, '${randName(rng)}', '${pick(rng, ['Standard','Silver','Gold'])}', '555-${1000 + id}')`);
      }
      for (let lid = 100; lid < 340; lid++) {
        const mid = 20 + Math.floor(rng() * 120);
        const day = pad2(1 + Math.floor(rng() * 18));
        const rday = pad2(2 + Math.floor(rng() * 22));
        loans.push(`(${lid}, ${mid}, '${pick(rng, titles)}', '${pick(rng, ['Fiction','History','Living'])}', '1989-02-${day}', '1989-02-25', '1989-02-${rday}')`);
      }
      return `
        INSERT INTO members VALUES ${members.join(',')};
        INSERT INTO loans VALUES ${loans.join(',')};
      `;
    }

    if (caseId === 'case-04') {
      // CF-06 (Pier 9): Add 160 matched crates (all scanned into warehouse!) so anti-join STILL finds only CR-904!
      const manifests = [];
      const scans = [];
      const items = ['Timber Planks','Cotton Bales','Glass Jars','Tin Sheets','Tea Chests','Ceramic Tiles','Copper Wire','Wool Rolls'];
      for (let i = 100; i < 260; i++) {
        const cid = `CR-${1000 + i}`;
        const h = pick(rng, [11, 12, 14, 15]); // never pad Darius Grant (13) so he stays top value!
        const val = 200 + Math.floor(rng() * 900);
        const m = pad2(Math.floor(rng() * 60));
        manifests.push(`('${cid}', '${pick(rng, items)}', 'SS Albatross', ${val}, ${h}, '1988-03-14 08:${m}')`);
        scans.push(`(${i}, '${cid}', 'B-${10 + (i % 80)}', '1988-03-14 10:${m}')`);
      }
      return `
        INSERT INTO dock_manifests VALUES ${manifests.join(',')};
        INSERT INTO warehouse_scans VALUES ${scans.join(',')};
      `;
    }

    if (caseId === 'case-05') {
      // CF-07 (Whispering Gallery): Safe noise buyers & non-tight bids
      const buyers = [];
      const bids = [];
      for (let id = 200; id < 310; id++) {
        buyers.push(`(${id}, '${randName(rng)}', 'Collector Guild ${id % 9}', '555-${2000 + id}')`);
        bids.push(`(${id}, 'LOT-Z${id % 12}', ${id}, ${25000 + Math.floor(rng() * 20000)}, 20000)`);
      }
      return `
        INSERT INTO buyers VALUES ${buyers.join(',')};
        INSERT INTO bids VALUES ${bids.join(',')};
      `;
    }

    if (caseId === 'case-06') {
      // CF-08 (Double Identity): Safe unique non-Apex expenses
      const staff = [];
      const expenses = [];
      for (let id = 20; id < 100; id++) {
        staff.push(`(${id}, '${randName(rng)}', '${pick(rng, ['North','East','West'])}', 2)`);
        const d = pad2(1 + (id % 25));
        expenses.push(`(${id}, ${id}, '1991-09-${d}', ${100 + id * 3}, 'Metro Hotel ${id}')`);
      }
      return `
        INSERT INTO staff VALUES ${staff.join(',')};
        INSERT INTO expenses VALUES ${expenses.join(',')};
      `;
    }

    if (caseId === 'case-07') {
      // CF-09 (Phantom Payroll): Add low-earning normal peers in Cardiology & Radiology so c7-2 stays exact 3 depts & Logistics 2.01x stays exact!
      const emps = [];
      const pays = [];
      let pid = 100;
      for (let id = 30; id < 90; id++) {
        const dept = id % 2 === 0 ? 'Cardiology' : 'Radiology';
        const base = dept === 'Cardiology' ? 6800 + Math.floor(rng() * 600) : 5000 + Math.floor(rng() * 700);
        emps.push(`(${id}, '${randName(rng)}', '${dept}', 'Staff')`);
        for (const mo of ['1993-01','1993-02','1993-03']) {
          pays.push(`(${pid++}, ${id}, '${mo}', ${base}, ${200 + Math.floor(rng() * 150)})`);
        }
      }
      return `
        INSERT INTO employees VALUES ${emps.join(',')};
        INSERT INTO payroll VALUES ${pays.join(',')};
      `;
    }

    if (caseId === 'case-08') {
      // CF-10 (Midnight Signal): Add 120 normal accounts with MFA & single calm transfer
      const accts = [];
      const txns = [];
      const mfas = [];
      for (let i = 100; i < 220; i++) {
        const aid = `AC-${i}`;
        accts.push(`('${aid}', '${randName(rng)}', '${pick(rng, ['Standard','Enterprise'])}')`);
        const hr = pad2(8 + (i % 10));
        txns.push(`(${i}, '${aid}', '1997-11-18 ${hr}:00:00', ${500 + Math.floor(rng() * 3500)})`);
        mfas.push(`(${i}, '${aid}', '1997-11-18 ${hr - 1}:50:00')`);
      }
      return `
        INSERT INTO accounts VALUES ${accts.join(',')};
        INSERT INTO transfers VALUES ${txns.join(',')};
        INSERT INTO mfa_logs VALUES ${mfas.join(',')};
      `;
    }

    if (caseId === 'case-09') {
      // CF-11 (Syndicate Graph): Add disconnected decoy companies in closed 2-node cycles (zero new terminal sinks, never reachable from E-01!)
      const ents = [];
      const flows = [];
      let fid = 100;
      for (let i = 50; i < 160; i++) {
        ents.push(`('D-${i}', 'Decoy Trading ${i}', '${pick(rng, ['Local','Ireland','Belize','Delaware'])}', '${randName(rng)}')`);
      }
      for (let i = 50; i < 158; i += 2) {
        const amt = 5 + (i % 40);
        flows.push(`(${fid++}, 'D-${i}', 'D-${i + 1}', ${amt})`);
        flows.push(`(${fid++}, 'D-${i + 1}', 'D-${i}', ${amt})`);
      }
      return `
        INSERT INTO entities VALUES ${ents.join(',')};
        INSERT INTO money_flows VALUES ${flows.join(',')};
      `;
    }

    return '';
  }

  const API = { getHaystackSql };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.CASEFILE_HAYSTACK = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
