(function (root) {
  const ADVANCED_CASES = [
    {
      id: 'case-07',
      code: 'CF-09',
      title: 'The Phantom Payroll',
      tier: 'advanced',
      difficulty: 4,
      xp: 450,
      estMinutes: 22,
      location: 'St. Jude Medical Center',
      year: '1993',
      tagline: 'Hospital overtime spiked 40% overnight. Use CTEs and window functions to spot the impossible outlier in each department.',
      briefing:
        'A whistleblower claims someone slipped inflated payouts into a single department—hidden just below the hospital-wide cap. Build a CTE summarizing total pay per employee, rank everyone **inside their department** with `RANK()`/`DENSE_RANK()`, and flag the employee earning more than **2x their department average**.',
      concepts: ['cte', 'window_rank', 'aggregates', 'group_having'],
      starterQuery: '-- Start by checking pay totals per department:\nSELECT * FROM payroll LIMIT 10;',
      tablesMeta: {
        employees: { x: 40, y: 40, desc: 'Hospital staff roster and departments' },
        payroll: { x: 340, y: 40, desc: 'Monthly base pay and overtime payouts' },
      },
      relations: [
        { from: 'payroll.emp_id', to: 'employees.emp_id' },
      ],
      schemaSql: `
        CREATE TABLE employees (
          emp_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          department TEXT NOT NULL,
          role TEXT NOT NULL
        );
        CREATE TABLE payroll (
          pay_id INTEGER PRIMARY KEY,
          emp_id INTEGER NOT NULL,
          pay_month TEXT NOT NULL,
          base_pay INTEGER NOT NULL,
          overtime_pay INTEGER NOT NULL,
          FOREIGN KEY (emp_id) REFERENCES employees(emp_id)
        );
      `,
      seedSql: `
        INSERT INTO employees VALUES
          (1, 'Dr. Sarah Lin', 'Cardiology', 'Attending'),
          (2, 'Dr. Kevin Patel', 'Cardiology', 'Resident'),
          (3, 'Maya Brooks', 'Cardiology', 'Nurse'),
          (4, 'Owen Carter', 'Logistics', 'Coordinator'),
          (5, 'Tomas Novak', 'Logistics', 'Driver'),
          (6, 'Hector Diaz', 'Logistics', 'Clerk'),
          (7, 'Eva Lindholm', 'Radiology', 'Tech'),
          (8, 'Noah Bennett', 'Radiology', 'Tech'),
          (9, 'Iris Chen', 'Radiology', 'Supervisor'),
          (10, 'Simeon Ward', 'Logistics', 'Temp Analyst');

        INSERT INTO payroll VALUES
          (1, 1, '1993-01', 12000, 800), (2, 1, '1993-02', 12000, 900), (3, 1, '1993-03', 12000, 700),
          (4, 2, '1993-01', 7000, 1100), (5, 2, '1993-02', 7000, 1000), (6, 2, '1993-03', 7000, 1200),
          (7, 3, '1993-01', 6200, 600), (8, 3, '1993-02', 6200, 500), (9, 3, '1993-03', 6200, 700),
          (10, 4, '1993-01', 4100, 200), (11, 4, '1993-02', 4100, 250), (12, 4, '1993-03', 4100, 300),
          (13, 5, '1993-01', 3800, 400), (14, 5, '1993-02', 3800, 350), (15, 5, '1993-03', 3800, 300),
          (16, 6, '1993-01', 3600, 150), (17, 6, '1993-02', 3600, 200), (18, 6, '1993-03', 3600, 180),
          (19, 7, '1993-01', 5400, 400), (20, 7, '1993-02', 5400, 350), (21, 7, '1993-03', 5400, 450),
          (22, 8, '1993-01', 5200, 300), (23, 8, '1993-02', 5200, 400), (24, 8, '1993-03', 5200, 350),
          (25, 9, '1993-01', 6800, 500), (26, 9, '1993-02', 6800, 450), (27, 9, '1993-03', 6800, 550),
          (28, 10, '1993-01', 4000, 8200), (29, 10, '1993-02', 4000, 8600), (30, 10, '1993-03', 4000, 8400);
      `,
      checkpoints: [
        {
          id: 'c7-1',
          title: 'Build Employee Totals CTE',
          prompt: 'Write a CTE (`WITH emp_totals AS (...)`) calculating each employee\'s 3-month `total_pay` (`SUM(base_pay + overtime_pay)`) joined to `employees`. Return the top 3 earners (`full_name`, `department`, `total_pay`).',
          targetConcepts: ['cte', 'inner_join', 'aggregates'],
          checkQuery: 'WITH emp_totals AS (SELECT e.emp_id, e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay FROM employees e JOIN payroll p ON p.emp_id = e.emp_id GROUP BY e.emp_id, e.full_name, e.department) SELECT full_name, department, total_pay FROM emp_totals ORDER BY total_pay DESC LIMIT 3;',
          keyColumns: ['full_name', 'department', 'total_pay'],
          hints: [
            'Define `emp_totals` inside `WITH emp_totals AS (...)` first, then select and sort from it.',
            'WITH emp_totals AS (\n  SELECT e.emp_id, e.full_name, e.department,\n    SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e\n  JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n)\nSELECT full_name, department, total_pay\nFROM emp_totals\nORDER BY total_pay DESC\nLIMIT 3;',
            'WITH emp_totals AS (\n  SELECT e.emp_id, e.full_name, e.department,\n    SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e\n  JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n)\nSELECT full_name, department, total_pay\nFROM emp_totals\nORDER BY total_pay DESC\nLIMIT 3;',
          ],
          proComparison: [
            {
              label: 'Readable CTE Pipeline',
              note: 'Notice Simeon Ward (Logistics Temp!) beat Dr. Sarah Lin (Cardiology Attending) in raw pay!',
              sql: 'WITH emp_totals AS (\n  SELECT e.emp_id, e.full_name, e.department,\n    SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e\n  JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n)\nSELECT full_name, department, total_pay\nFROM emp_totals\nORDER BY total_pay DESC\nLIMIT 3;',
            },
          ],
        },
        {
          id: 'c7-2',
          title: 'Rank Top Earner Inside Each Department',
          prompt: 'Use `DENSE_RANK() OVER (PARTITION BY department ORDER BY total_pay DESC)` inside a second CTE, and return only rank `1` from each department (`department`, `full_name`, `total_pay`).',
          targetConcepts: ['cte', 'window_rank'],
          checkQuery: 'WITH emp_totals AS (SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay FROM employees e JOIN payroll p ON p.emp_id = e.emp_id GROUP BY e.emp_id, e.full_name, e.department), ranked AS (SELECT *, DENSE_RANK() OVER (PARTITION BY department ORDER BY total_pay DESC) AS rnk FROM emp_totals) SELECT department, full_name, total_pay FROM ranked WHERE rnk = 1 ORDER BY department;',
          keyColumns: ['department', 'full_name', 'total_pay'],
          hints: [
            'Window functions cannot be placed directly in `WHERE`. Wrap them inside a CTE (`ranked AS (...)`), then filter `WHERE rnk = 1`.',
            'WITH emp_totals AS (...),\nranked AS (\n  SELECT *, DENSE_RANK() OVER (PARTITION BY department ORDER BY total_pay DESC) AS rnk\n  FROM emp_totals\n)\nSELECT department, full_name, total_pay\nFROM ranked\nWHERE rnk = 1;',
            'WITH emp_totals AS (\n  SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n),\nranked AS (\n  SELECT *, DENSE_RANK() OVER (PARTITION BY department ORDER BY total_pay DESC) AS rnk\n  FROM emp_totals\n)\nSELECT department, full_name, total_pay\nFROM ranked\nWHERE rnk = 1\nORDER BY department;',
          ],
          proComparison: [
            {
              label: 'Classic Top-N Per Group Pattern',
              note: 'One of the top 3 most-asked SQL interview questions—solved cleanly with stacked CTEs.',
              sql: 'WITH emp_totals AS (\n  SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n),\nranked AS (\n  SELECT *,\n    DENSE_RANK() OVER (PARTITION BY department ORDER BY total_pay DESC) AS rnk\n  FROM emp_totals\n)\nSELECT department, full_name, total_pay\nFROM ranked\nWHERE rnk = 1;',
            },
          ],
        },
        {
          id: 'c7-3',
          title: 'Flag > 1.8x Department Average (Window AVG)',
          prompt: 'Use `AVG(total_pay) OVER (PARTITION BY department)` to compare every employee against their own department average without collapsing rows. Return `full_name`, `department`, `total_pay`, and `ROUND(total_pay * 1.0 / dept_avg, 2) AS pay_ratio` for anyone with `total_pay > dept_avg * 1.8`.',
          targetConcepts: ['cte', 'window_rank'],
          checkQuery: 'WITH emp_totals AS (SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay FROM employees e JOIN payroll p ON p.emp_id = e.emp_id GROUP BY e.emp_id, e.full_name, e.department), with_avg AS (SELECT *, AVG(total_pay) OVER (PARTITION BY department) AS dept_avg FROM emp_totals) SELECT full_name, department, total_pay, ROUND(total_pay * 1.0 / dept_avg, 2) AS pay_ratio FROM with_avg WHERE total_pay > dept_avg * 1.8;',
          keyColumns: ['full_name', 'department', 'total_pay'],
          hints: [
            '`AVG(total_pay) OVER (PARTITION BY department)` computes the peer benchmark right alongside each employee row.',
            'WITH emp_totals AS (...),\nwith_avg AS (\n  SELECT *, AVG(total_pay) OVER (PARTITION BY department) AS dept_avg\n  FROM emp_totals\n)\nSELECT full_name, department, total_pay, ROUND(total_pay * 1.0 / dept_avg, 2) AS pay_ratio\nFROM with_avg\nWHERE total_pay > dept_avg * 1.8;',
            'WITH emp_totals AS (\n  SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n),\nwith_avg AS (\n  SELECT *, AVG(total_pay) OVER (PARTITION BY department) AS dept_avg\n  FROM emp_totals\n)\nSELECT full_name, department, total_pay,\n  ROUND(total_pay * 1.0 / dept_avg, 2) AS pay_ratio\nFROM with_avg\nWHERE total_pay > dept_avg * 1.8;',
          ],
          proComparison: [
            {
              label: 'Peer-Normalized Outlier Detection',
              note: 'Comparing against a partitioned window average catches fraud invisible to global thresholds.',
              sql: 'WITH emp_totals AS (\n  SELECT e.full_name, e.department, SUM(p.base_pay + p.overtime_pay) AS total_pay\n  FROM employees e JOIN payroll p ON p.emp_id = e.emp_id\n  GROUP BY e.emp_id, e.full_name, e.department\n),\nwith_avg AS (\n  SELECT *, AVG(total_pay) OVER (PARTITION BY department) AS dept_avg\n  FROM emp_totals\n)\nSELECT full_name, department, total_pay,\n  ROUND(total_pay * 1.0 / dept_avg, 2) AS pay_ratio\nFROM with_avg\nWHERE total_pay > dept_avg * 1.8;',
            },
          ],
        },
      ],
      accusation: {
        title: 'Freeze Ghost Payroll Account',
        prompt: 'Who siphoned impossible overtime pay inside the Logistics department?',
        fields: [
          {
            key: 'culprit',
            label: 'Phantom Payroll Suspect',
            placeholder: 'Full name',
            answer: 'Simeon Ward',
            altAnswers: ['simeon ward'],
          },
        ],
        closingNote:
          'Simeon Ward—listed as a "Temp Analyst" in Logistics—billed $25,200 in overtime across 3 months (nearly 2.0x his department average even INCLUDING himself!). You just mastered CTE pipelines and partitioned window functions.',
      },
    },

    {
      id: 'case-08',
      code: 'CF-10',
      title: 'The Midnight Signal',
      tier: 'advanced',
      difficulty: 4.5,
      xp: 520,
      estMinutes: 25,
      location: 'Apex Clearinghouse',
      year: '1997',
      tagline: 'A thief split a $50,000 drain into rapid-fire micro-transfers to dodge single-transfer alerts.',
      briefing:
        'Single-transaction alarms never fired—every transfer stayed under $10,000. Use **LAG()** to compute minutes between consecutive transfers per account, build a **running total** with `SUM() OVER (...)`, and use **`NOT EXISTS`** to find the drained account with zero verified MFA login.',
      concepts: ['window_offset', 'cte', 'exists'],
      starterQuery: '-- Look at the transfer cadence per account:\nSELECT * FROM transfers ORDER BY account_id, tx_time LIMIT 12;',
      tablesMeta: {
        accounts: { x: 40, y: 40, desc: 'Corporate accounts and owners' },
        transfers: { x: 330, y: 40, desc: 'Timestamped outbound wire transfers' },
        mfa_logs: { x: 190, y: 260, desc: 'Verified multi-factor login challenges' },
      },
      relations: [
        { from: 'transfers.account_id', to: 'accounts.account_id' },
        { from: 'mfa_logs.account_id', to: 'accounts.account_id' },
      ],
      schemaSql: `
        CREATE TABLE accounts (
          account_id TEXT PRIMARY KEY,
          owner_name TEXT NOT NULL,
          tier TEXT NOT NULL
        );
        CREATE TABLE transfers (
          tx_id INTEGER PRIMARY KEY,
          account_id TEXT NOT NULL,
          tx_time TEXT NOT NULL,
          amount INTEGER NOT NULL,
          FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        );
        CREATE TABLE mfa_logs (
          log_id INTEGER PRIMARY KEY,
          account_id TEXT NOT NULL,
          verified_at TEXT NOT NULL,
          FOREIGN KEY (account_id) REFERENCES accounts(account_id)
        );
      `,
      seedSql: `
        INSERT INTO accounts VALUES
          ('AC-10', 'Nadia Karim', 'Enterprise'),
          ('AC-20', 'Brendan Fox', 'Standard'),
          ('AC-30', 'Chloe Bennett', 'Enterprise'),
          ('AC-40', 'Tariq Mahmood', 'Enterprise'),
          ('AC-50', 'Zoe Kowalski', 'Standard');

        INSERT INTO transfers VALUES
          (1, 'AC-10', '1997-11-18 09:00:00', 4200),
          (2, 'AC-10', '1997-11-18 11:30:00', 3900),
          (3, 'AC-20', '1997-11-18 14:10:00', 2100),
          (4, 'AC-20', '1997-11-18 14:14:00', 1800),
          (5, 'AC-30', '1997-11-18 23:55:00', 8500),
          (6, 'AC-30', '1997-11-18 23:58:00', 8900),
          (7, 'AC-30', '1997-11-19 00:01:00', 9200),
          (8, 'AC-30', '1997-11-19 00:04:00', 8700),
          (9, 'AC-30', '1997-11-19 00:06:00', 9400),
          (10, 'AC-40', '1997-11-18 16:00:00', 7500),
          (11, 'AC-40', '1997-11-18 18:45:00', 6200),
          (12, 'AC-50', '1997-11-18 10:20:00', 1500);

        INSERT INTO mfa_logs VALUES
          (1, 'AC-10', '1997-11-18 08:55:00'),
          (2, 'AC-20', '1997-11-18 14:08:00'),
          (3, 'AC-40', '1997-11-18 15:54:00'),
          (4, 'AC-50', '1997-11-18 10:15:00');
      `,
      checkpoints: [
        {
          id: 'c8-1',
          title: 'Detect Rapid-Fire Bursts (LAG + julianday)',
          prompt: 'Use `LAG(tx_time) OVER (PARTITION BY account_id ORDER BY tx_time)` to compute `gap_min = ROUND((julianday(tx_time) - julianday(prev_time)) * 1440, 1)`. Return `account_id` and count of transfers with `gap_min <= 5` (`burst_hits`).',
          targetConcepts: ['window_offset', 'cte'],
          checkQuery: 'WITH sequenced AS (SELECT account_id, tx_time, LAG(tx_time) OVER (PARTITION BY account_id ORDER BY tx_time) AS prev_time FROM transfers), gaps AS (SELECT account_id, ROUND((julianday(tx_time) - julianday(prev_time)) * 1440, 1) AS gap_min FROM sequenced WHERE prev_time IS NOT NULL) SELECT account_id, COUNT(*) AS burst_hits FROM gaps WHERE gap_min <= 5 GROUP BY account_id ORDER BY burst_hits DESC LIMIT 1;',
          keyColumns: ['account_id', 'burst_hits'],
          hints: [
            'In SQLite, subtracting two `julianday()` values gives days; multiply by `1440` (24 × 60) to get minutes!',
            'WITH sequenced AS (\n  SELECT account_id, tx_time,\n    LAG(tx_time) OVER (PARTITION BY account_id ORDER BY tx_time) AS prev_time\n  FROM transfers\n)\nSELECT account_id, COUNT(*) AS burst_hits\nFROM sequenced\nWHERE (julianday(tx_time) - julianday(prev_time)) * 1440 <= 5\nGROUP BY account_id;',
            'WITH sequenced AS (\n  SELECT account_id, tx_time,\n    LAG(tx_time) OVER (PARTITION BY account_id ORDER BY tx_time) AS prev_time\n  FROM transfers\n)\nSELECT account_id, COUNT(*) AS burst_hits\nFROM sequenced\nWHERE prev_time IS NOT NULL\n  AND ROUND((julianday(tx_time) - julianday(prev_time)) * 1440, 1) <= 5\nGROUP BY account_id\nORDER BY burst_hits DESC\nLIMIT 1;',
          ],
          proComparison: [
            {
              label: 'LAG() Gap Analyzer',
              note: 'AC-30 had 4 consecutive transfers spaced just 2–3 minutes apart (while AC-20 had only 1 quick pair).',
              sql: 'WITH sequenced AS (\n  SELECT account_id, tx_time,\n    LAG(tx_time) OVER (PARTITION BY account_id ORDER BY tx_time) AS prev_time\n  FROM transfers\n)\nSELECT account_id,\n  ROUND((julianday(tx_time) - julianday(prev_time)) * 1440, 1) AS gap_min\nFROM sequenced\nWHERE prev_time IS NOT NULL\n  AND (julianday(tx_time) - julianday(prev_time)) * 1440 <= 5;',
            },
          ],
        },
        {
          id: 'c8-2',
          title: 'Compute Running Drain Total',
          prompt: 'For account `AC-30`, compute the cumulative `running_total` using `SUM(amount) OVER (ORDER BY tx_time ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)`. Return the final row\'s `tx_time` and `running_total`.',
          targetConcepts: ['window_offset'],
          checkQuery: "WITH running AS (SELECT tx_time, amount, SUM(amount) OVER (ORDER BY tx_time ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total FROM transfers WHERE account_id = 'AC-30') SELECT tx_time, running_total FROM running ORDER BY running_total DESC LIMIT 1;",
          keyColumns: ['running_total'],
          hints: [
            'Filter `WHERE account_id = \'AC-30\'` and use `SUM(amount) OVER (ORDER BY tx_time)`.',
            "SELECT tx_time, amount,\n  SUM(amount) OVER (ORDER BY tx_time) AS running_total\nFROM transfers\nWHERE account_id = 'AC-30';",
            "WITH running AS (\n  SELECT tx_time, amount,\n    SUM(amount) OVER (ORDER BY tx_time ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total\n  FROM transfers\n  WHERE account_id = 'AC-30'\n)\nSELECT tx_time, running_total\nFROM running\nORDER BY running_total DESC\nLIMIT 1;",
          ],
          proComparison: [
            {
              label: 'Explicit Frame Clause',
              note: 'Specifying `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` prevents subtle tie bugs vs default `RANGE`.',
              sql: "SELECT tx_time, amount,\n  SUM(amount) OVER (\n    ORDER BY tx_time\n    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW\n  ) AS running_total\nFROM transfers\nWHERE account_id = 'AC-30';",
            },
          ],
        },
        {
          id: 'c8-3',
          title: 'Verify Missing MFA (NOT EXISTS)',
          prompt: 'Find every account in `accounts` that has **NO** row in `mfa_logs` using `NOT EXISTS`. Return `account_id` and `owner_name`.',
          targetConcepts: ['exists'],
          checkQuery: 'SELECT a.account_id, a.owner_name FROM accounts a WHERE NOT EXISTS (SELECT 1 FROM mfa_logs m WHERE m.account_id = a.account_id);',
          keyColumns: ['account_id', 'owner_name'],
          hints: [
            'Correlate the inner subquery back to the outer table: `WHERE m.account_id = a.account_id`.',
            'SELECT a.account_id, a.owner_name\nFROM accounts a\nWHERE NOT EXISTS (\n  SELECT 1 FROM mfa_logs m WHERE m.account_id = a.account_id\n);',
            'SELECT a.account_id, a.owner_name\nFROM accounts a\nWHERE NOT EXISTS (\n  SELECT 1 FROM mfa_logs m WHERE m.account_id = a.account_id\n);',
          ],
          proComparison: [
            {
              label: 'Correlated NOT EXISTS',
              note: 'Faster intent clarity and safer than `NOT IN` when NULLs may appear.',
              sql: 'SELECT a.account_id, a.owner_name\nFROM accounts a\nWHERE NOT EXISTS (\n  SELECT 1 FROM mfa_logs m WHERE m.account_id = a.account_id\n);',
            },
          ],
        },
      ],
      accusation: {
        title: 'Lock Compromised Account',
        prompt: 'Which compromised account ID suffered the rapid micro-transfer burst with zero MFA verification, and how much was drained in total?',
        fields: [
          {
            key: 'account',
            label: 'Account ID',
            placeholder: 'e.g. AC-00',
            answer: 'AC-30',
            altAnswers: ['ac-30'],
          },
          {
            key: 'total',
            label: 'Total Drained ($)',
            placeholder: 'e.g. 12345',
            answer: '44700',
            altAnswers: ['$44,700', '44,700', '$44700'],
          },
        ],
        closingNote:
          'Frozen just in time! Chloe Bennett\'s account (AC-30) was hit with 5 transfers over 11 minutes totaling $44,700—never triggering a single-transfer alarm and with zero MFA verification. You just wielded LAG(), running totals, and NOT EXISTS like a senior fraud engineer.',
      },
    },

    {
      id: 'case-09',
      code: 'CF-11',
      title: 'The Syndicate Graph',
      tier: 'advanced',
      difficulty: 5,
      xp: 650,
      estMinutes: 30,
      location: 'Offshore Registry',
      year: '1999',
      tagline: 'Final Case: Stolen funds bounced through five layers of shell companies. Walk the graph recursively to unmask the Kingpin.',
      briefing:
        'A $2.4M heist vanished into entity `E-01` ("Harborfront Trust") and hopped through a tangle of nested shell companies. Normal joins cannot traverse arbitrary depth! Use **`WITH RECURSIVE`** to walk every outbound `money_flows` hop from `E-01`, sum the funds reaching each terminal node (`NOT EXISTS` outgoing edge), and unmask the ultimate owner behind the Kingpin holding company.',
      concepts: ['recursive_cte', 'cte', 'exists', 'window_rank', 'group_having'],
      starterQuery: '-- Peek at the nested shell-company network:\nSELECT * FROM entities;\n-- Also check: SELECT * FROM money_flows;',
      tablesMeta: {
        entities: { x: 40, y: 40, desc: 'Legal shell companies and registered directors' },
        money_flows: { x: 340, y: 40, desc: 'Directed transfers from source to target entity' },
      },
      relations: [
        { from: 'money_flows.from_entity', to: 'entities.entity_id' },
        { from: 'money_flows.to_entity', to: 'entities.entity_id' },
      ],
      schemaSql: `
        CREATE TABLE entities (
          entity_id TEXT PRIMARY KEY,
          company_name TEXT NOT NULL,
          jurisdiction TEXT NOT NULL,
          beneficial_owner TEXT NOT NULL
        );
        CREATE TABLE money_flows (
          flow_id INTEGER PRIMARY KEY,
          from_entity TEXT NOT NULL,
          to_entity TEXT NOT NULL,
          amount_k INTEGER NOT NULL,
          FOREIGN KEY (from_entity) REFERENCES entities(entity_id),
          FOREIGN KEY (to_entity) REFERENCES entities(entity_id)
        );
      `,
      seedSql: `
        INSERT INTO entities VALUES
          ('E-01', 'Harborfront Trust', 'Local', 'Nominee Agent'),
          ('E-02', 'Bluewater Logistics', 'Cayman', 'Shell Clerk A'),
          ('E-03', 'Coral Reef Consulting', 'Panama', 'Shell Clerk B'),
          ('E-04', 'Pinecrest Media', 'Local', 'Decoy Vendor'),
          ('E-05', 'Northwind Capital', 'Malta', 'Shell Clerk C'),
          ('E-06', 'Silverline Maritime', 'Cyprus', 'Shell Clerk D'),
          ('E-07', 'Obsidian Holdings', 'BVI', 'Shell Clerk E'),
          ('E-08', 'Crown Meridian Vault', 'Zurich', 'Lydia Crane'),
          ('E-09', 'Sunset Coffee Roasters', 'Local', 'Marcus Reed'),
          ('E-10', 'Aster Advisory', 'Dubai', 'Shell Clerk F');

        INSERT INTO money_flows VALUES
          (1, 'E-01', 'E-02', 950),
          (2, 'E-01', 'E-03', 850),
          (3, 'E-01', 'E-04', 120),
          (4, 'E-02', 'E-05', 900),
          (5, 'E-03', 'E-06', 820),
          (6, 'E-05', 'E-07', 880),
          (7, 'E-06', 'E-07', 800),
          (8, 'E-07', 'E-08', 1650),
          (9, 'E-04', 'E-09', 110),
          (10, 'E-02', 'E-10', 40);
      `,
      checkpoints: [
        {
          id: 'c9-1',
          title: 'Walk the Graph Recursively from E-01',
          prompt: 'Use `WITH RECURSIVE graph(node, depth) AS (...)` starting from `E-01` (`depth = 0`) to discover every reachable entity and its `depth`. Find the **deepest** `node` (`ORDER BY depth DESC LIMIT 1`).',
          targetConcepts: ['recursive_cte'],
          checkQuery: "WITH RECURSIVE graph(node, depth) AS (SELECT 'E-01', 0 UNION ALL SELECT m.to_entity, g.depth + 1 FROM money_flows m JOIN graph g ON m.from_entity = g.node WHERE g.depth < 10) SELECT node, MAX(depth) AS max_depth FROM graph GROUP BY node ORDER BY max_depth DESC LIMIT 1;",
          keyColumns: ['node', 'max_depth'],
          hints: [
            'A recursive CTE has two parts joined by `UNION ALL`: the anchor (`SELECT \'E-01\', 0`) and the recursive step joining `money_flows.from_entity = graph.node`.',
            "WITH RECURSIVE graph(node, depth) AS (\n  SELECT 'E-01', 0\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1\n  FROM money_flows m\n  JOIN graph g ON m.from_entity = g.node\n  WHERE g.depth < 10\n)\nSELECT node, MAX(depth) AS max_depth\nFROM graph\nGROUP BY node\nORDER BY max_depth DESC\nLIMIT 1;",
            "WITH RECURSIVE graph(node, depth) AS (\n  SELECT 'E-01', 0\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1\n  FROM money_flows m\n  JOIN graph g ON m.from_entity = g.node\n  WHERE g.depth < 10\n)\nSELECT node, MAX(depth) AS max_depth\nFROM graph\nGROUP BY node\nORDER BY max_depth DESC\nLIMIT 1;",
          ],
          proComparison: [
            {
              label: 'Full Path Reconstruction',
              note: 'You can even concatenate strings (`path || " -> " || m.to_entity`) to print the exact laundering route!',
              sql: "WITH RECURSIVE graph(node, depth, path) AS (\n  SELECT 'E-01', 0, 'E-01'\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1, g.path || ' -> ' || m.to_entity\n  FROM money_flows m\n  JOIN graph g ON m.from_entity = g.node\n  WHERE g.depth < 10\n)\nSELECT node, depth, path\nFROM graph\nORDER BY depth DESC;",
            },
          ],
        },
        {
          id: 'c9-2',
          title: 'Isolate Terminal Sink Nodes (NOT EXISTS)',
          prompt: 'Find all **terminal** entities (those that receive money in `money_flows` but have **NO** outgoing edge in `money_flows`), along with total `inflow_k` received. Order by `inflow_k DESC`.',
          targetConcepts: ['exists', 'group_having', 'aggregates'],
          checkQuery: 'SELECT m.to_entity AS entity_id, SUM(m.amount_k) AS inflow_k FROM money_flows m WHERE NOT EXISTS (SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = m.to_entity) GROUP BY m.to_entity ORDER BY inflow_k DESC;',
          keyColumns: ['entity_id', 'inflow_k'],
          hints: [
            'Filter `money_flows m` where `NOT EXISTS (SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = m.to_entity)`, then `GROUP BY m.to_entity`.',
            'SELECT m.to_entity AS entity_id, SUM(m.amount_k) AS inflow_k\nFROM money_flows m\nWHERE NOT EXISTS (\n  SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = m.to_entity\n)\nGROUP BY m.to_entity\nORDER BY inflow_k DESC;',
            'SELECT m.to_entity AS entity_id, SUM(m.amount_k) AS inflow_k\nFROM money_flows m\nWHERE NOT EXISTS (\n  SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = m.to_entity\n)\nGROUP BY m.to_entity\nORDER BY inflow_k DESC;',
          ],
          proComparison: [
            {
              label: 'Terminal Sink Aggregation',
              note: 'Instantly separates the $1,650K Zurich vault from small decoys ($110K coffee roaster, $40K advisory).',
              sql: 'SELECT m.to_entity AS entity_id, SUM(m.amount_k) AS inflow_k\nFROM money_flows m\nWHERE NOT EXISTS (\n  SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = m.to_entity\n)\nGROUP BY m.to_entity\nORDER BY inflow_k DESC;',
            },
          ],
        },
        {
          id: 'c9-3',
          title: 'Unmask the Kingpin (Full Master Query)',
          prompt: 'Combine your recursive reachability CTE, terminal sink check, and `entities` table to return the top terminal `entity_id`, `company_name`, `beneficial_owner`, and `inflow_k` (ordered highest first, `LIMIT 1`).',
          targetConcepts: ['recursive_cte', 'exists', 'inner_join'],
          checkQuery: "WITH RECURSIVE graph(node, depth) AS (SELECT 'E-01', 0 UNION ALL SELECT m.to_entity, g.depth + 1 FROM money_flows m JOIN graph g ON m.from_entity = g.node WHERE g.depth < 10), reachable AS (SELECT DISTINCT node FROM graph) SELECT e.entity_id, e.company_name, e.beneficial_owner, SUM(m.amount_k) AS inflow_k FROM entities e JOIN reachable r ON r.node = e.entity_id JOIN money_flows m ON m.to_entity = e.entity_id WHERE NOT EXISTS (SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = e.entity_id) GROUP BY e.entity_id, e.company_name, e.beneficial_owner ORDER BY inflow_k DESC LIMIT 1;",
          keyColumns: ['entity_id', 'beneficial_owner', 'inflow_k'],
          hints: [
            'Get `DISTINCT node` from your recursive CTE, join to `entities` and `money_flows`, apply `NOT EXISTS` for sink nodes, and pick the largest `SUM(amount_k)`.',
            "WITH RECURSIVE graph(node, depth) AS (\n  SELECT 'E-01', 0\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1 FROM money_flows m JOIN graph g ON m.from_entity = g.node WHERE g.depth < 10\n),\nreachable AS (SELECT DISTINCT node FROM graph)\nSELECT e.entity_id, e.company_name, e.beneficial_owner, SUM(m.amount_k) AS inflow_k\nFROM entities e\nJOIN reachable r ON r.node = e.entity_id\nJOIN money_flows m ON m.to_entity = e.entity_id\nWHERE NOT EXISTS (SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = e.entity_id)\nGROUP BY e.entity_id, e.company_name, e.beneficial_owner\nORDER BY inflow_k DESC\nLIMIT 1;",
            "WITH RECURSIVE graph(node, depth) AS (\n  SELECT 'E-01', 0\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1 FROM money_flows m JOIN graph g ON m.from_entity = g.node WHERE g.depth < 10\n),\nreachable AS (SELECT DISTINCT node FROM graph)\nSELECT e.entity_id, e.company_name, e.beneficial_owner, SUM(m.amount_k) AS inflow_k\nFROM entities e\nJOIN reachable r ON r.node = e.entity_id\nJOIN money_flows m ON m.to_entity = e.entity_id\nWHERE NOT EXISTS (SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = e.entity_id)\nGROUP BY e.entity_id, e.company_name, e.beneficial_owner\nORDER BY inflow_k DESC\nLIMIT 1;",
          ],
          proComparison: [
            {
              label: 'Master Forensic Pipeline',
              note: 'Recursive graph walk + reachability filter + anti-existence sink detection + ranking in one bulletproof query.',
              sql: "WITH RECURSIVE graph(node, depth) AS (\n  SELECT 'E-01', 0\n  UNION ALL\n  SELECT m.to_entity, g.depth + 1\n  FROM money_flows m\n  JOIN graph g ON m.from_entity = g.node\n  WHERE g.depth < 10\n),\nreachable AS (SELECT DISTINCT node FROM graph)\nSELECT e.entity_id, e.company_name, e.beneficial_owner,\n  SUM(m.amount_k) AS inflow_k\nFROM entities e\nJOIN reachable r ON r.node = e.entity_id\nJOIN money_flows m ON m.to_entity = e.entity_id\nWHERE NOT EXISTS (\n  SELECT 1 FROM money_flows out_f WHERE out_f.from_entity = e.entity_id\n)\nGROUP BY e.entity_id, e.company_name, e.beneficial_owner\nORDER BY inflow_k DESC\nLIMIT 1;",
            },
          ],
        },
      ],
      accusation: {
        title: 'Final Syndicate Takedown',
        prompt: 'Enter the terminal holding company ID and the Kingpin beneficial owner sitting at the bottom of the 4-hop money trail.',
        fields: [
          {
            key: 'entity',
            label: 'Terminal Entity ID',
            placeholder: 'e.g. E-00',
            answer: 'E-08',
            altAnswers: ['e-08'],
          },
          {
            key: 'kingpin',
            label: 'Kingpin (Beneficial Owner)',
            placeholder: 'Full name',
            answer: 'Lydia Crane',
            altAnswers: ['lydia crane'],
          },
        ],
        closingNote:
          'CASE CLOSED — MASTER DETECTIVE! You traversed 4 hops across two parallel laundering branches (E-01→E-02→E-05→E-07 and E-01→E-03→E-06→E-07) converging into Crown Meridian Vault (E-08), owned by Lydia Crane ($1,650K). You have completed the entire cumulative SQL curriculum from SELECT to Recursive CTEs!',
      },
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ADVANCED_CASES;
  } else {
    root.CASEFILE_ADVANCED = ADVANCED_CASES;
  }
})(typeof window !== 'undefined' ? window : globalThis);
