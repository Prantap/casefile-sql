(function (root) {
  const JOURNAL_SCHEMA_SQL = `
    CREATE TABLE departments (
      dept_id INTEGER PRIMARY KEY,
      dept_name TEXT NOT NULL,
      floor INTEGER NOT NULL
    );
    CREATE TABLE detectives (
      det_id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      dept_id INTEGER,
      rank TEXT NOT NULL,
      salary INTEGER NOT NULL,
      bonus INTEGER,
      manager_id INTEGER
    );
    CREATE TABLE cases_log (
      case_id INTEGER PRIMARY KEY,
      det_id INTEGER,
      district TEXT NOT NULL,
      status TEXT NOT NULL,
      opened_on TEXT NOT NULL,
      loss_amount INTEGER
    );
    CREATE TABLE banned_ids (
      bad_id INTEGER
    );
  `;

  const JOURNAL_SEED_SQL = `
    INSERT INTO departments VALUES
      (1, 'Homicide', 4),
      (2, 'Fraud', 3),
      (3, 'Cyber', 5),
      (4, 'Cold Cases', 1);

    INSERT INTO detectives VALUES
      (10, 'Clara Voss', 1, 'Captain', 98000, 8000, NULL),
      (11, 'Martin Hale', 1, 'Detective', 72000, NULL, 10),
      (12, 'Priya Nair', 2, 'Lead', 86000, 5000, 10),
      (13, 'Devon Brooks', 2, 'Analyst', 64000, 2500, 12),
      (14, 'Kenji Sato', 3, 'Detective', 79000, NULL, 10),
      (15, 'Nora Lind', 3, 'Analyst', 64000, 3000, 14),
      (16, 'Victor Reed', NULL, 'Contractor', 55000, NULL, NULL);

    INSERT INTO cases_log VALUES
      (1, 11, 'Harbor', 'closed', '2026-01-10', 12000),
      (2, 11, 'Harbor', 'open', '2026-02-14', 45000),
      (3, 12, 'Midtown', 'closed', '2026-01-22', 88000),
      (4, 13, 'Midtown', 'open', '2026-03-01', 15000),
      (5, 14, 'Docklands', 'closed', '2026-02-05', NULL),
      (6, 15, 'Docklands', 'closed', '2026-03-19', 32000),
      (7, 12, 'Harbor', 'closed', '2026-04-02', 64000),
      (8, NULL, 'Westside', 'open', '2026-04-10', 9500);

    INSERT INTO banned_ids VALUES (11), (13), (NULL);
  `;

  const ARTICLES = [
    {
      id: 'execution-order',
      tag: 'Foundations',
      readTime: '5 min read',
      title: 'SQL Logical Execution Order & Query Anatomy',
      summary: 'Why writing SELECT first tricks almost every beginner—and the 7-step mental pipeline that explains aliases, WHERE vs HAVING, and sorting instantly.',
      diagram: `
        <svg viewBox="0 0 680 96" class="journal-svg" aria-label="SQL Logical Execution Pipeline">
          <g font-family="ui-monospace,Menlo,monospace" font-size="11" font-weight="700" text-anchor="middle">
            <rect x="4" y="20" width="76" height="44" rx="6" class="jsvg-box-accent"/><text x="42" y="40" class="jsvg-text-hi">1. FROM</text><text x="42" y="54" class="jsvg-sub">JOIN</text>
            <text x="90" y="46" class="jsvg-arrow">→</text>
            <rect x="100" y="20" width="76" height="44" rx="6" class="jsvg-box"/><text x="138" y="40" class="jsvg-text">2. WHERE</text><text x="138" y="54" class="jsvg-sub">filter rows</text>
            <text x="186" y="46" class="jsvg-arrow">→</text>
            <rect x="196" y="20" width="84" height="44" rx="6" class="jsvg-box"/><text x="238" y="40" class="jsvg-text">3. GROUP BY</text><text x="238" y="54" class="jsvg-sub">bucket rows</text>
            <text x="290" y="46" class="jsvg-arrow">→</text>
            <rect x="300" y="20" width="78" height="44" rx="6" class="jsvg-box"/><text x="339" y="40" class="jsvg-text">4. HAVING</text><text x="339" y="54" class="jsvg-sub">filter groups</text>
            <text x="388" y="46" class="jsvg-arrow">→</text>
            <rect x="398" y="20" width="78" height="44" rx="6" class="jsvg-box-accent"/><text x="437" y="40" class="jsvg-text-hi">5. SELECT</text><text x="437" y="54" class="jsvg-sub">aliases/calc</text>
            <text x="486" y="46" class="jsvg-arrow">→</text>
            <rect x="496" y="20" width="82" height="44" rx="6" class="jsvg-box"/><text x="537" y="40" class="jsvg-text">6. ORDER BY</text><text x="537" y="54" class="jsvg-sub">sort output</text>
            <text x="588" y="46" class="jsvg-arrow">→</text>
            <rect x="598" y="20" width="76" height="44" rx="6" class="jsvg-box"/><text x="636" y="40" class="jsvg-text">7. LIMIT</text><text x="636" y="54" class="jsvg-sub">cap/offset</text>
          </g>
        </svg>`,
      sections: [
        {
          heading: 'Why aliases work in ORDER BY—not in WHERE',
          body: 'Because step 5 (`SELECT`) creates column aliases *after* step 2 (`WHERE`), referencing a new alias like `total_comp` inside `WHERE` fails in standard SQL. Yet step 6 (`ORDER BY`) runs *after* `SELECT`, so sorting by `total_comp DESC` works effortlessly.',
          labTitle: 'Try it inline: Alias works in ORDER BY!',
          labSql: 'SELECT name, salary + COALESCE(bonus, 0) AS total_comp\nFROM detectives\nWHERE salary >= 64000\nORDER BY total_comp DESC\nLIMIT 5;',
        },
        {
          heading: 'Filter rows before grouping, filter groups after',
          body: 'Run the query below to watch `WHERE` keep only `closed` cases *before* grouping by `district`, and `HAVING` keep only districts with at least 2 closed cases.',
          labTitle: 'Try it inline: Full 7-step query',
          labSql: "SELECT district, COUNT(*) AS closed_cases, SUM(loss_amount) AS total_loss\nFROM cases_log\nWHERE status = 'closed'\nGROUP BY district\nHAVING COUNT(*) >= 2\nORDER BY total_loss DESC;",
        },
      ],
    },
    {
      id: 'joins-visual',
      tag: 'Joins',
      readTime: '6 min read',
      title: 'All SQL Joins Explained Visually',
      summary: 'Stop guessing between INNER, LEFT, CROSS, SELF, and Anti-Joins. See exact Venn diagrams and run each join live against the same detective roster.',
      diagram: `
        <svg viewBox="0 0 640 128" class="journal-svg" aria-label="SQL Join Types Venn Diagrams">
          <g font-family="ui-monospace,Menlo,monospace" font-size="11" text-anchor="middle">
            <!-- INNER -->
            <g transform="translate(80,54)">
              <circle cx="-18" cy="0" r="30" class="jsvg-venn-empty"/>
              <circle cx="18" cy="0" r="30" class="jsvg-venn-empty"/>
              <path d="M0,-24 A30,30 0 0,1 0,24 A30,30 0 0,1 0,-24 Z" class="jsvg-venn-fill"/>
              <text y="52" class="jsvg-text" font-weight="700">INNER JOIN</text>
              <text y="66" class="jsvg-sub">matching only</text>
            </g>
            <!-- LEFT -->
            <g transform="translate(240,54)">
              <circle cx="-18" cy="0" r="30" class="jsvg-venn-fill"/>
              <circle cx="18" cy="0" r="30" class="jsvg-venn-empty"/>
              <text y="52" class="jsvg-text" font-weight="700">LEFT JOIN</text>
              <text y="66" class="jsvg-sub">all left + match</text>
            </g>
            <!-- ANTI -->
            <g transform="translate(400,54)">
              <circle cx="-18" cy="0" r="30" class="jsvg-venn-fill"/>
              <circle cx="18" cy="0" r="30" class="jsvg-venn-cut"/>
              <text y="52" class="jsvg-text" font-weight="700">ANTI-JOIN</text>
              <text y="66" class="jsvg-sub">WHERE right IS NULL</text>
            </g>
            <!-- SELF -->
            <g transform="translate(560,54)">
              <circle cx="0" cy="-6" r="24" class="jsvg-venn-empty"/>
              <path d="M22,-16 C48,-36 48,22 20,6" fill="none" stroke="currentColor" stroke-width="2" class="jsvg-edge"/>
              <text y="52" class="jsvg-text" font-weight="700">SELF-JOIN</text>
              <text y="66" class="jsvg-sub">staff → manager</text>
            </g>
          </g>
        </svg>`,
      sections: [
        {
          heading: 'LEFT JOIN vs INNER JOIN (Spot Victor Reed!)',
          body: 'Notice `Victor Reed` has `dept_id = NULL`. An `INNER JOIN` drops him silently, while a `LEFT JOIN` keeps him and puts `NULL` for `dept_name`. Swap `LEFT JOIN` to `INNER JOIN` below and watch him disappear!',
          labTitle: 'Try it inline: LEFT JOIN preserves unmatched rows',
          labSql: 'SELECT d.name, d.rank, dep.dept_name\nFROM detectives d\nLEFT JOIN departments dep ON dep.dept_id = d.dept_id\nORDER BY d.det_id;',
        },
        {
          heading: 'Anti-Join: Find Departments with Zero Detectives',
          body: 'Pairing `LEFT JOIN` with `WHERE right_key IS NULL` is one of the highest-value SQL patterns in analytics and detective work.',
          labTitle: 'Try it inline: Cold Cases has no assigned staff',
          labSql: 'SELECT dep.dept_name, dep.floor\nFROM departments dep\nLEFT JOIN detectives d ON d.dept_id = dep.dept_id\nWHERE d.det_id IS NULL;',
        },
        {
          heading: 'Self-Join: Employee → Manager in One Table',
          body: 'Give the same table two different aliases (`e` and `m`) to walk reporting chains inside a single table.',
          labTitle: 'Try it inline: Detectives and their managers',
          labSql: "SELECT e.name AS detective, COALESCE(m.name, 'Top Command') AS manager\nFROM detectives e\nLEFT JOIN detectives m ON e.manager_id = m.det_id;",
        },
      ],
    },
    {
      id: 'null-logic',
      tag: 'NULL & Logic',
      readTime: '5 min read',
      title: 'NULL, Three-Valued Logic & the Infamous NOT IN Trap',
      summary: 'Why NULL breaks `=`, `!=`, `AVG`, and `NOT IN`—and the exact rules that keep every interview question crystal clear.',
      diagram: `
        <table class="journal-table">
          <thead><tr><th>Expression</th><th>Evaluates To</th><th>Kept by WHERE?</th></tr></thead>
          <tbody>
            <tr><td><code>NULL = NULL</code></td><td><code>UNKNOWN</code></td><td>No</td></tr>
            <tr><td><code>NULL IS NULL</code></td><td><code>TRUE</code></td><td>Yes</td></tr>
            <tr><td><code>NOT (UNKNOWN)</code></td><td><code>UNKNOWN</code></td><td>No</td></tr>
            <tr><td><code>TRUE OR UNKNOWN</code></td><td><code>TRUE</code></td><td>Yes</td></tr>
            <tr><td><code>FALSE AND UNKNOWN</code></td><td><code>FALSE</code></td><td>No</td></tr>
            <tr><td><code>x NOT IN (11, 13, NULL)</code></td><td><code>UNKNOWN / FALSE</code></td><td><strong>0 rows!</strong></td></tr>
          </tbody>
        </table>`,
      sections: [
        {
          heading: 'Watch NOT IN Fail Live!',
          body: 'The table `banned_ids` holds `(11, 13, NULL)`. Because of that single `NULL`, `det_id NOT IN (SELECT bad_id FROM banned_ids)` returns **0 rows**! Run it, then test the safe `NOT EXISTS` rewrite below.',
          labTitle: 'Try it inline: The broken NOT IN query (0 rows!)',
          labSql: 'SELECT det_id, name\nFROM detectives\nWHERE det_id NOT IN (SELECT bad_id FROM banned_ids);',
        },
        {
          heading: 'The Bulletproof Fix: NOT EXISTS',
          body: '`NOT EXISTS` tests whether a matching row exists—never comparing values with `NULL`. It returns all 5 non-banned detectives cleanly.',
          labTitle: 'Try it inline: Safe NOT EXISTS anti-join',
          labSql: 'SELECT d.det_id, d.name\nFROM detectives d\nWHERE NOT EXISTS (\n  SELECT 1 FROM banned_ids b WHERE b.bad_id = d.det_id\n);',
        },
      ],
    },
    {
      id: 'aggregates-grouping',
      tag: 'Aggregates',
      readTime: '5 min read',
      title: 'Aggregates, GROUP BY, HAVING & Conditional Sums',
      summary: 'See live proof of COUNT(*) vs COUNT(col), AVG skipping NULLs, integer division truncation, and pivoting counts with CASE WHEN.',
      diagram: `
        <table class="journal-table">
          <thead><tr><th>Function</th><th>Skips NULLs?</th><th>Result on Empty Set (0 rows)</th></tr></thead>
          <tbody>
            <tr><td><code>COUNT(*)</code> / <code>COUNT(1)</code></td><td>No (counts all rows)</td><td><code>0</code></td></tr>
            <tr><td><code>COUNT(col)</code></td><td>Yes</td><td><code>0</code></td></tr>
            <tr><td><code>SUM(col)</code></td><td>Yes</td><td><code>NULL</code></td></tr>
            <tr><td><code>AVG(col)</code></td><td>Yes (numerator &amp; denominator!)</td><td><code>NULL</code></td></tr>
            <tr><td><code>MIN(col)</code> / <code>MAX(col)</code></td><td>Yes</td><td><code>NULL</code></td></tr>
          </tbody>
        </table>`,
      sections: [
        {
          heading: 'See COUNT(*) vs COUNT(bonus) and AVG(bonus) Live',
          body: 'Three detectives have `bonus = NULL`. Watch how `AVG(bonus)` ignores them completely while `AVG(COALESCE(bonus, 0))` drags the average way down!',
          labTitle: 'Try it inline: NULLs inside aggregates',
          labSql: 'SELECT\n  COUNT(*) AS total_rows,\n  COUNT(bonus) AS with_bonus,\n  ROUND(AVG(bonus), 2) AS avg_ignoring_null,\n  ROUND(AVG(COALESCE(bonus, 0)), 2) AS avg_treating_null_zero\nFROM detectives;',
        },
        {
          heading: 'Conditional Aggregation (Mini-Pivot Pattern)',
          body: 'Count open vs closed cases per district in a single table scan using `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.',
          labTitle: 'Try it inline: Pivot open & closed counts',
          labSql: "SELECT district,\n  SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_cnt,\n  SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END) AS open_cnt\nFROM cases_log\nGROUP BY district;",
        },
      ],
    },
    {
      id: 'windows-ctes',
      tag: 'Advanced',
      readTime: '6 min read',
      title: 'CTEs vs Window Functions (ROW_NUMBER, RANK, DENSE_RANK)',
      summary: 'Stop confusing GROUP BY (collapses rows) with Window Functions (keeps every row while computing group rankings, running totals, and LAG/LEAD).',
      diagram: `
        <table class="journal-table">
          <thead><tr><th>Salaries: 86k, 79k, 64k, 64k</th><th>ROW_NUMBER()</th><th>RANK()</th><th>DENSE_RANK()</th></tr></thead>
          <tbody>
            <tr><td>86k</td><td>1</td><td>1</td><td>1</td></tr>
            <tr><td>79k</td><td>2</td><td>2</td><td>2</td></tr>
            <tr><td>64k (A)</td><td>3</td><td>3</td><td>3</td></tr>
            <tr><td>64k (B)</td><td>4</td><td>3</td><td>3</td></tr>
            <tr><td><em>Next lower (55k)</em></td><td>5</td><td><strong>5 (gap!)</strong></td><td><strong>4 (no gap!)</strong></td></tr>
          </tbody>
        </table>`,
      sections: [
        {
          heading: 'Compare All Three Ranking Functions Side-by-Side',
          body: 'Notice `Devon Brooks` and `Nora Lind` tie at `$64,000`. Watch how `Victor Reed ($55,000)` gets rank `7`, `6`, or `5` depending on the function!',
          labTitle: 'Try it inline: ROW_NUMBER vs RANK vs DENSE_RANK',
          labSql: 'SELECT name, salary,\n  ROW_NUMBER() OVER (ORDER BY salary DESC) AS row_num,\n  RANK() OVER (ORDER BY salary DESC) AS rnk,\n  DENSE_RANK() OVER (ORDER BY salary DESC) AS dense_rnk\nFROM detectives;',
        },
        {
          heading: 'Running Total & LAG() Across Case Dates',
          body: 'Track cumulative losses chronologically and compare each case to the previous case using `LAG()`.',
          labTitle: 'Try it inline: Running total + previous loss',
          labSql: 'SELECT opened_on, district, COALESCE(loss_amount, 0) AS loss,\n  LAG(COALESCE(loss_amount, 0)) OVER (ORDER BY opened_on) AS prev_loss,\n  SUM(COALESCE(loss_amount, 0)) OVER (ORDER BY opened_on ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_loss\nFROM cases_log;',
        },
      ],
    },
    {
      id: 'ddl-dml-keys',
      tag: 'Core Theory',
      readTime: '4 min read',
      title: 'DDL vs DML, DELETE vs TRUNCATE vs DROP & Keys',
      summary: 'The guaranteed exam-question cheat sheet separating SQL command families and primary, unique, candidate, and foreign keys.',
      diagram: `
        <table class="journal-table">
          <thead><tr><th>Family</th><th>Stands For</th><th>Core Commands</th></tr></thead>
          <tbody>
            <tr><td><strong>DDL</strong></td><td>Data Definition Language</td><td><code>CREATE</code>, <code>ALTER</code>, <code>DROP</code>, <code>TRUNCATE</code></td></tr>
            <tr><td><strong>DML</strong></td><td>Data Manipulation Language</td><td><code>SELECT*</code>, <code>INSERT</code>, <code>UPDATE</code>, <code>DELETE</code></td></tr>
            <tr><td><strong>DCL</strong></td><td>Data Control Language</td><td><code>GRANT</code>, <code>REVOKE</code></td></tr>
            <tr><td><strong>TCL</strong></td><td>Transaction Control</td><td><code>COMMIT</code>, <code>ROLLBACK</code>, <code>SAVEPOINT</code></td></tr>
          </tbody>
        </table>`,
      sections: [
        {
          heading: 'DELETE vs TRUNCATE vs DROP',
          body: '`DELETE` removes rows (supports `WHERE`, slower, roll-backable DML). `TRUNCATE` wipes all rows fast while keeping the table schema (DDL—not in SQLite). `DROP` permanently destroys both rows and schema.',
          labTitle: 'Try it inline: Inspect live table DDL via sqlite_master',
          labSql: "SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';",
        },
        {
          heading: 'Primary Key vs Unique Key vs Foreign Key',
          body: 'One `PRIMARY KEY` per table (unique + `NOT NULL`). Multiple `UNIQUE` constraints allowed (usually permit `NULL`). A `FOREIGN KEY` links a child column (many duplicates allowed) to a parent’s unique key.',
          labTitle: 'Try it inline: Check PRAGMA foreign key metadata',
          labSql: "PRAGMA table_info('detectives');",
        },
      ],
    },
  ];

  const API = { JOURNAL_SCHEMA_SQL, JOURNAL_SEED_SQL, ARTICLES };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.CASEFILE_JOURNAL = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
