(function (root) {
  const MEDIUM_CASES = [
    {
      id: 'case-04',
      code: 'CF-06',
      title: 'The Pier 9 Freight',
      tier: 'medium',
      difficulty: 2.5,
      xp: 260,
      estMinutes: 15,
      location: 'Pier 9 Customs Yard',
      year: '1988',
      tagline: 'A crate of rare botanicals cleared the ship manifest—yet never reached the warehouse shelf.',
      briefing:
        'Ten high-value crates unloaded from the freighter *SS Albatross* at Pier 9. The warehouse manager insists every crate arrived intact. Use a LEFT JOIN anti-join to catch the missing crate that has NO warehouse scan, then trace which customs handler signed its dock release.',
      concepts: ['inner_join', 'left_join', 'nulls', 'select'],
      starterQuery: '-- Compare dock manifests against warehouse check-ins:\nSELECT * FROM dock_manifests LIMIT 6;',
      tablesMeta: {
        handlers: { x: 40, y: 40, desc: 'Licensed customs handlers and shifts' },
        dock_manifests: { x: 320, y: 40, desc: 'Crates unloaded from incoming vessels' },
        warehouse_scans: { x: 320, y: 245, desc: 'Intake scans logged inside Warehouse B' },
      },
      relations: [
        { from: 'dock_manifests.handler_id', to: 'handlers.handler_id' },
        { from: 'warehouse_scans.crate_id', to: 'dock_manifests.crate_id' },
      ],
      schemaSql: `
        CREATE TABLE handlers (
          handler_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          agency TEXT NOT NULL,
          dock_zone TEXT NOT NULL
        );
        CREATE TABLE dock_manifests (
          crate_id TEXT PRIMARY KEY,
          item_name TEXT NOT NULL,
          vessel TEXT NOT NULL,
          declared_value INTEGER NOT NULL,
          handler_id INTEGER NOT NULL,
          unloaded_at TEXT NOT NULL,
          FOREIGN KEY (handler_id) REFERENCES handlers(handler_id)
        );
        CREATE TABLE warehouse_scans (
          scan_id INTEGER PRIMARY KEY,
          crate_id TEXT NOT NULL,
          shelf_code TEXT NOT NULL,
          scanned_at TEXT NOT NULL,
          FOREIGN KEY (crate_id) REFERENCES dock_manifests(crate_id)
        );
      `,
      seedSql: `
        INSERT INTO handlers VALUES
          (11, 'Raymond Cole', 'PortAuth', 'Zone A'),
          (12, 'Sofia Lindqvist', 'MaritimeCo', 'Zone B'),
          (13, 'Darius Grant', 'PortAuth', 'Zone B'),
          (14, 'Keiko Tanaka', 'GlobalFreight', 'Zone A'),
          (15, 'Omar Farooq', 'MaritimeCo', 'Zone C');

        INSERT INTO dock_manifests VALUES
          ('CR-901', 'Porcelain Lamps', 'SS Albatross', 14000, 11, '1988-03-14 07:10'),
          ('CR-902', 'Optical Lenses', 'SS Albatross', 28000, 12, '1988-03-14 07:22'),
          ('CR-903', 'Silk Bolts', 'SS Albatross', 19500, 14, '1988-03-14 07:35'),
          ('CR-904', 'Orchid Archive', 'SS Albatross', 92000, 13, '1988-03-14 07:49'),
          ('CR-905', 'Brass Chronometers', 'SS Albatross', 31000, 15, '1988-03-14 08:04'),
          ('CR-906', 'Coffee Samples', 'SS Albatross', 4500, 11, '1988-03-14 08:19'),
          ('CR-907', 'Fine Pigments', 'SS Albatross', 17800, 12, '1988-03-14 08:31'),
          ('CR-908', 'Glass Barometers', 'SS Albatross', 23400, 14, '1988-03-14 08:44');

        INSERT INTO warehouse_scans VALUES
          (1, 'CR-901', 'B-12', '1988-03-14 09:05'),
          (2, 'CR-902', 'B-04', '1988-03-14 09:12'),
          (3, 'CR-903', 'B-18', '1988-03-14 09:20'),
          (4, 'CR-905', 'B-09', '1988-03-14 09:38'),
          (5, 'CR-906', 'B-21', '1988-03-14 09:45'),
          (6, 'CR-907', 'B-07', '1988-03-14 09:53'),
          (7, 'CR-908', 'B-15', '1988-03-14 10:02');
      `,
      checkpoints: [
        {
          id: 'c4-1',
          title: 'Find the Missing Crate (Anti-Join)',
          prompt: 'Use a `LEFT JOIN` from `dock_manifests` to `warehouse_scans` and keep only rows where `warehouse_scans.crate_id IS NULL`. Return `crate_id` and `item_name`.',
          targetConcepts: ['left_join', 'nulls'],
          checkQuery: 'SELECT d.crate_id, d.item_name FROM dock_manifests d LEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id WHERE w.crate_id IS NULL;',
          keyColumns: ['crate_id', 'item_name'],
          hints: [
            'An `INNER JOIN` drops missing crates automatically—use `LEFT JOIN` so the missing crate survives with `NULL` on the right.',
            'SELECT d.crate_id, d.item_name\nFROM dock_manifests d\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS ____;',
            'SELECT d.crate_id, d.item_name\nFROM dock_manifests d\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS NULL;',
          ],
          proComparison: [
            {
              label: 'LEFT JOIN Anti-Join',
              note: 'The classic workhorse pattern for finding "records in A missing from B".',
              sql: 'SELECT d.crate_id, d.item_name\nFROM dock_manifests d\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS NULL;',
            },
            {
              label: 'NOT EXISTS Alternative',
              note: 'Immune to duplicate right-side rows and reads like plain English.',
              sql: 'SELECT d.crate_id, d.item_name\nFROM dock_manifests d\nWHERE NOT EXISTS (\n  SELECT 1 FROM warehouse_scans w WHERE w.crate_id = d.crate_id\n);',
            },
          ],
        },
        {
          id: 'c4-2',
          title: 'Audit Handler Workload (INNER JOIN)',
          prompt: 'Join `dock_manifests` with `handlers` to list every handler alongside the total `declared_value` they cleared. Order from highest to lowest value.',
          targetConcepts: ['inner_join', 'aggregates', 'group_having'],
          checkQuery: 'SELECT h.full_name, SUM(d.declared_value) AS total_value FROM dock_manifests d JOIN handlers h ON h.handler_id = d.handler_id GROUP BY h.handler_id, h.full_name ORDER BY total_value DESC LIMIT 1;',
          keyColumns: ['full_name', 'total_value'],
          hints: [
            'Connect `dock_manifests d` to `handlers h` on `handler_id`, then `GROUP BY h.handler_id, h.full_name`.',
            'SELECT h.full_name, SUM(d.declared_value) AS total_value\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nGROUP BY h.handler_id, h.full_name\nORDER BY total_value DESC;',
            'SELECT h.full_name, SUM(d.declared_value) AS total_value\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nGROUP BY h.handler_id, h.full_name\nORDER BY total_value DESC;',
          ],
          proComparison: [
            {
              label: 'JOIN + Aggregate Summary',
              note: 'Spot instantly who cleared the largest cargo value.',
              sql: 'SELECT h.full_name, COUNT(*) AS crates, SUM(d.declared_value) AS total_value\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nGROUP BY h.handler_id, h.full_name\nORDER BY total_value DESC;',
            },
          ],
        },
        {
          id: 'c4-3',
          title: 'Link Missing Crate to Handler (3-Table Join)',
          prompt: 'In ONE query, join `dock_manifests`, `handlers`, and `LEFT JOIN warehouse_scans` to return the `crate_id`, `item_name`, and handler `full_name` for the missing crate.',
          targetConcepts: ['inner_join', 'left_join'],
          checkQuery: 'SELECT d.crate_id, d.item_name, h.full_name FROM dock_manifests d JOIN handlers h ON h.handler_id = d.handler_id LEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id WHERE w.crate_id IS NULL;',
          keyColumns: ['crate_id', 'item_name', 'full_name'],
          hints: [
            'Stack `JOIN handlers` and `LEFT JOIN warehouse_scans` off `dock_manifests`.',
            'SELECT d.crate_id, d.item_name, h.full_name\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS NULL;',
            'SELECT d.crate_id, d.item_name, h.full_name\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS NULL;',
          ],
          proComparison: [
            {
              label: 'Full Chain Report',
              note: 'Single query combines anti-join detection with human attribution.',
              sql: 'SELECT d.crate_id, d.item_name, d.declared_value, h.full_name, h.agency\nFROM dock_manifests d\nJOIN handlers h ON h.handler_id = d.handler_id\nLEFT JOIN warehouse_scans w ON w.crate_id = d.crate_id\nWHERE w.crate_id IS NULL;',
            },
          ],
        },
      ],
      accusation: {
        title: 'Detain Dock Handler',
        prompt: 'Which missing crate never entered Warehouse B, and which handler cleared it at the dock?',
        fields: [
          {
            key: 'crate',
            label: 'Missing Crate ID',
            placeholder: 'e.g. CR-900',
            answer: 'CR-904',
            altAnswers: ['cr-904'],
          },
          {
            key: 'culprit',
            label: 'Customs Handler (Full Name)',
            placeholder: 'e.g. Jane Doe',
            answer: 'Darius Grant',
            altAnswers: ['darius grant'],
          },
        ],
        closingNote:
          'Crate CR-904 (the $92,000 Orchid Archive) never crossed the Warehouse B scanner—Darius Grant diverted it straight off Pier 9 after signing its release. Anti-joins are one of the highest-leverage patterns in real data engineering.',
      },
    },

    {
      id: 'case-05',
      code: 'CF-07',
      title: 'The Whispering Gallery',
      tier: 'medium',
      difficulty: 3,
      xp: 320,
      estMinutes: 18,
      location: 'Sterling Auction House',
      year: '1989',
      tagline: 'Sealed auction bids leaked minutes before closing. Expose the insider—and the outside buyer who paid them.',
      briefing:
        'Three lots sold at suspiciously razor-thin margins: the winning bidder always topped the secret ceiling by just $500. Audit the internal bid table with a scalar subquery, classify risk tiers using CASE WHEN, handle missing call logs with COALESCE, and trace BOTH the insider who viewed the sealed sheets and the outside buyer they phoned.',
      concepts: ['inner_join', 'subquery', 'case_when', 'coalesce'],
      starterQuery: '-- Explore winning bids and sealed access:\nSELECT * FROM bids LIMIT 8;',
      tablesMeta: {
        employees: { x: 40, y: 40, desc: 'Auction house staff' },
        buyers: { x: 40, y: 245, desc: 'Registered external bidders' },
        bids: { x: 320, y: 245, desc: 'Submitted sealed bids per lot' },
        phone_calls: { x: 320, y: 40, desc: 'Outbound calls made on auction night' },
      },
      relations: [
        { from: 'phone_calls.emp_id', to: 'employees.emp_id' },
        { from: 'phone_calls.buyer_id', to: 'buyers.buyer_id' },
        { from: 'bids.buyer_id', to: 'buyers.buyer_id' },
      ],
      schemaSql: `
        CREATE TABLE employees (
          emp_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          role TEXT NOT NULL,
          sealed_access INTEGER NOT NULL
        );
        CREATE TABLE buyers (
          buyer_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          firm TEXT,
          phone TEXT NOT NULL
        );
        CREATE TABLE bids (
          bid_id INTEGER PRIMARY KEY,
          lot_code TEXT NOT NULL,
          buyer_id INTEGER NOT NULL,
          bid_amount INTEGER NOT NULL,
          secret_reserve INTEGER NOT NULL,
          FOREIGN KEY (buyer_id) REFERENCES buyers(buyer_id)
        );
        CREATE TABLE phone_calls (
          call_id INTEGER PRIMARY KEY,
          emp_id INTEGER NOT NULL,
          buyer_id INTEGER NOT NULL,
          call_time TEXT NOT NULL,
          duration_sec INTEGER NOT NULL,
          note TEXT,
          FOREIGN KEY (emp_id) REFERENCES employees(emp_id),
          FOREIGN KEY (buyer_id) REFERENCES buyers(buyer_id)
        );
      `,
      seedSql: `
        INSERT INTO employees VALUES
          (1, 'Beatrice Shaw', 'Curator', 1),
          (2, 'Julian Pierce', 'Valuations Clerk', 1),
          (3, 'Mina Kapoor', 'Hospitality', 0),
          (4, 'Walter Finch', 'Registrar', 1),
          (5, 'Tess Donovan', 'Security', 0);

        INSERT INTO buyers VALUES
          (51, 'Helena Vance', 'Vance Holdings', '555-0142'),
          (52, 'Marcus Bell', NULL, '555-0188'),
          (53, 'Nadia Sorokin', 'Northstar Art', '555-0194'),
          (54, 'George Park', 'Civic Trust', '555-0117'),
          (55, 'Elena Rostova', 'Meridian Fine', '555-0166');

        INSERT INTO bids VALUES
          (1, 'LOT-A', 51, 45000, 40000),
          (2, 'LOT-A', 53, 40500, 40000),
          (3, 'LOT-B', 54, 62000, 55000),
          (4, 'LOT-B', 53, 55500, 55000),
          (5, 'LOT-C', 52, 81000, 72000),
          (6, 'LOT-C', 53, 72500, 72000),
          (7, 'LOT-D', 55, 29000, 26000),
          (8, 'LOT-E', 51, 19000, 18000);

        INSERT INTO phone_calls VALUES
          (1, 1, 51, '1989-05-19 17:10', 45, 'Catalog inquiry'),
          (2, 2, 53, '1989-05-19 18:42', 195, NULL),
          (3, 2, 53, '1989-05-19 19:03', 140, NULL),
          (4, 3, 54, '1989-05-19 18:15', 30, 'Parking directions'),
          (5, 4, 52, '1989-05-19 16:50', 60, 'Shipping schedule'),
          (6, 2, 53, '1989-05-19 19:21', 210, 'Private confirmation'),
          (7, 5, 55, '1989-05-19 19:45', 25, NULL);
      `,
      checkpoints: [
        {
          id: 'c5-1',
          title: 'Flag Suspicious Margin Bids (CASE WHEN)',
          prompt: 'Query `bids` and count how many times each `buyer_id` bid **exactly $500 above** `secret_reserve` (`bid_amount - secret_reserve = 500`) using `SUM(CASE WHEN ... THEN 1 ELSE 0 END) AS tight_bids`. Return the `buyer_id` with the highest `tight_bids`.',
          targetConcepts: ['case_when', 'group_having', 'aggregates'],
          checkQuery: 'SELECT buyer_id, SUM(CASE WHEN bid_amount - secret_reserve = 500 THEN 1 ELSE 0 END) AS tight_bids FROM bids GROUP BY buyer_id ORDER BY tight_bids DESC LIMIT 1;',
          keyColumns: ['buyer_id', 'tight_bids'],
          hints: [
            'Use conditional aggregation: `SUM(CASE WHEN bid_amount - secret_reserve = 500 THEN 1 ELSE 0 END)`.',
            'SELECT buyer_id,\n  SUM(CASE WHEN bid_amount - secret_reserve = 500 THEN 1 ELSE 0 END) AS tight_bids\nFROM bids\nGROUP BY buyer_id\nORDER BY tight_bids DESC;',
            'SELECT buyer_id,\n  SUM(CASE WHEN bid_amount - secret_reserve = 500 THEN 1 ELSE 0 END) AS tight_bids\nFROM bids\nGROUP BY buyer_id\nORDER BY tight_bids DESC\nLIMIT 1;',
          ],
          proComparison: [
            {
              label: 'Conditional Aggregation',
              note: 'Counts anomaly signals per buyer while keeping full visibility across everyone.',
              sql: 'SELECT buyer_id,\n  COUNT(*) AS total_bids,\n  SUM(CASE WHEN bid_amount - secret_reserve = 500 THEN 1 ELSE 0 END) AS tight_bids\nFROM bids\nGROUP BY buyer_id\nORDER BY tight_bids DESC;',
            },
          ],
        },
        {
          id: 'c5-2',
          title: 'Calls Longer Than Average (Scalar Subquery)',
          prompt: 'Find calls in `phone_calls` whose `duration_sec` exceeds the table\'s average duration using a scalar subquery. Display `emp_id`, `buyer_id`, `duration_sec`, and `COALESCE(note, \'Unlogged\') AS call_note`.',
          targetConcepts: ['subquery', 'coalesce'],
          checkQuery: "SELECT emp_id, buyer_id, duration_sec, COALESCE(note, 'Unlogged') AS call_note FROM phone_calls WHERE duration_sec > (SELECT AVG(duration_sec) FROM phone_calls);",
          keyColumns: ['emp_id', 'buyer_id', 'duration_sec'],
          hints: [
            'Put `(SELECT AVG(duration_sec) FROM phone_calls)` on the right side of `>`.',
            "SELECT emp_id, buyer_id, duration_sec, COALESCE(note, 'Unlogged') AS call_note\nFROM phone_calls\nWHERE duration_sec > (SELECT AVG(duration_sec) FROM phone_calls);",
            "SELECT emp_id, buyer_id, duration_sec, COALESCE(note, 'Unlogged') AS call_note\nFROM phone_calls\nWHERE duration_sec > (SELECT AVG(duration_sec) FROM phone_calls);",
          ],
          proComparison: [
            {
              label: 'Scalar Subquery + COALESCE',
              note: 'Dynamic average threshold plus clean NULL labeling for reports.',
              sql: "SELECT emp_id, buyer_id, duration_sec,\n  COALESCE(note, 'Unlogged') AS call_note\nFROM phone_calls\nWHERE duration_sec > (SELECT AVG(duration_sec) FROM phone_calls)\nORDER BY duration_sec DESC;",
            },
          ],
        },
        {
          id: 'c5-3',
          title: 'Expose Insider & Buyer Pair (4-Table Synthesis)',
          prompt: 'Join `phone_calls`, `employees`, and `buyers` where `employees.sealed_access = 1` AND `buyer_id` appears in a subquery of buyers who placed a `tight_bid` (`bid_amount - secret_reserve = 500`). Return `insider` and `buyer` full names (distinct).',
          targetConcepts: ['inner_join', 'subquery'],
          checkQuery: 'SELECT DISTINCT e.full_name AS insider, b.full_name AS buyer FROM phone_calls c JOIN employees e ON e.emp_id = c.emp_id JOIN buyers b ON b.buyer_id = c.buyer_id WHERE e.sealed_access = 1 AND c.buyer_id IN (SELECT buyer_id FROM bids WHERE bid_amount - secret_reserve = 500);',
          keyColumns: ['insider', 'buyer'],
          hints: [
            'Use `IN (SELECT buyer_id FROM bids WHERE bid_amount - secret_reserve = 500)` to filter to compromised buyers.',
            'SELECT DISTINCT e.full_name AS insider, b.full_name AS buyer\nFROM phone_calls c\nJOIN employees e ON e.emp_id = c.emp_id\nJOIN buyers b ON b.buyer_id = c.buyer_id\nWHERE e.sealed_access = 1\n  AND c.buyer_id IN (SELECT buyer_id FROM bids WHERE bid_amount - secret_reserve = 500);',
            'SELECT DISTINCT e.full_name AS insider, b.full_name AS buyer\nFROM phone_calls c\nJOIN employees e ON e.emp_id = c.emp_id\nJOIN buyers b ON b.buyer_id = c.buyer_id\nWHERE e.sealed_access = 1\n  AND c.buyer_id IN (SELECT buyer_id FROM bids WHERE bid_amount - secret_reserve = 500);',
          ],
          proComparison: [
            {
              label: 'IN Subquery Filter',
              note: 'Separates the "what defines a suspect buyer" rule cleanly from the join.',
              sql: 'SELECT DISTINCT e.full_name AS insider, b.full_name AS buyer\nFROM phone_calls c\nJOIN employees e ON e.emp_id = c.emp_id\nJOIN buyers b ON b.buyer_id = c.buyer_id\nWHERE e.sealed_access = 1\n  AND c.buyer_id IN (\n    SELECT buyer_id FROM bids WHERE bid_amount - secret_reserve = 500\n  );',
            },
          ],
        },
      ],
      accusation: {
        title: 'Conspiracy Indictment (Two-Part Twist!)',
        prompt: 'Name BOTH the auction house insider leaking reserves AND the outside buyer making the $500-margin bids.',
        fields: [
          {
            key: 'insider',
            label: 'Insider Employee',
            placeholder: 'Full name',
            answer: 'Julian Pierce',
            altAnswers: ['julian pierce'],
          },
          {
            key: 'buyer',
            label: 'Outside Buyer',
            placeholder: 'Full name',
            answer: 'Nadia Sorokin',
            altAnswers: ['nadia sorokin'],
          },
        ],
        closingNote:
          'Conspiracy busted! Valuations Clerk Julian Pierce placed three long, mostly unlogged calls to Nadia Sorokin right before closing, tipping her off to bid exactly $500 over the hidden reserve on LOT-A, LOT-B, and LOT-C.',
      },
    },

    {
      id: 'case-06',
      code: 'CF-08',
      title: 'The Double Identity',
      tier: 'medium',
      difficulty: 3.5,
      xp: 360,
      estMinutes: 20,
      location: 'Meridian Regional Bank',
      year: '1991',
      tagline: 'Duplicate expense claims on the exact same date and dollar amount hint at two accounts—one mastermind.',
      briefing:
        'An internal audit spotted cloned travel claims filed across different bank branches. Use a **Self-JOIN** on `expenses` to catch matching pairs with the same `claim_date` and `amount`, use **INTERSECT** to find staff who appear on both the duplicate-claim list and the night-terminal log, and use a **Self-JOIN** on `staff` to check who manages the suspect.',
      concepts: ['self_join', 'set_ops', 'inner_join'],
      starterQuery: '-- Peek at staff hierarchy (notice manager_id references staff_id!):\nSELECT * FROM staff;',
      tablesMeta: {
        staff: { x: 40, y: 40, desc: 'Employees with self-referencing manager_id' },
        expenses: { x: 330, y: 40, desc: 'Branch expense reimbursements' },
        terminal_logins: { x: 190, y: 250, desc: 'After-hours vault terminal sign-ins' },
      },
      relations: [
        { from: 'staff.manager_id', to: 'staff.staff_id' },
        { from: 'expenses.staff_id', to: 'staff.staff_id' },
        { from: 'terminal_logins.staff_id', to: 'staff.staff_id' },
      ],
      schemaSql: `
        CREATE TABLE staff (
          staff_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          branch TEXT NOT NULL,
          manager_id INTEGER,
          FOREIGN KEY (manager_id) REFERENCES staff(staff_id)
        );
        CREATE TABLE expenses (
          claim_id INTEGER PRIMARY KEY,
          staff_id INTEGER NOT NULL,
          claim_date TEXT NOT NULL,
          amount INTEGER NOT NULL,
          vendor TEXT NOT NULL,
          FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
        );
        CREATE TABLE terminal_logins (
          login_id INTEGER PRIMARY KEY,
          staff_id INTEGER NOT NULL,
          login_date TEXT NOT NULL,
          terminal_code TEXT NOT NULL,
          FOREIGN KEY (staff_id) REFERENCES staff(staff_id)
        );
      `,
      seedSql: `
        INSERT INTO staff VALUES
          (1, 'Eleanor Vance', 'HQ', NULL),
          (2, 'Philip Mercer', 'North', 1),
          (3, 'Lina Gomez', 'South', 1),
          (4, 'David Okafor', 'North', 2),
          (5, 'Claire Bennett', 'East', 2),
          (6, 'Arjun Mehta', 'South', 3),
          (7, 'Rachel Kim', 'West', 3),
          (8, 'Owen Hayes', 'East', 2);

        INSERT INTO expenses VALUES
          (1, 4, '1991-09-02', 410, 'Grand Hotel'),
          (2, 5, '1991-09-04', 220, 'Metro Rail'),
          (3, 6, '1991-09-07', 875, 'Apex Charter'),
          (4, 7, '1991-09-07', 875, 'Apex Charter'),
          (5, 4, '1991-09-09', 190, 'Harbor Bistro'),
          (6, 8, '1991-09-11', 530, 'Skyline Cab'),
          (7, 5, '1991-09-12', 300, 'Bay Inn'),
          (8, 6, '1991-09-14', 640, 'Apex Charter'),
          (9, 7, '1991-09-14', 640, 'Apex Charter');

        INSERT INTO terminal_logins VALUES
          (1, 2, '1991-09-03', 'T-02'),
          (2, 4, '1991-09-07', 'T-04'),
          (3, 6, '1991-09-14', 'T-09'),
          (4, 8, '1991-09-10', 'T-01');
      `,
      checkpoints: [
        {
          id: 'c6-1',
          title: 'Catch Cloned Expenses (Self-JOIN)',
          prompt: 'Self-JOIN `expenses a` with `expenses b` on matching `claim_date`, `amount`, and `vendor`, where `a.staff_id < b.staff_id`. Return `claim_date`, `amount`, `staff_a`, and `staff_b`.',
          targetConcepts: ['self_join'],
          checkQuery: 'SELECT a.claim_date, a.amount, a.staff_id AS staff_a, b.staff_id AS staff_b FROM expenses a JOIN expenses b ON a.claim_date = b.claim_date AND a.amount = b.amount AND a.vendor = b.vendor AND a.staff_id < b.staff_id;',
          keyColumns: ['claim_date', 'amount', 'staff_a', 'staff_b'],
          hints: [
            'Use `a.staff_id < b.staff_id` so a row never matches itself and pairs are not duplicated in reverse.',
            'SELECT a.claim_date, a.amount, a.staff_id AS staff_a, b.staff_id AS staff_b\nFROM expenses a\nJOIN expenses b\n  ON a.claim_date = b.claim_date\n AND a.amount = b.amount\n AND a.vendor = b.vendor\n AND a.staff_id < b.staff_id;',
            'SELECT a.claim_date, a.amount, a.staff_id AS staff_a, b.staff_id AS staff_b\nFROM expenses a\nJOIN expenses b\n  ON a.claim_date = b.claim_date\n AND a.amount = b.amount\n AND a.vendor = b.vendor\n AND a.staff_id < b.staff_id;',
          ],
          proComparison: [
            {
              label: 'Strict Inequality Pair Join',
              note: '`a.staff_id < b.staff_id` eliminates self-pairs and reverse duplicates in one condition.',
              sql: 'SELECT a.claim_date, a.amount, a.vendor,\n  a.staff_id AS staff_a, b.staff_id AS staff_b\nFROM expenses a\nJOIN expenses b\n  ON a.claim_date = b.claim_date\n AND a.amount = b.amount\n AND a.vendor = b.vendor\n AND a.staff_id < b.staff_id;',
            },
          ],
        },
        {
          id: 'c6-2',
          title: 'Intersect Cloned Claims & Night Logins',
          prompt: 'Use `INTERSECT` to return the `staff_id` that filed expenses with `Apex Charter` **AND** also logged into `terminal_logins`.',
          targetConcepts: ['set_ops'],
          checkQuery: "SELECT staff_id FROM expenses WHERE vendor = 'Apex Charter' INTERSECT SELECT staff_id FROM terminal_logins;",
          keyColumns: ['staff_id'],
          hints: [
            'Write two `SELECT staff_id` queries and join them with `INTERSECT`.',
            "SELECT staff_id FROM expenses WHERE vendor = 'Apex Charter'\nINTERSECT\nSELECT staff_id FROM terminal_logins;",
            "SELECT staff_id FROM expenses WHERE vendor = 'Apex Charter'\nINTERSECT\nSELECT staff_id FROM terminal_logins;",
          ],
          proComparison: [
            {
              label: 'INTERSECT Set Operation',
              note: 'Super crisp when comparing overlap between two independent clue lists.',
              sql: "SELECT staff_id FROM expenses WHERE vendor = 'Apex Charter'\nINTERSECT\nSELECT staff_id FROM terminal_logins;",
            },
            {
              label: 'EXCEPT Companion',
              note: 'Use `EXCEPT` instead to find who filed Apex Charter claims WITHOUT ever using a night terminal (Rachel Kim = 7).',
              sql: "SELECT staff_id FROM expenses WHERE vendor = 'Apex Charter'\nEXCEPT\nSELECT staff_id FROM terminal_logins;",
            },
          ],
        },
        {
          id: 'c6-3',
          title: 'Trace the Suspect & Their Manager (Hierarchy Self-JOIN)',
          prompt: 'Self-JOIN `staff e` with `staff m` on `e.manager_id = m.staff_id` for `e.staff_id = 6`. Return `employee_name` and `manager_name`.',
          targetConcepts: ['self_join'],
          checkQuery: 'SELECT e.full_name AS employee_name, m.full_name AS manager_name FROM staff e LEFT JOIN staff m ON e.manager_id = m.staff_id WHERE e.staff_id = 6;',
          keyColumns: ['employee_name', 'manager_name'],
          hints: [
            'Alias `staff` twice: `e` for employee, `m` for manager.',
            'SELECT e.full_name AS employee_name, m.full_name AS manager_name\nFROM staff e\nLEFT JOIN staff m ON e.manager_id = m.staff_id\nWHERE e.staff_id = 6;',
            'SELECT e.full_name AS employee_name, m.full_name AS manager_name\nFROM staff e\nLEFT JOIN staff m ON e.manager_id = m.staff_id\nWHERE e.staff_id = 6;',
          ],
          proComparison: [
            {
              label: 'LEFT Self-JOIN (Best Practice)',
              note: 'Using LEFT JOIN keeps the CEO (NULL manager_id) if you run the query for everyone.',
              sql: 'SELECT e.full_name AS employee_name,\n  COALESCE(m.full_name, \'Board\') AS manager_name\nFROM staff e\nLEFT JOIN staff m ON e.manager_id = m.staff_id;',
            },
          ],
        },
      ],
      accusation: {
        title: 'File Fraud & Oversight Report',
        prompt: 'Who cloned the Apex Charter expenses and accessed the night terminal, and who is their direct manager?',
        fields: [
          {
            key: 'culprit',
            label: 'Primary Suspect',
            placeholder: 'Full name',
            answer: 'Arjun Mehta',
            altAnswers: ['arjun mehta'],
          },
          {
            key: 'manager',
            label: 'Direct Manager',
            placeholder: 'Full name',
            answer: 'Lina Gomez',
            altAnswers: ['lina gomez'],
          },
        ],
        closingNote:
          'Arjun Mehta doubled his Apex Charter claims under Rachel Kim\'s name and signed into night terminal T-09 under Lina Gomez\'s supervision. You now own Tier II relational reasoning!',
      },
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MEDIUM_CASES;
  } else {
    root.CASEFILE_MEDIUM = MEDIUM_CASES;
  }
})(typeof window !== 'undefined' ? window : globalThis);
