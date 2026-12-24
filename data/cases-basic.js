(function (root) {
  const BASIC_CASES = [
    // =========================================================================
    // CF-01: Orientation, SELECT, DISTINCT, WHERE, AND/OR, ORDER BY, LIMIT
    // =========================================================================
    {
      id: 'case-01',
      code: 'CF-01',
      title: 'The Vanished Ledger',
      tier: 'basic',
      difficulty: 1,
      xp: 120,
      estMinutes: 8,
      location: 'Harborview Archive',
      year: '1984',
      tagline: 'Start from zero: survey tables, pick columns, filter clues with WHERE/AND/OR, and sort timestamps to catch a night thief.',
      briefing:
        'At 06:15 AM, Head Archivist Clara Voss found Vault B open and Ledger #44 missing. No glass was broken. Use this gentle starter case to learn how relational tables work: discover what tables exist, list distinct rooms, filter by exact conditions, and trace the staff member who unlocked Vault B.',
      concepts: ['introspect', 'select', 'distinct', 'where', 'order_limit'],
      clauseFlow: ['FROM', 'WHERE', 'SELECT', 'ORDER BY', 'LIMIT'],
      conceptPrimers: [
        {
          title: 'SELECT vs. SELECT *',
          analogy: 'Think of a table like a spreadsheet. `SELECT col1, col2` grabs only the columns you need; `SELECT *` grabs everything.',
          pitfall: 'Forgetting commas between column names causes a syntax error (`SELECT a b` treats `b` as an alias for `a`!).',
          demoLabel: '▶ Demo: Columns & DISTINCT',
          demoSql: 'SELECT DISTINCT department FROM staff ORDER BY department;',
        },
        {
          title: 'AND vs. OR Precedence',
          analogy: '`AND` requires ALL conditions to be true (narrows results). `OR` accepts ANY condition (widens results).',
          pitfall: '`AND` binds tighter than `OR`. Always wrap `OR` choices in parentheses: `WHERE a = 1 AND (b = 2 OR c = 3)`.',
          demoLabel: '▶ Demo: Filter + Sort',
          demoSql: "SELECT staff_id, vault_name, access_time\nFROM vault_logs\nWHERE vault_name = 'Vault B'\nORDER BY access_time DESC;",
        },
      ],
      starterQuery: "-- Step 1: Discover every table inside this database:\nSELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';",
      tablesMeta: {
        staff: { x: 40, y: 40, desc: 'Archive employees and security clearance levels' },
        vault_logs: { x: 340, y: 40, desc: 'Evening door-access log entries' },
        incident_notes: { x: 190, y: 260, desc: 'Security desk shift memos' },
      },
      relations: [
        { from: 'vault_logs.staff_id', to: 'staff.id' },
      ],
      schemaSql: `
        CREATE TABLE staff (
          id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          department TEXT NOT NULL,
          clearance_level INTEGER NOT NULL,
          shift TEXT NOT NULL
        );
        CREATE TABLE vault_logs (
          log_id INTEGER PRIMARY KEY,
          staff_id INTEGER NOT NULL,
          vault_name TEXT NOT NULL,
          access_time TEXT NOT NULL,
          action TEXT NOT NULL,
          FOREIGN KEY (staff_id) REFERENCES staff(id)
        );
        CREATE TABLE incident_notes (
          note_id INTEGER PRIMARY KEY,
          logged_at TEXT NOT NULL,
          author TEXT NOT NULL,
          summary TEXT NOT NULL
        );
      `,
      seedSql: `
        INSERT INTO staff VALUES
          (101, 'Clara Voss', 'Archives', 5, 'day'),
          (102, 'Martin Hale', 'Accounting', 3, 'night'),
          (103, 'Priya Nair', 'Restoration', 2, 'night'),
          (104, 'Thomas Reed', 'Security', 4, 'night'),
          (105, 'Nora Lind', 'Cataloging', 1, 'day'),
          (106, 'Victor Korr', 'Accounting', 4, 'night'),
          (107, 'Elena Cruz', 'Maintenance', 2, 'evening'),
          (108, 'Devon Brooks', 'Archives', 3, 'day'),
          (109, 'Samir Patel', 'Security', 4, 'day'),
          (110, 'Grace Kim', 'Cataloging', 2, 'evening');

        INSERT INTO vault_logs VALUES
          (1, 101, 'Vault A', '1984-11-04 16:40', 'audit'),
          (2, 108, 'Vault B', '1984-11-04 17:12', 'return_file'),
          (3, 107, 'Storage C', '1984-11-04 19:05', 'clean'),
          (4, 103, 'Vault A', '1984-11-04 20:18', 'inspect'),
          (5, 104, 'Storage C', '1984-11-04 21:00', 'patrol'),
          (6, 102, 'Vault A', '1984-11-04 21:45', 'read'),
          (7, 106, 'Vault B', '1984-11-04 22:51', 'checkout'),
          (8, 104, 'Vault A', '1984-11-04 23:15', 'patrol'),
          (9, 103, 'Storage C', '1984-11-04 23:40', 'return_file'),
          (10, 109, 'Vault B', '1984-11-05 06:15', 'inspect'),
          (11, 106, 'Storage C', '1984-11-04 22:10', 'read'),
          (12, 110, 'Vault A', '1984-11-04 18:22', 'catalog');

        INSERT INTO incident_notes VALUES
          (1, '1984-11-04 18:00', 'Clara Voss', 'Ledger #44 sealed inside Vault B before evening shift handoff.'),
          (2, '1984-11-04 23:02', 'Thomas Reed', 'Motion chime briefly triggered near Vault B around 22:50; assumed Accounting audit.'),
          (3, '1984-11-05 06:18', 'Clara Voss', 'Vault B latch undamaged. Ledger #44 missing. Check Vault B checkout logs from 1984-11-04 after 21:00.');
      `,
      checkpoints: [
        {
          id: 'c1-0',
          title: 'Survey Unique Vaults (DISTINCT)',
          prompt: 'Before hunting clues, see what rooms exist! Query `vault_logs` with `DISTINCT` to list every unique `vault_name` sorted alphabetically.',
          targetConcepts: ['select', 'distinct', 'order_limit'],
          starterSkeleton: 'SELECT DISTINCT ___\nFROM vault_logs\nORDER BY ___;',
          commonMistake: 'Without `DISTINCT`, you get 12 duplicate rows instead of the 3 unique rooms.',
          checkQuery: 'SELECT DISTINCT vault_name FROM vault_logs ORDER BY vault_name ASC;',
          keyColumns: ['vault_name'],
          hints: [
            'Place `DISTINCT` right after `SELECT` to collapse duplicate room names.',
            'SELECT DISTINCT vault_name\nFROM vault_logs\nORDER BY vault_name ASC;',
            'SELECT DISTINCT vault_name\nFROM vault_logs\nORDER BY vault_name ASC;',
          ],
          proComparison: [
            {
              label: 'Quick Table Survey',
              note: 'Good analysts run DISTINCT early to discover exact spelling (`Vault B`, not `vault b` or `Vault-B`).',
              sql: 'SELECT DISTINCT vault_name\nFROM vault_logs\nORDER BY vault_name ASC;',
            },
          ],
        },
        {
          id: 'c1-1',
          title: 'Read the Latest Morning Memo',
          prompt: 'Query `incident_notes` to retrieve the `summary` logged at `1984-11-05 06:18` (using either `WHERE` or `ORDER BY logged_at DESC LIMIT 1`).',
          targetConcepts: ['select', 'where'],
          starterSkeleton: "SELECT summary\nFROM incident_notes\nWHERE logged_at = '___';",
          commonMistake: 'Text timestamps must be wrapped in single quotes (`\'1984-11-05 06:18\'`), never double quotes or bare numbers.',
          checkQuery: "SELECT summary FROM incident_notes WHERE logged_at = '1984-11-05 06:18';",
          keyColumns: ['summary'],
          hints: [
            'Filter `incident_notes` with a `WHERE` clause matching the morning timestamp `1984-11-05 06:18`.',
            "SELECT summary\nFROM incident_notes\nWHERE logged_at = '____';",
            "SELECT note_id, logged_at, author, summary\nFROM incident_notes\nWHERE logged_at = '1984-11-05 06:18';",
          ],
          proComparison: [
            {
              label: 'Direct Filter',
              note: 'Clear, explicit column projection with an exact timestamp match.',
              sql: "SELECT logged_at, author, summary\nFROM incident_notes\nWHERE logged_at = '1984-11-05 06:18';",
            },
            {
              label: 'Latest-First Shortcut',
              note: 'Handy when you do not know the exact timestamp of the newest memo.',
              sql: 'SELECT logged_at, author, summary\nFROM incident_notes\nORDER BY logged_at DESC\nLIMIT 1;',
            },
          ],
        },
        {
          id: 'c1-2',
          title: 'Isolate the Vault B Checkout (AND)',
          prompt: 'Find the exact `vault_logs` entry for `Vault B` where `action` is `checkout`. Return its `staff_id` and `access_time`.',
          targetConcepts: ['where'],
          starterSkeleton: "SELECT staff_id, access_time\nFROM vault_logs\nWHERE vault_name = '___'\n  AND action = '___';",
          commonMistake: 'Using `OR` instead of `AND` returns rows from other rooms or actions. Both conditions must hold!',
          checkQuery: "SELECT staff_id, access_time FROM vault_logs WHERE vault_name = 'Vault B' AND action = 'checkout';",
          keyColumns: ['staff_id', 'access_time'],
          hints: [
            'Combine two conditions in `WHERE` using `AND`: `vault_name` and `action`.',
            "SELECT staff_id, access_time\nFROM vault_logs\nWHERE vault_name = 'Vault B'\n  AND action = '____';",
            "SELECT staff_id, access_time\nFROM vault_logs\nWHERE vault_name = 'Vault B'\n  AND action = 'checkout';",
          ],
          proComparison: [
            {
              label: 'Targeted AND Filter',
              note: 'Pinpoints the exact access record with minimal scan output.',
              sql: "SELECT staff_id, access_time\nFROM vault_logs\nWHERE vault_name = 'Vault B'\n  AND action = 'checkout';",
            },
            {
              label: 'Timeline Audit',
              note: 'Also useful to inspect all Vault B traffic sorted chronologically.',
              sql: "SELECT staff_id, access_time, action\nFROM vault_logs\nWHERE vault_name = 'Vault B'\nORDER BY access_time ASC;",
            },
          ],
        },
        {
          id: 'c1-3',
          title: 'Identify the Night Suspect',
          prompt: 'Look up the employee in `staff` matching `id = 106` to retrieve their `full_name` and `department`.',
          targetConcepts: ['select', 'where'],
          starterSkeleton: 'SELECT full_name, department\nFROM staff\nWHERE id = ___;',
          commonMistake: 'Numeric IDs do not need quotes: `id = 106` matches the integer primary key directly.',
          checkQuery: 'SELECT full_name, department FROM staff WHERE id = 106;',
          keyColumns: ['full_name', 'department'],
          hints: [
            'Check the `staff_id` returned in Step 3 (106) and query the `staff` table by `id`.',
            'SELECT full_name, department\nFROM staff\nWHERE id = ___;',
            'SELECT id, full_name, department, clearance_level\nFROM staff\nWHERE id = 106;',
          ],
          proComparison: [
            {
              label: 'Stepwise Lookup',
              note: 'Clean beginner workflow: grab the ID from one query, look it up in the next.',
              sql: 'SELECT full_name, department\nFROM staff\nWHERE id = 106;',
            },
            {
              label: 'Single-Query Preview (JOIN)',
              note: 'Later in CF-05 & Tier II, you will solve Steps 3 & 4 together in one query:',
              sql: "SELECT s.full_name, s.department, v.access_time\nFROM vault_logs v\nJOIN staff s ON s.id = v.staff_id\nWHERE v.vault_name = 'Vault B'\n  AND v.action = 'checkout';",
            },
          ],
        },
      ],
      accusation: {
        title: 'File Archive Warrant',
        prompt: 'Who checked out Ledger #44 from Vault B on the night of November 4?',
        fields: [
          {
            key: 'culprit',
            label: 'Primary Suspect (Full Name)',
            placeholder: 'e.g. Jane Doe',
            answer: 'Victor Korr',
            altAnswers: ['victor korr'],
          },
        ],
        closingNote:
          'Warrant served! Victor Korr used his level-4 Accounting badge at 22:51 to slip Ledger #44 out of Vault B during the security shift change. You now know how to inspect, deduplicate, filter, and sort any SQL table.',
      },
    },

    // =========================================================================
    // CF-02: LIKE (%, _), NOT LIKE, BETWEEN, IN, IS NULL, LOWER/UPPER/SUBSTR
    // =========================================================================
    {
      id: 'case-02',
      code: 'CF-02',
      title: 'The Alibi on Elm Street',
      tier: 'basic',
      difficulty: 1.5,
      xp: 160,
      estMinutes: 10,
      location: 'Elm Street Gallery',
      year: '1986',
      tagline: 'Master fuzzy matching with LIKE (% and _), inclusive BETWEEN ranges, IN lists, missing NULLs, and case-safe LOWER().',
      briefing:
        'Between 21:00 and 23:00 on October 12, someone lifted the Jade Heron from Gallery Wing 2. A valet saw a partial plate starting with "M4" and ending in "9", and badge records show guests with an unclosed (NULL) exit swipe. Filter out false leads—even when city names have messy capitalization.',
      concepts: ['like', 'between_in', 'nulls', 'string_funcs', 'where'],
      clauseFlow: ['FROM', 'WHERE', 'SELECT', 'ORDER BY'],
      conceptPrimers: [
        {
          title: 'Why "= NULL" Always Fails',
          analogy: '`NULL` means "unknown", not empty text or zero. Asking "is unknown equal to unknown?" returns UNKNOWN, so SQL hides the row.',
          pitfall: 'Always write `WHERE exit_time IS NULL` (or `IS NOT NULL`), NEVER `= NULL` or `!= NULL`.',
          demoLabel: '▶ Demo: IS NULL vs = NULL',
          demoSql: 'SELECT guest_id, wing, entry_time, exit_time\nFROM badge_swipes\nWHERE exit_time IS NULL;',
        },
        {
          title: 'LIKE Wildcards: % vs _',
          analogy: '`%` matches ANY number of characters (0, 1, or 100). `_` (underscore) matches EXACTLY ONE character.',
          pitfall: 'Wildcards only work with `LIKE` (or `NOT LIKE`), never with `=`!',
          demoLabel: '▶ Demo: Wildcard Match',
          demoSql: "SELECT full_name, plate_number\nFROM guests\nWHERE plate_number LIKE 'M4%9';",
        },
        {
          title: 'Case-Safe Filtering & SUBSTR',
          analogy: '`=` is case-sensitive: `\'Portside\'` will NOT match `\'portside\'`. Wrapping the column in `LOWER()` normalizes both.',
          pitfall: 'Compare `LOWER(city)` to an all-lowercase literal `\'portside\'`, never `\'Portside\'`!',
          demoLabel: '▶ Demo: Messy Casing',
          demoSql: 'SELECT full_name, city, LOWER(city) AS normalized_city\nFROM guests;',
        },
      ],
      starterQuery: '-- Notice how missing exit times display as NULL:\nSELECT * FROM badge_swipes LIMIT 8;',
      tablesMeta: {
        guests: { x: 40, y: 40, desc: 'Gala guest registry and vehicle plates' },
        badge_swipes: { x: 350, y: 40, desc: 'Door entry and exit timestamps' },
        witness_tips: { x: 190, y: 260, desc: 'Raw tips phoned into the desk' },
      },
      relations: [
        { from: 'badge_swipes.guest_id', to: 'guests.guest_id' },
      ],
      schemaSql: `
        CREATE TABLE guests (
          guest_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          city TEXT NOT NULL,
          plate_number TEXT,
          vip_tier TEXT NOT NULL
        );
        CREATE TABLE badge_swipes (
          swipe_id INTEGER PRIMARY KEY,
          guest_id INTEGER NOT NULL,
          wing TEXT NOT NULL,
          entry_time TEXT NOT NULL,
          exit_time TEXT,
          FOREIGN KEY (guest_id) REFERENCES guests(guest_id)
        );
        CREATE TABLE witness_tips (
          tip_id INTEGER PRIMARY KEY,
          caller TEXT NOT NULL,
          note TEXT NOT NULL
        );
      `,
      seedSql: `
        INSERT INTO guests VALUES
          (201, 'Arthur Pendelton', 'Portside', 'M41-B8', 'Gold'),
          (202, 'Sonia Alvarez', 'Westbrook', 'K92-R4', 'Silver'),
          (203, 'Daniel Cho', 'portside', 'M47-X9', 'Gold'),
          (204, 'Miriam Falk', 'Northgate', 'M47-Q9', 'Silver'),
          (205, 'Leo Grant', 'Portside', 'T18-L2', 'Bronze'),
          (206, 'Hannah Osei', 'portside', NULL, 'Gold'),
          (207, 'Owen Mercer', 'Westbrook', 'M40-K9', 'Bronze'),
          (208, 'Camille Laurent', 'Northgate', 'D55-P1', 'Gold'),
          (209, 'Ravi Verma', 'Portside', 'M49-Z3', 'Silver'),
          (210, 'Tessa Gallagher', 'Westbrook', 'B21-N9', 'Silver');

        INSERT INTO badge_swipes VALUES
          (1, 201, 'Wing 1', '2026-10-12 20:15', '2026-10-12 22:05'),
          (2, 202, 'Wing 2', '2026-10-12 20:30', '2026-10-12 21:20'),
          (3, 203, 'Wing 2', '2026-10-12 21:14', NULL),
          (4, 204, 'Wing 1', '2026-10-12 21:40', '2026-10-12 22:50'),
          (5, 205, 'Wing 3', '2026-10-12 19:55', '2026-10-12 21:05'),
          (6, 206, 'Wing 2', '2026-10-12 21:48', NULL),
          (7, 207, 'Wing 3', '2026-10-12 22:10', '2026-10-12 22:55'),
          (8, 208, 'Wing 1', '2026-10-12 20:05', '2026-10-12 23:10'),
          (9, 209, 'Wing 2', '2026-10-12 21:05', '2026-10-12 21:58'),
          (10, 210, 'Wing 1', '2026-10-12 21:22', '2026-10-12 22:40');

        INSERT INTO witness_tips VALUES
          (1, 'Valet', 'A dark coupe peeled out around 22:50. Plate began with M4 and ended with 9.'),
          (2, 'Docent', 'The thief wore a Gold VIP ribbon and definitely left through Wing 2.'),
          (3, 'Guard', 'Some guests slipped out the side fire door—their badge exit_time stayed NULL.');
      `,
      checkpoints: [
        {
          id: 'c2-1',
          title: 'Find Unclosed Wing 2 Swipes (BETWEEN + IS NULL)',
          prompt: 'Query `badge_swipes` for entries into `Wing 2` between `2026-10-12 21:00` and `2026-10-12 23:00` whose `exit_time` is missing (`NULL`). Return `guest_id` and `entry_time`.',
          targetConcepts: ['between_in', 'nulls'],
          starterSkeleton: "SELECT guest_id, entry_time\nFROM badge_swipes\nWHERE wing = 'Wing 2'\n  AND entry_time BETWEEN '___' AND '___'\n  AND exit_time IS ___;",
          commonMistake: '`exit_time = NULL` returns 0 rows! Always use `IS NULL`.',
          checkQuery: "SELECT guest_id, entry_time FROM badge_swipes WHERE wing = 'Wing 2' AND entry_time BETWEEN '2026-10-12 21:00' AND '2026-10-12 23:00' AND exit_time IS NULL;",
          keyColumns: ['guest_id', 'entry_time'],
          hints: [
            'Remember: never write `exit_time = NULL`. In SQL, missing values are checked with `exit_time IS NULL`.',
            "SELECT guest_id, entry_time\nFROM badge_swipes\nWHERE wing = 'Wing 2'\n  AND entry_time BETWEEN '2026-10-12 21:00' AND '2026-10-12 23:00'\n  AND exit_time IS ____;",
            "SELECT guest_id, entry_time\nFROM badge_swipes\nWHERE wing = 'Wing 2'\n  AND entry_time BETWEEN '2026-10-12 21:00' AND '2026-10-12 23:00'\n  AND exit_time IS NULL;",
          ],
          proComparison: [
            {
              label: 'BETWEEN + IS NULL',
              note: 'Note `BETWEEN` is inclusive on both endpoints.',
              sql: "SELECT guest_id, entry_time\nFROM badge_swipes\nWHERE wing = 'Wing 2'\n  AND entry_time BETWEEN '2026-10-12 21:00' AND '2026-10-12 23:00'\n  AND exit_time IS NULL;",
            },
          ],
        },
        {
          id: 'c2-2',
          title: 'Match the Partial Plate (LIKE)',
          prompt: 'Search `guests` for anyone whose `plate_number` starts with `M4` and ends with `9` using `LIKE`. Return `guest_id`, `full_name`, and `plate_number`.',
          targetConcepts: ['like'],
          starterSkeleton: "SELECT guest_id, full_name, plate_number\nFROM guests\nWHERE plate_number LIKE '___';",
          commonMistake: "Writing `plate_number = 'M4%9'` checks for a literal percent sign instead of acting as a wildcard.",
          checkQuery: "SELECT guest_id, full_name, plate_number FROM guests WHERE plate_number LIKE 'M4%9';",
          keyColumns: ['guest_id', 'full_name', 'plate_number'],
          hints: [
            'Use the `%` wildcard in `LIKE`: it matches zero or more characters in between.',
            "SELECT guest_id, full_name, plate_number\nFROM guests\nWHERE plate_number LIKE 'M4__9'; -- count the exact characters including the dash!",
            "SELECT guest_id, full_name, plate_number\nFROM guests\nWHERE plate_number LIKE 'M4%9';",
          ],
          proComparison: [
            {
              label: 'Flexible Wildcard (%)',
              note: 'Handles variable-length plate formats cleanly.',
              sql: "SELECT guest_id, full_name, plate_number\nFROM guests\nWHERE plate_number LIKE 'M4%9';",
            },
            {
              label: 'Strict Pattern (_)',
              note: 'Since plates are `M4x-xx`, `_` enforces exact character count.',
              sql: "SELECT guest_id, full_name, plate_number\nFROM guests\nWHERE plate_number LIKE 'M4_-_9';",
            },
          ],
        },
        {
          id: 'c2-3',
          title: 'Normalize Messy City Data (LOWER + IN)',
          prompt: 'Notice how `Portside` appears as both `portside` and `Portside`! Find all `Gold` VIP guests from `portside` (case-insensitive) whose `guest_id` is in `(203, 206)`. Return `full_name`, `city`, and `plate_number`.',
          targetConcepts: ['string_funcs', 'between_in'],
          starterSkeleton: "SELECT full_name, city, plate_number\nFROM guests\nWHERE LOWER(city) = '___'\n  AND vip_tier = 'Gold'\n  AND guest_id IN (___, ___);",
          commonMistake: "Writing `city = 'portside'` misses `'Portside'` because `=` is case-sensitive.",
          checkQuery: "SELECT full_name, city, plate_number FROM guests WHERE LOWER(city) = 'portside' AND vip_tier = 'Gold' AND guest_id IN (203, 206);",
          keyColumns: ['full_name', 'city', 'plate_number'],
          hints: [
            'Wrap `city` in `LOWER(city)` so both `Portside` and `portside` match reliably.',
            "SELECT full_name, city, plate_number\nFROM guests\nWHERE LOWER(city) = 'portside'\n  AND vip_tier = 'Gold'\n  AND guest_id IN (203, 206);",
            "SELECT full_name, city, plate_number\nFROM guests\nWHERE LOWER(city) = 'portside'\n  AND vip_tier = 'Gold'\n  AND guest_id IN (203, 206);",
          ],
          proComparison: [
            {
              label: 'Case-Safe Normalization',
              note: 'Always normalize text casing when matching inconsistent user/legacy data.',
              sql: "SELECT full_name, city, plate_number\nFROM guests\nWHERE LOWER(city) = 'portside'\n  AND vip_tier = 'Gold'\n  AND guest_id IN (203, 206);",
            },
          ],
        },
        {
          id: 'c2-4',
          title: 'Slice Plate Prefix (SUBSTR + IS NOT NULL)',
          prompt: 'Verify all **non-null** Gold VIP plates by returning `full_name` and the first 3 characters of `plate_number` using `SUBSTR(plate_number, 1, 3) AS prefix`. Filter to `vip_tier = \'Gold\'` and `plate_number IS NOT NULL`.',
          targetConcepts: ['string_funcs', 'nulls', 'alias_offset'],
          starterSkeleton: "SELECT full_name, SUBSTR(plate_number, 1, 3) AS prefix\nFROM guests\nWHERE vip_tier = 'Gold'\n  AND plate_number IS NOT ___;",
          commonMistake: '`SUBSTR` in SQL is **1-indexed**, not 0-indexed! Starting at 1 grabs the first character.',
          checkQuery: "SELECT full_name, SUBSTR(plate_number, 1, 3) AS prefix FROM guests WHERE vip_tier = 'Gold' AND plate_number IS NOT NULL;",
          keyColumns: ['full_name', 'prefix'],
          hints: [
            'Use `SUBSTR(plate_number, 1, 3)` and exclude missing plates with `plate_number IS NOT NULL`.',
            "SELECT full_name, SUBSTR(plate_number, 1, 3) AS prefix\nFROM guests\nWHERE vip_tier = 'Gold'\n  AND plate_number IS NOT NULL;",
            "SELECT full_name, SUBSTR(plate_number, 1, 3) AS prefix\nFROM guests\nWHERE vip_tier = 'Gold'\n  AND plate_number IS NOT NULL;",
          ],
          proComparison: [
            {
              label: 'Clean Non-Null Slice',
              note: 'Combining `IS NOT NULL` with `SUBSTR` isolates valid codes without NULL clutter.',
              sql: "SELECT full_name, plate_number,\n  SUBSTR(plate_number, 1, 3) AS prefix\nFROM guests\nWHERE vip_tier = 'Gold'\n  AND plate_number IS NOT NULL;",
            },
          ],
        },
      ],
      accusation: {
        title: 'Issue Gallery Arrest Warrant',
        prompt: 'Which Gold-tier guest slipped out of Wing 2 without badging out AND drives a car matching plate M4%9?',
        fields: [
          {
            key: 'culprit',
            label: 'Thief (Full Name)',
            placeholder: 'e.g. Jane Doe',
            answer: 'Daniel Cho',
            altAnswers: ['daniel cho'],
          },
        ],
        closingNote:
          'Daniel Cho slipped out through the Wing 2 fire door (leaving a NULL exit swipe) and his M47-X9 coupe gave him away! Notice how Hannah Osei also had a NULL exit swipe—proving why combining multiple SQL filters catches false leads.',
      },
    },

    // =========================================================================
    // CF-03: Aggregates, COUNT(*) vs COUNT(col), GROUP BY, HAVING, Decimal Math
    // =========================================================================
    {
      id: 'case-03',
      code: 'CF-03',
      title: 'The Night Market Count',
      tier: 'basic',
      difficulty: 2,
      xp: 200,
      estMinutes: 12,
      location: 'Harbor Night Market',
      year: '1987',
      tagline: 'Turn raw rows into insights with COUNT, SUM, AVG, MIN/MAX, GROUP BY, HAVING, and decimal-safe percentages.',
      briefing:
        'Counterfeit bills flooded five market stalls. A rookie detective accused the stall with the highest total fake count—but busy stalls simply handle more traffic. Learn how SQL groups rows, why HAVING differs from WHERE, and how to compute true percentages to unmask the real counterfeiter.',
      concepts: ['aggregates', 'group_having', 'order_limit', 'alias_offset'],
      clauseFlow: ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY', 'LIMIT'],
      conceptPrimers: [
        {
          title: 'WHERE vs. HAVING (The #1 Beginner Mix-Up)',
          analogy: '`WHERE` filters **individual rows** BEFORE grouping. `HAVING` filters **summary groups** AFTER `GROUP BY` runs.',
          pitfall: 'Writing `WHERE COUNT(*) >= 3` always errors! Move aggregate filters into `HAVING COUNT(*) >= 3`.',
          demoLabel: '▶ Demo: GROUP BY + HAVING',
          demoSql: 'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS fakes\nFROM inspections\nGROUP BY stall_id\nHAVING COUNT(*) >= 3;',
        },
        {
          title: 'The Integer Division Trap',
          analogy: 'In SQLite, dividing two integers (`5 / 40`) drops the decimal and gives **`0`**! Multiply by **`100.0`** first.',
          pitfall: '`SUM(fake_bills) / SUM(bills_checked)` returns `0` for every stall. Use `* 100.0` to force decimal math.',
          demoLabel: '▶ Demo: Integer vs Decimal',
          demoSql: 'SELECT 5 / 40 AS int_div, ROUND(5 * 100.0 / 40, 1) AS real_pct;',
        },
      ],
      starterQuery: '-- Survey all market stalls first:\nSELECT * FROM stalls;',
      tablesMeta: {
        stalls: { x: 40, y: 40, desc: 'Vendor stalls operating at the market' },
        inspections: { x: 340, y: 40, desc: 'Cash bag audits per shift' },
      },
      relations: [
        { from: 'inspections.stall_id', to: 'stalls.stall_id' },
      ],
      schemaSql: `
        CREATE TABLE stalls (
          stall_id INTEGER PRIMARY KEY,
          stall_name TEXT NOT NULL,
          owner_name TEXT NOT NULL,
          category TEXT NOT NULL
        );
        CREATE TABLE inspections (
          audit_id INTEGER PRIMARY KEY,
          stall_id INTEGER NOT NULL,
          shift_date TEXT NOT NULL,
          bills_checked INTEGER NOT NULL,
          fake_bills INTEGER NOT NULL,
          FOREIGN KEY (stall_id) REFERENCES stalls(stall_id)
        );
      `,
      seedSql: `
        INSERT INTO stalls VALUES
          (1, 'Lantern Noodles', 'Mei-Ling Wu', 'Food'),
          (2, 'Brass & Compass', 'Gideon Marsh', 'Antiques'),
          (3, 'Red Sail Tea', 'Tariq Hassan', 'Drinks'),
          (4, 'Harbor Vinyl', 'Jules Moreau', 'Music'),
          (5, 'Pier Spice Co.', 'Anita Sharma', 'Goods'),
          (6, 'Kite Alley', 'Kenji Sato', 'Crafts');

        INSERT INTO inspections VALUES
          (1, 1, '1987-08-01', 120, 6),
          (2, 1, '1987-08-02', 110, 5),
          (3, 1, '1987-08-03', 130, 7),
          (4, 1, '1987-08-04', 100, 4),
          (5, 2, '1987-08-01', 35, 5),
          (6, 2, '1987-08-02', 40, 6),
          (7, 2, '1987-08-03', 30, 5),
          (8, 2, '1987-08-04', 45, 5),
          (9, 3, '1987-08-01', 80, 2),
          (10, 3, '1987-08-02', 90, 3),
          (11, 3, '1987-08-03', 85, 2),
          (12, 4, '1987-08-01', 25, 1),
          (13, 4, '1987-08-02', 20, 1),
          (14, 5, '1987-08-01', 60, 2),
          (15, 5, '1987-08-02', 55, 2),
          (16, 5, '1987-08-03', 65, 1),
          (17, 6, '1987-08-01', 10, 3);
      `,
      checkpoints: [
        {
          id: 'c3-0',
          title: 'Overall Market Snapshot (Aggregates)',
          prompt: 'Get the big picture first! Compute total number of audits (`COUNT(*)`), total bills checked (`SUM(bills_checked)`), and total fakes (`SUM(fake_bills)`) across all `inspections`.',
          targetConcepts: ['aggregates'],
          starterSkeleton: 'SELECT COUNT(*) AS audits,\n  SUM(___) AS total_bills,\n  SUM(___) AS total_fakes\nFROM inspections;',
          commonMistake: 'When summarizing the entire table, do NOT add `GROUP BY`—aggregates automatically collapse all rows into 1 summary row.',
          checkQuery: 'SELECT COUNT(*) AS audits, SUM(bills_checked) AS total_bills, SUM(fake_bills) AS total_fakes FROM inspections;',
          keyColumns: ['audits', 'total_bills', 'total_fakes'],
          hints: [
            'Use `COUNT(*)`, `SUM(bills_checked)`, and `SUM(fake_bills)` without `GROUP BY`.',
            'SELECT COUNT(*) AS audits,\n  SUM(bills_checked) AS total_bills,\n  SUM(fake_bills) AS total_fakes\nFROM inspections;',
            'SELECT COUNT(*) AS audits,\n  SUM(bills_checked) AS total_bills,\n  SUM(fake_bills) AS total_fakes\nFROM inspections;',
          ],
          proComparison: [
            {
              label: 'Baseline Sanity Check',
              note: 'Always compute totals first so you know how big the problem is before slicing by group.',
              sql: 'SELECT COUNT(*) AS audits,\n  SUM(bills_checked) AS total_bills,\n  SUM(fake_bills) AS total_fakes,\n  MIN(fake_bills) AS min_fakes,\n  MAX(fake_bills) AS max_fakes\nFROM inspections;',
            },
          ],
        },
        {
          id: 'c3-1',
          title: 'Total Fakes per Stall (Spot the Decoy)',
          prompt: 'Group `inspections` by `stall_id` and compute `COUNT(*) AS audits` and `SUM(fake_bills) AS total_fakes`. Order by `total_fakes DESC LIMIT 1`.',
          targetConcepts: ['aggregates', 'group_having', 'order_limit'],
          starterSkeleton: 'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS total_fakes\nFROM inspections\nGROUP BY ___\nORDER BY ___ DESC\nLIMIT 1;',
          commonMistake: 'Every non-aggregated column in `SELECT` (`stall_id`) should appear in `GROUP BY`.',
          checkQuery: 'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS total_fakes FROM inspections GROUP BY stall_id ORDER BY total_fakes DESC LIMIT 1;',
          keyColumns: ['stall_id', 'total_fakes'],
          hints: [
            'Use `SUM(fake_bills)` and `COUNT(*)` with `GROUP BY stall_id`.',
            'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS total_fakes\nFROM inspections\nGROUP BY stall_id\nORDER BY total_fakes DESC;',
            'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS total_fakes\nFROM inspections\nGROUP BY stall_id\nORDER BY total_fakes DESC\nLIMIT 1;',
          ],
          proComparison: [
            {
              label: 'Volume Trap Check',
              note: 'Stall 1 (Lantern Noodles) has 22 fake bills total—only 1 more than Stall 2—yet processed 3x as much cash!',
              sql: 'SELECT stall_id, COUNT(*) AS audits, SUM(fake_bills) AS total_fakes\nFROM inspections\nGROUP BY stall_id\nORDER BY total_fakes DESC;',
            },
          ],
        },
        {
          id: 'c3-2',
          title: 'Filter Reliable Stalls & Rank Fake Rate (HAVING)',
          prompt: 'Ignore stalls with fewer than 3 audits (`HAVING COUNT(*) >= 3`). Calculate each stall\'s counterfeit percentage as `ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct`. Return the `stall_id` with the highest `fake_pct`.',
          targetConcepts: ['group_having', 'aggregates', 'order_limit'],
          starterSkeleton: 'SELECT stall_id,\n  ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct\nFROM inspections\nGROUP BY stall_id\nHAVING ___ >= 3\nORDER BY fake_pct DESC\nLIMIT 1;',
          commonMistake: 'Using `WHERE COUNT(*) >= 3` throws a SQLite misuse-of-aggregate error. Use `HAVING`!',
          checkQuery: 'SELECT stall_id, ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct FROM inspections GROUP BY stall_id HAVING COUNT(*) >= 3 ORDER BY fake_pct DESC LIMIT 1;',
          keyColumns: ['stall_id', 'fake_pct'],
          hints: [
            'Multiply by `100.0` (not `100`) so SQLite uses decimal division instead of integer truncation.',
            'SELECT stall_id,\n  ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct\nFROM inspections\nGROUP BY stall_id\nHAVING COUNT(*) >= 3\nORDER BY fake_pct DESC;',
            'SELECT stall_id,\n  ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct\nFROM inspections\nGROUP BY stall_id\nHAVING COUNT(*) >= 3\nORDER BY fake_pct DESC\nLIMIT 1;',
          ],
          proComparison: [
            {
              label: 'Weighted Ratio (Correct)',
              note: 'Always divide `SUM(numerator) / SUM(denominator)` rather than averaging daily percentages.',
              sql: 'SELECT stall_id,\n  ROUND(SUM(fake_bills) * 100.0 / SUM(bills_checked), 1) AS fake_pct\nFROM inspections\nGROUP BY stall_id\nHAVING COUNT(*) >= 3\nORDER BY fake_pct DESC;',
            },
          ],
        },
        {
          id: 'c3-3',
          title: 'Unmask the Owner',
          prompt: 'Look up the `stall_name` and `owner_name` in `stalls` for the true counterfeit leader (Stall 2).',
          targetConcepts: ['select', 'where'],
          starterSkeleton: 'SELECT stall_name, owner_name\nFROM stalls\nWHERE stall_id = ___;',
          commonMistake: 'Double-check you query `stalls`, not `inspections`—the owner name lives in `stalls`.',
          checkQuery: 'SELECT stall_name, owner_name FROM stalls WHERE stall_id = 2;',
          keyColumns: ['stall_name', 'owner_name'],
          hints: [
            'Query `stalls` where `stall_id = 2`.',
            'SELECT stall_name, owner_name\nFROM stalls\nWHERE stall_id = 2;',
            'SELECT stall_id, stall_name, owner_name, category\nFROM stalls\nWHERE stall_id = 2;',
          ],
          proComparison: [
            {
              label: 'Direct Lookup',
              note: 'Clean resolution of Stall 2.',
              sql: 'SELECT stall_name, owner_name\nFROM stalls\nWHERE stall_id = 2;',
            },
            {
              label: 'Full Analytical Summary (Tier II Preview)',
              note: 'Combine JOIN + GROUP BY + HAVING in one clean forensic report:',
              sql: 'SELECT s.stall_name, s.owner_name,\n  SUM(i.fake_bills) AS fakes,\n  ROUND(SUM(i.fake_bills) * 100.0 / SUM(i.bills_checked), 1) AS fake_pct\nFROM inspections i\nJOIN stalls s ON s.stall_id = i.stall_id\nGROUP BY s.stall_id, s.stall_name, s.owner_name\nHAVING COUNT(*) >= 3\nORDER BY fake_pct DESC;',
            },
          ],
        },
      ],
      accusation: {
        title: 'Seize Counterfeit Operation',
        prompt: 'Who owns the Night Market stall running the highest counterfeit bill rate (with at least 3 audits)?',
        fields: [
          {
            key: 'culprit',
            label: 'Stall Owner (Full Name)',
            placeholder: 'e.g. Jane Doe',
            answer: 'Gideon Marsh',
            altAnswers: ['gideon marsh'],
          },
        ],
        closingNote:
          'You dodged the volume decoy! Lantern Noodles had 22 fakes (4.8%), and Kite Alley had only 1 tiny audit (30% noise)—but Brass & Compass averaged a massive 14.0% counterfeit rate across 4 separate audits.',
      },
    },

    // =========================================================================
    // CF-04: NEW! Messy Data Cleanup, TRIM/REPLACE/LENGTH, OFFSET, COALESCE, CASE
    // =========================================================================
    {
      id: 'case-b4',
      code: 'CF-04',
      title: 'The Metro Dispatch Files',
      tier: 'basic',
      difficulty: 2,
      xp: 220,
      estMinutes: 12,
      location: 'City Transit Control',
      year: '1988',
      tagline: 'Real data is messy! Scrub extra spaces, standardize route codes, paginate with OFFSET, fill NULLs with COALESCE, and label severity with CASE WHEN.',
      briefing:
        'Overnight bus dispatch logs came in from four aging terminals—full of extra leading spaces, dashes inside route codes, missing delay notes, and a negative sensor glitch. Clean the data with TRIM, REPLACE, LENGTH, COALESCE, and simple CASE WHEN labels to expose which route suffered real sabotage.',
      concepts: ['text_cleanup', 'alias_offset', 'coalesce', 'case_when', 'where'],
      clauseFlow: ['FROM', 'WHERE', 'SELECT', 'ORDER BY', 'LIMIT'],
      conceptPrimers: [
        {
          title: 'TRIM() & REPLACE() for Dirty Strings',
          analogy: 'Think of `TRIM()` as shaving off invisible leading/trailing spaces, and `REPLACE()` as Find-and-Replace inside a column.',
          pitfall: "`'  R-12 '` will NOT equal `'R-12'` unless you wrap the column with `TRIM()` first!",
          demoLabel: '▶ Demo: Dirty vs Clean Codes',
          demoSql: "SELECT route_code AS raw_code,\n  LENGTH(route_code) AS raw_len,\n  REPLACE(TRIM(UPPER(route_code)), '-', '') AS clean_code\nFROM bus_logs;",
        },
        {
          title: 'COALESCE() & Simple CASE Labels',
          analogy: '`COALESCE(note, \'None\')` fills blank NULL cells with readable text. `CASE WHEN ... THEN ... ELSE ... END` works like an Excel `IF()` formula.',
          pitfall: 'Every `CASE` expression must close with the keyword `END`!',
          demoLabel: '▶ Demo: Severity Tagging',
          demoSql: "SELECT log_id, delay_min,\n  COALESCE(reason, 'Unreported') AS safe_reason,\n  CASE WHEN delay_min >= 20 THEN 'Critical' ELSE 'Routine' END AS severity\nFROM bus_logs\nWHERE delay_min > 0;",
        },
      ],
      starterQuery: '-- Look closely at the spacing and dashes in route_code:\nSELECT * FROM bus_logs LIMIT 8;',
      tablesMeta: {
        bus_logs: { x: 60, y: 40, desc: 'Raw overnight dispatch logs with messy formatting' },
        routes: { x: 360, y: 40, desc: 'Official bus route directory and night supervisors' },
      },
      relations: [],
      schemaSql: `
        CREATE TABLE bus_logs (
          log_id INTEGER PRIMARY KEY,
          route_code TEXT NOT NULL,
          delay_min INTEGER NOT NULL,
          reason TEXT,
          terminal TEXT NOT NULL
        );
        CREATE TABLE routes (
          clean_code TEXT PRIMARY KEY,
          route_name TEXT NOT NULL,
          supervisor TEXT NOT NULL
        );
      `,
      seedSql: `
        INSERT INTO bus_logs VALUES
          (1, '  r-12 ', 6, 'Rain', 'North'),
          (2, 'R12', 4, 'Traffic', 'North'),
          (3, 'R-44', 28, NULL, 'Harbor'),
          (4, ' r44  ', 31, 'Signal cut', 'Harbor'),
          (5, 'R-44', 24, NULL, 'Harbor'),
          (6, 'r-07', 9, 'Detour', 'West'),
          (7, ' R-07', 11, NULL, 'West'),
          (8, 'R-12', -5, 'Sensor reset', 'North'),
          (9, 'R-19', 15, 'Flat tire', 'East'),
          (10, 'R-44', 35, 'Brake lock', 'Harbor');

        INSERT INTO routes VALUES
          ('R12', 'Riverfront Express', 'Nadia Okafor'),
          ('R44', 'Harbor Dock Loop', 'Victor Halvorsen'),
          ('R07', 'Westside Local', 'Tomas Rivera'),
          ('R19', 'Eastgate Shuttle', 'Mei Lin');
      `,
      checkpoints: [
        {
          id: 'c4b-1',
          title: 'Clean Messy Route Codes (TRIM + REPLACE + UPPER)',
          prompt: 'Normalize `route_code` by chaining `REPLACE(TRIM(UPPER(route_code)), \'-\', \'\') AS clean_code`. Filter out invalid sensor glitches (`delay_min > 0`) and return the **unique** `clean_code` values ordered alphabetically.',
          targetConcepts: ['text_cleanup', 'string_funcs', 'distinct'],
          starterSkeleton: "SELECT DISTINCT REPLACE(TRIM(UPPER(___)), '-', '') AS clean_code\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY clean_code;",
          commonMistake: 'Order matters: `TRIM` strips spaces, `UPPER` fixes lowercase `r`, and `REPLACE(..., \'-\', \'\')` removes hyphens.',
          checkQuery: "SELECT DISTINCT REPLACE(TRIM(UPPER(route_code)), '-', '') AS clean_code FROM bus_logs WHERE delay_min > 0 ORDER BY clean_code;",
          keyColumns: ['clean_code'],
          hints: [
            "Wrap `route_code` inside `REPLACE(TRIM(UPPER(route_code)), '-', '')` and add `DISTINCT`.",
            "SELECT DISTINCT REPLACE(TRIM(UPPER(route_code)), '-', '') AS clean_code\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY clean_code;",
            "SELECT DISTINCT REPLACE(TRIM(UPPER(route_code)), '-', '') AS clean_code\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY clean_code;",
          ],
          proComparison: [
            {
              label: 'Chained Normalization Pipeline',
              note: 'Turns `\'  r-12 \'`, `\'R12\'`, and `\'R-12\'` into one consistent key: `R12`!',
              sql: "SELECT DISTINCT REPLACE(TRIM(UPPER(route_code)), '-', '') AS clean_code\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY clean_code;",
            },
          ],
        },
        {
          id: 'c4b-2',
          title: 'Skip the Top Delay (ORDER BY + LIMIT + OFFSET)',
          prompt: 'Sometimes the #1 record is already known. List valid delays (`delay_min > 0`) sorted by `delay_min DESC`, and use `LIMIT 2 OFFSET 1` to grab the **2nd and 3rd largest** delays (`log_id`, `delay_min`).',
          targetConcepts: ['order_limit', 'alias_offset'],
          starterSkeleton: 'SELECT log_id, delay_min\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY delay_min DESC\nLIMIT ___ OFFSET ___;',
          commonMistake: '`OFFSET 1` skips the FIRST row (index 0). Without `ORDER BY`, which rows get skipped is unpredictable!',
          checkQuery: 'SELECT log_id, delay_min FROM bus_logs WHERE delay_min > 0 ORDER BY delay_min DESC LIMIT 2 OFFSET 1;',
          keyColumns: ['log_id', 'delay_min'],
          hints: [
            'Use `ORDER BY delay_min DESC LIMIT 2 OFFSET 1` to skip the top row (35 min) and return the next two (31 and 28).',
            'SELECT log_id, delay_min\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY delay_min DESC\nLIMIT 2 OFFSET 1;',
            'SELECT log_id, delay_min\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY delay_min DESC\nLIMIT 2 OFFSET 1;',
          ],
          proComparison: [
            {
              label: 'Deterministic Pagination',
              note: 'Always pair `LIMIT/OFFSET` with `ORDER BY` (and a tie-breaker ID in production).',
              sql: 'SELECT log_id, delay_min\nFROM bus_logs\nWHERE delay_min > 0\nORDER BY delay_min DESC, log_id ASC\nLIMIT 2 OFFSET 1;',
            },
          ],
        },
        {
          id: 'c4b-3',
          title: 'Label Critical Delays (CASE WHEN + COALESCE)',
          prompt: 'For rows with `delay_min >= 20`, return `log_id`, `COALESCE(reason, \'Unreported\') AS clean_reason`, and a `CASE WHEN delay_min >= 30 THEN \'Severe\' ELSE \'High\' END AS severity` column.',
          targetConcepts: ['case_when', 'coalesce'],
          starterSkeleton: "SELECT log_id,\n  COALESCE(reason, 'Unreported') AS clean_reason,\n  CASE WHEN delay_min >= 30 THEN 'Severe' ELSE 'High' END AS severity\nFROM bus_logs\nWHERE delay_min >= ___;",
          commonMistake: 'Don’t forget the closing `END` keyword on `CASE WHEN ... THEN ... ELSE ... END`!',
          checkQuery: "SELECT log_id, COALESCE(reason, 'Unreported') AS clean_reason, CASE WHEN delay_min >= 30 THEN 'Severe' ELSE 'High' END AS severity FROM bus_logs WHERE delay_min >= 20;",
          keyColumns: ['log_id', 'clean_reason', 'severity'],
          hints: [
            'Filter `WHERE delay_min >= 20` and use `COALESCE` to replace `NULL` reasons with `Unreported`.',
            "SELECT log_id,\n  COALESCE(reason, 'Unreported') AS clean_reason,\n  CASE WHEN delay_min >= 30 THEN 'Severe' ELSE 'High' END AS severity\nFROM bus_logs\nWHERE delay_min >= 20;",
            "SELECT log_id,\n  COALESCE(reason, 'Unreported') AS clean_reason,\n  CASE WHEN delay_min >= 30 THEN 'Severe' ELSE 'High' END AS severity\nFROM bus_logs\nWHERE delay_min >= 20;",
          ],
          proComparison: [
            {
              label: 'Clean Triage Report',
              note: 'Every critical delay (logs 3, 4, 5, 10) belongs to the exact same route: R44!',
              sql: "SELECT log_id, terminal, delay_min,\n  COALESCE(reason, 'Unreported') AS clean_reason,\n  CASE WHEN delay_min >= 30 THEN 'Severe' ELSE 'High' END AS severity\nFROM bus_logs\nWHERE delay_min >= 20\nORDER BY delay_min DESC;",
            },
          ],
        },
        {
          id: 'c4b-4',
          title: 'Find the Route Supervisor',
          prompt: 'Look up `R44` inside the clean `routes` table to retrieve its `route_name` and `supervisor`.',
          targetConcepts: ['select', 'where'],
          starterSkeleton: "SELECT route_name, supervisor\nFROM routes\nWHERE clean_code = '___';",
          commonMistake: 'Notice `routes` uses clean codes without dashes (`R44`, not `R-44`).',
          checkQuery: "SELECT route_name, supervisor FROM routes WHERE clean_code = 'R44';",
          keyColumns: ['route_name', 'supervisor'],
          hints: [
            "Filter `routes` where `clean_code = 'R44'`.",
            "SELECT route_name, supervisor\nFROM routes\nWHERE clean_code = 'R44';",
            "SELECT clean_code, route_name, supervisor\nFROM routes\nWHERE clean_code = 'R44';",
          ],
          proComparison: [
            {
              label: 'Direct Lookup',
              note: 'Cleaning `bus_logs` made matching against `routes.clean_code` trivial!',
              sql: "SELECT route_name, supervisor\nFROM routes\nWHERE clean_code = 'R44';",
            },
          ],
        },
      ],
      accusation: {
        title: 'Flag Sabotaged Bus Route',
        prompt: 'Enter the cleaned route code that suffered all 4 critical delays (≥20 min) and its night supervisor.',
        fields: [
          {
            key: 'route',
            label: 'Cleaned Route Code',
            placeholder: 'e.g. R12',
            answer: 'R44',
            altAnswers: ['r44'],
          },
          {
            key: 'supervisor',
            label: 'Night Supervisor',
            placeholder: 'Full name',
            answer: 'Victor Halvorsen',
            altAnswers: ['victor halvorsen'],
          },
        ],
        closingNote:
          'Sabotage confirmed on R44 (Harbor Dock Loop), supervised by Victor Halvorsen! You just mastered real-world string cleanup (`TRIM`, `REPLACE`, `UPPER`), pagination (`OFFSET`), `COALESCE`, and `CASE WHEN` triage—skills analysts use every single day.',
      },
    },

    // =========================================================================
    // CF-05: NEW! Basic Capstone — Putting It All Together + Your First Gentle JOIN
    // =========================================================================
    {
      id: 'case-b5',
      code: 'CF-05',
      title: 'The Bookshop Inventory Twist',
      tier: 'basic',
      difficulty: 2,
      xp: 240,
      estMinutes: 14,
      location: 'Harbor Books',
      year: '1989',
      tagline: 'Basic Tier Capstone: combine filtering, NULLs, grouping, and take your very first gentle step into joining two tables.',
      briefing:
        'A rare 1922 first-edition vanished from Harbor Books. Check overdue loan logs (`returned_at IS NULL`), count which member holds the most unreturned books with `GROUP BY` + `HAVING`, and write your **very first 2-table `JOIN`** to reveal the borrower\'s name and phone number—bridging smoothly into Tier II!',
      concepts: ['select', 'where', 'nulls', 'group_having', 'inner_join'],
      clauseFlow: ['FROM', 'JOIN', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT', 'ORDER BY'],
      conceptPrimers: [
        {
          title: 'Your First JOIN (Two Tables, One Key)',
          analogy: 'Imagine `loans` stores only `member_id` (a number), while `members` stores `full_name` next to that same ID. `JOIN` staples matching rows side-by-side.',
          pitfall: 'Always specify `ON loans.member_id = members.member_id` so SQL knows *how* the two tables line up!',
          demoLabel: '▶ Demo: Your First JOIN',
          demoSql: 'SELECT m.full_name, l.book_title, l.due_date\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nLIMIT 6;',
        },
        {
          title: 'Combining Everything From Basic',
          analogy: 'Read SQL in execution order: start with `FROM/JOIN`, keep matching rows with `WHERE`, bundle with `GROUP BY/HAVING`, pick columns with `SELECT`, and sort with `ORDER BY`.',
          pitfall: 'If both tables have a column called `member_id`, prefix it with the alias (`m.member_id`, not bare `member_id`) to avoid ambiguity errors.',
          demoLabel: '▶ Demo: Full Basic Pipeline',
          demoSql: 'SELECT m.full_name, COUNT(*) AS active_loans\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.returned_at IS NULL\nGROUP BY m.member_id, m.full_name\nORDER BY active_loans DESC;',
        },
      ],
      starterQuery: '-- Peek at the loans table and find books with returned_at IS NULL:\nSELECT * FROM loans LIMIT 8;',
      tablesMeta: {
        members: { x: 40, y: 40, desc: 'Registered bookshop reading-room members' },
        loans: { x: 340, y: 40, desc: 'Checkout slips and return dates (NULL if still out)' },
      },
      relations: [
        { from: 'loans.member_id', to: 'members.member_id' },
      ],
      schemaSql: `
        CREATE TABLE members (
          member_id INTEGER PRIMARY KEY,
          full_name TEXT NOT NULL,
          card_tier TEXT NOT NULL,
          phone TEXT NOT NULL
        );
        CREATE TABLE loans (
          loan_id INTEGER PRIMARY KEY,
          member_id INTEGER NOT NULL,
          book_title TEXT NOT NULL,
          category TEXT NOT NULL,
          borrowed_at TEXT NOT NULL,
          due_date TEXT NOT NULL,
          returned_at TEXT,
          FOREIGN KEY (member_id) REFERENCES members(member_id)
        );
      `,
      seedSql: `
        INSERT INTO members VALUES
          (1, 'Clara Bennett', 'Gold', '555-0101'),
          (2, 'Julian Morales', 'Standard', '555-0134'),
          (3, 'Evelyn Sato', 'Gold', '555-0178'),
          (4, 'Arthur Klein', 'Standard', '555-0199'),
          (5, 'Priya Menon', 'Gold', '555-0155');

        INSERT INTO loans VALUES
          (1, 1, 'Maritime Maps', 'History', '1989-02-01', '1989-02-15', '1989-02-14'),
          (2, 2, 'Harbor Tales', 'Fiction', '1989-02-03', '1989-02-17', NULL),
          (3, 3, 'First-Edition Atlas', 'Rare', '1989-02-05', '1989-02-19', NULL),
          (4, 3, 'Old Brass Clocks', 'Rare', '1989-02-06', '1989-02-20', NULL),
          (5, 3, 'Signal Codes 1922', 'Rare', '1989-02-07', '1989-02-21', NULL),
          (6, 4, 'Modern Poetry', 'Fiction', '1989-02-08', '1989-02-22', '1989-02-20'),
          (7, 5, 'Botanical Folio', 'Rare', '1989-02-09', '1989-02-23', '1989-02-22'),
          (8, 2, 'Sea Shanties', 'History', '1989-02-10', '1989-02-24', '1989-02-21'),
          (9, 1, 'Classic Recipes', 'Living', '1989-02-11', '1989-02-25', NULL);
      `,
      checkpoints: [
        {
          id: 'c5b-1',
          title: 'Isolate Unreturned Rare Books (WHERE + IS NULL)',
          prompt: 'Find every loan where `category = \'Rare\'` AND `returned_at IS NULL`. Return `loan_id`, `member_id`, and `book_title`.',
          targetConcepts: ['where', 'nulls'],
          starterSkeleton: "SELECT loan_id, member_id, book_title\nFROM loans\nWHERE category = '___'\n  AND returned_at IS ___;",
          commonMistake: 'Remember to pair `AND` with `IS NULL` (not `= NULL`!).',
          checkQuery: "SELECT loan_id, member_id, book_title FROM loans WHERE category = 'Rare' AND returned_at IS NULL;",
          keyColumns: ['loan_id', 'member_id', 'book_title'],
          hints: [
            "Filter `loans` by `category = 'Rare'` and `returned_at IS NULL`.",
            "SELECT loan_id, member_id, book_title\nFROM loans\nWHERE category = 'Rare'\n  AND returned_at IS NULL;",
            "SELECT loan_id, member_id, book_title\nFROM loans\nWHERE category = 'Rare'\n  AND returned_at IS NULL;",
          ],
          proComparison: [
            {
              label: 'Targeted Unreturned Filter',
              note: 'Three rare volumes are still missing from the shelf—all pointing to the same member!',
              sql: "SELECT loan_id, member_id, book_title, due_date\nFROM loans\nWHERE category = 'Rare'\n  AND returned_at IS NULL\nORDER BY due_date ASC;",
            },
          ],
        },
        {
          id: 'c5b-2',
          title: 'Count Missing Books per Member (GROUP BY + HAVING)',
          prompt: 'Group unreturned loans (`returned_at IS NULL`) by `member_id` and keep only members holding **2 or more** unreturned books (`HAVING COUNT(*) >= 2`). Return `member_id` and `unreturned_count`.',
          targetConcepts: ['where', 'nulls', 'group_having', 'aggregates'],
          starterSkeleton: 'SELECT member_id, COUNT(*) AS unreturned_count\nFROM loans\nWHERE returned_at IS ___\nGROUP BY ___\nHAVING COUNT(*) >= ___;',
          commonMistake: '`WHERE` filters to unreturned rows first; `HAVING` filters out members with only 1 unreturned book afterward.',
          checkQuery: 'SELECT member_id, COUNT(*) AS unreturned_count FROM loans WHERE returned_at IS NULL GROUP BY member_id HAVING COUNT(*) >= 2;',
          keyColumns: ['member_id', 'unreturned_count'],
          hints: [
            'Filter `WHERE returned_at IS NULL` BEFORE `GROUP BY member_id`, then add `HAVING COUNT(*) >= 2`.',
            'SELECT member_id, COUNT(*) AS unreturned_count\nFROM loans\nWHERE returned_at IS NULL\nGROUP BY member_id\nHAVING COUNT(*) >= 2;',
            'SELECT member_id, COUNT(*) AS unreturned_count\nFROM loans\nWHERE returned_at IS NULL\nGROUP BY member_id\nHAVING COUNT(*) >= 2;',
          ],
          proComparison: [
            {
              label: 'WHERE + GROUP BY + HAVING Trio',
              note: 'The classic analytical combo: filter rows → group → filter groups.',
              sql: 'SELECT member_id, COUNT(*) AS unreturned_count\nFROM loans\nWHERE returned_at IS NULL\nGROUP BY member_id\nHAVING COUNT(*) >= 2;',
            },
          ],
        },
        {
          id: 'c5b-3',
          title: 'Your First 2-Table JOIN (Borrower Contact)',
          prompt: 'Join `loans l` to `members m` on `l.member_id = m.member_id` where `l.returned_at IS NULL` and `l.book_title LIKE \'%1922%\'`. Return `m.full_name`, `m.phone`, and `l.book_title`.',
          targetConcepts: ['inner_join', 'like', 'nulls'],
          starterSkeleton: "SELECT m.full_name, m.phone, l.book_title\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.returned_at IS NULL\n  AND l.book_title LIKE '___';",
          commonMistake: 'When joining tables, prefix shared column names (`l.member_id`, `m.member_id`) with aliases.',
          checkQuery: "SELECT m.full_name, m.phone, l.book_title FROM loans l JOIN members m ON m.member_id = l.member_id WHERE l.returned_at IS NULL AND l.book_title LIKE '%1922%';",
          keyColumns: ['full_name', 'phone', 'book_title'],
          hints: [
            "Match `m.member_id = l.member_id` inside `ON`, and filter `l.book_title LIKE '%1922%'`.",
            "SELECT m.full_name, m.phone, l.book_title\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.returned_at IS NULL\n  AND l.book_title LIKE '%1922%';",
            "SELECT m.full_name, m.phone, l.book_title\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.returned_at IS NULL\n  AND l.book_title LIKE '%1922%';",
          ],
          proComparison: [
            {
              label: 'Bridge to Tier II!',
              note: 'Congrats—you just wrote a clean aliased INNER JOIN combining NULL handling and LIKE wildcards!',
              sql: "SELECT m.full_name, m.phone, l.book_title, l.due_date\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.returned_at IS NULL\n  AND l.book_title LIKE '%1922%';",
            },
          ],
        },
        {
          id: 'c5b-4',
          title: 'Full Suspect Summary (Capstone Query)',
          prompt: 'Write one clean query joining `loans` and `members` to return `m.full_name`, `m.card_tier`, and `COUNT(*) AS missing_rare` for unreturned `Rare` books (`HAVING COUNT(*) >= 2`).',
          targetConcepts: ['inner_join', 'where', 'nulls', 'group_having', 'aggregates'],
          starterSkeleton: "SELECT m.full_name, m.card_tier, COUNT(*) AS missing_rare\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.category = 'Rare' AND l.returned_at IS NULL\nGROUP BY ___, ___, ___\nHAVING COUNT(*) >= ___;",
          commonMistake: 'Include `m.member_id, m.full_name, m.card_tier` in `GROUP BY` so two people with the same name never merge.',
          checkQuery: "SELECT m.full_name, m.card_tier, COUNT(*) AS missing_rare FROM loans l JOIN members m ON m.member_id = l.member_id WHERE l.category = 'Rare' AND l.returned_at IS NULL GROUP BY m.member_id, m.full_name, m.card_tier HAVING COUNT(*) >= 2;",
          keyColumns: ['full_name', 'card_tier', 'missing_rare'],
          hints: [
            'Combine `JOIN` + `WHERE` + `GROUP BY` + `HAVING` in the exact SQL order shown in the Clause Flow strip above!',
            "SELECT m.full_name, m.card_tier, COUNT(*) AS missing_rare\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.category = 'Rare'\n  AND l.returned_at IS NULL\nGROUP BY m.member_id, m.full_name, m.card_tier\nHAVING COUNT(*) >= 2;",
            "SELECT m.full_name, m.card_tier, COUNT(*) AS missing_rare\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.category = 'Rare'\n  AND l.returned_at IS NULL\nGROUP BY m.member_id, m.full_name, m.card_tier\nHAVING COUNT(*) >= 2;",
          ],
          proComparison: [
            {
              label: 'Complete Analytical Query',
              note: 'You just stacked every single Basic skill plus a JOIN into one production-grade query. Ready for Tier II!',
              sql: "SELECT m.full_name, m.card_tier, m.phone,\n  COUNT(*) AS missing_rare\nFROM loans l\nJOIN members m ON m.member_id = l.member_id\nWHERE l.category = 'Rare'\n  AND l.returned_at IS NULL\nGROUP BY m.member_id, m.full_name, m.card_tier, m.phone\nHAVING COUNT(*) >= 2;",
            },
          ],
        },
      ],
      accusation: {
        title: 'Recover Missing 1922 Editions',
        prompt: 'Which bookshop member is holding all 3 unreturned Rare editions (including Signal Codes 1922), and what is their phone number?',
        fields: [
          {
            key: 'culprit',
            label: 'Member Name',
            placeholder: 'Full name',
            answer: 'Evelyn Sato',
            altAnswers: ['evelyn sato'],
          },
          {
            key: 'phone',
            label: 'Phone Number',
            placeholder: 'e.g. 555-0100',
            answer: '555-0178',
            altAnswers: ['5550178'],
          },
        ],
        closingNote:
          'TIER I COMPLETE! Evelyn Sato held 3 unreturned Rare editions including Signal Codes 1922 (555-0178). You now command filtering, wildcards, NULL safety, grouping, messy data cleanup, CASE/COALESCE, AND your first JOIN—everything you need to breeze through Tier II!',
      },
    },
  ];

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BASIC_CASES;
  } else {
    root.CASEFILE_BASIC = BASIC_CASES;
  }
})(typeof window !== 'undefined' ? window : globalThis);
