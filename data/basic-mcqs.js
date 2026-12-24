(function (root) {
  const MCQ_PACKS = [
  {
    "caseId": "case-01",
    "caseCode": "CF-01",
    "title": "The Vanished Ledger",
    "focus": "SELECT, DISTINCT, WHERE, AND/OR, ORDER BY, LIMIT & Schema",
    "questions": [
      {
        "id": "m1-1",
        "subtopic": "Execution Order",
        "difficulty": "medium",
        "question": "Which order represents the logical execution order of clauses in a SQL query?",
        "options": [
          "WHERE → FROM → SELECT → GROUP BY → HAVING → LIMIT",
          "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT",
          "FROM → SELECT → WHERE → GROUP BY → ORDER BY → LIMIT",
          "SELECT → FROM → WHERE → ORDER BY → LIMIT"
        ],
        "answerIndex": 1,
        "explanation": "Even though you write SELECT first, the engine logically processes FROM (and JOIN) first, filters with WHERE, groups with GROUP BY/HAVING, computes SELECT, then sorts (ORDER BY) and caps rows (LIMIT)."
      },
      {
        "id": "m1-2",
        "subtopic": "Execution Order",
        "difficulty": "tricky",
        "question": "Why does `SELECT price * 2 AS doubled FROM items WHERE doubled > 10;` usually fail in standard SQL?",
        "options": [
          "WHERE runs logically BEFORE SELECT, so the alias `doubled` does not exist yet",
          "Numeric comparisons must use `HAVING` instead of `WHERE`",
          "Aliases cannot contain arithmetic expressions",
          "The `AS` keyword is only allowed inside `ORDER BY`"
        ],
        "answerIndex": 0,
        "explanation": "Because WHERE executes before SELECT, column aliases created in SELECT aren’t visible in WHERE. Repeat the expression (`WHERE price * 2 > 10`) or wrap it in a CTE/subquery."
      },
      {
        "id": "m1-3",
        "subtopic": "AND / OR Precedence",
        "difficulty": "tricky",
        "question": "How does SQL evaluate `WHERE dept = 'Accounting' OR dept = 'Archives' AND clearance >= 4` without parentheses?",
        "options": [
          "Left-to-right: `(dept = 'Accounting' OR dept = 'Archives') AND clearance >= 4`",
          "Syntax error—parentheses are mandatory whenever mixing AND and OR",
          "OR always binds tighter than AND",
          "AND binds tighter than OR: `dept = 'Accounting' OR (dept = 'Archives' AND clearance >= 4)`"
        ],
        "answerIndex": 3,
        "explanation": "In standard SQL, AND has higher precedence than OR. Without parentheses, every Accounting employee passes regardless of clearance level! Always group OR conditions explicitly."
      },
      {
        "id": "m1-4",
        "subtopic": "AND / OR Precedence",
        "difficulty": "tricky",
        "question": "In standard SQL three-valued logic, what does `TRUE OR UNKNOWN AND FALSE` evaluate to?",
        "options": [
          "FALSE",
          "NULL Error",
          "TRUE",
          "UNKNOWN"
        ],
        "answerIndex": 2,
        "explanation": "AND evaluates first: `UNKNOWN AND FALSE` is `FALSE` (anything AND FALSE is FALSE). Then `TRUE OR FALSE` evaluates to `TRUE`."
      },
      {
        "id": "m1-5",
        "subtopic": "DISTINCT",
        "difficulty": "easy",
        "question": "What does `SELECT DISTINCT dept, shift FROM staff;` return?",
        "options": [
          "A syntax error because DISTINCT only accepts one column",
          "Every unique combination (pair) of `(dept, shift)`",
          "Only rows with a unique `dept`, picking the first `shift`",
          "Rows sorted alphabetically by `dept` and `shift`"
        ],
        "answerIndex": 1,
        "explanation": "DISTINCT applies to the ENTIRE row of selected columns—it deduplicates `(dept, shift)` pairs, not `dept` alone."
      },
      {
        "id": "m1-6",
        "subtopic": "DISTINCT",
        "difficulty": "tricky",
        "question": "A column `notes` contains values: `('OK', NULL, 'OK', NULL, 'Alert')`. How many rows does `SELECT DISTINCT notes FROM t;` return?",
        "options": [
          "3 rows (`OK`, `Alert`, and one `NULL`)",
          "2 rows (NULLs are excluded)",
          "5 rows",
          "4 rows (each NULL stays separate)"
        ],
        "answerIndex": 0,
        "explanation": "In DISTINCT (and GROUP BY), SQL treats all NULLs as equal to each other for grouping/deduplication, so multiple NULLs collapse into a single NULL row."
      },
      {
        "id": "m1-7",
        "subtopic": "SELECT & Aliases",
        "difficulty": "tricky",
        "question": "What happens if you accidentally forget a comma: `SELECT full_name department FROM staff;`?",
        "options": [
          "It concatenates the two strings together",
          "It returns BOTH `full_name` and `department` columns",
          "SQLite always throws a syntax error",
          "It returns one column (`full_name`) aliased as `department`!"
        ],
        "answerIndex": 3,
        "explanation": "Because `AS` is optional for column aliases, omitting the comma makes SQL treat `department` as an alias for `full_name`. Always inspect your result headers!"
      },
      {
        "id": "m1-8",
        "subtopic": "SELECT & Aliases",
        "difficulty": "easy",
        "question": "Which statement about `SELECT *` in production queries is TRUE?",
        "options": [
          "It is illegal when using a WHERE clause",
          "It automatically sorts results by primary key",
          "It pulls all columns, which can hurt readability, network transfer, and break downstream code if columns change",
          "It automatically skips NULL columns"
        ],
        "answerIndex": 2,
        "explanation": "Explicit column lists (`SELECT id, full_name`) are faster to read, transfer less data, and remain stable when tables evolve."
      },
      {
        "id": "m1-9",
        "subtopic": "ORDER BY",
        "difficulty": "easy",
        "question": "If you write `SELECT name, age FROM staff ORDER BY age;`, what order are rows returned in?",
        "options": [
          "Random order",
          "Ascending (youngest first)",
          "Descending (oldest first)",
          "Insertion order"
        ],
        "answerIndex": 1,
        "explanation": "ORDER BY defaults to `ASC` (ascending) when neither `ASC` nor `DESC` is specified."
      },
      {
        "id": "m1-10",
        "subtopic": "ORDER BY",
        "difficulty": "medium",
        "question": "What does `ORDER BY dept ASC, salary DESC` do?",
        "options": [
          "Sorts alphabetically by `dept` first; within ties of the same `dept`, sorts highest `salary` first",
          "Throws an error because ASC and DESC cannot be mixed",
          "Applies ASC to both columns",
          "Sorts the whole table by salary descending, ignoring dept"
        ],
        "answerIndex": 0,
        "explanation": "Multi-column ORDER BY sorts left-to-right: each subsequent column breaks ties from the previous column, and each column has its own ASC/DESC direction."
      },
      {
        "id": "m1-11",
        "subtopic": "ORDER BY",
        "difficulty": "tricky",
        "question": "Where do `NULL` values appear when sorting with `ORDER BY exit_time ASC` in SQLite?",
        "options": [
          "Always last",
          "Always causes an error",
          "NULL rows are omitted",
          "First (before non-NULL values)"
        ],
        "answerIndex": 3,
        "explanation": "In SQLite (and MySQL/SQL Server), NULLs are considered smaller than any value, so they appear FIRST in `ASC` and LAST in `DESC`. (PostgreSQL/Oracle put NULLs last in ASC by default.)"
      },
      {
        "id": "m1-12",
        "subtopic": "ORDER BY",
        "difficulty": "medium",
        "question": "Why is `SELECT price * 2 AS doubled FROM items ORDER BY doubled DESC;` valid even though `WHERE doubled > 10` fails?",
        "options": [
          "DESC automatically creates the alias",
          "Only numeric aliases work in ORDER BY",
          "ORDER BY logically runs AFTER SELECT, so the alias `doubled` already exists",
          "ORDER BY evaluates right after FROM"
        ],
        "answerIndex": 2,
        "explanation": "In SQL’s logical execution order, SELECT happens before ORDER BY—making column aliases completely valid inside ORDER BY."
      },
      {
        "id": "m1-13",
        "subtopic": "ORDER BY",
        "difficulty": "medium",
        "question": "What does `SELECT full_name, clearance_level FROM staff ORDER BY 2 DESC;` do?",
        "options": [
          "Multiplies clearance_level by 2",
          "Sorts by the 2nd column in the SELECT list (`clearance_level`) descending",
          "Skips the first 2 rows",
          "Returns only 2 rows"
        ],
        "answerIndex": 1,
        "explanation": "An integer in ORDER BY refers to the 1-based column position in the SELECT list—though naming the column explicitly is safer and clearer."
      },
      {
        "id": "m1-14",
        "subtopic": "LIMIT & Basics",
        "difficulty": "easy",
        "question": "What does `SELECT * FROM staff LIMIT 0;` return?",
        "options": [
          "0 rows (with the column headers intact)",
          "A single row of NULLs",
          "A syntax error (LIMIT must be >= 1)",
          "All rows in `staff`"
        ],
        "answerIndex": 0,
        "explanation": "`LIMIT 0` is completely valid SQL and is often used to inspect a table’s column headers without fetching any data."
      },
      {
        "id": "m1-15",
        "subtopic": "LIMIT & Basics",
        "difficulty": "easy",
        "question": "Which clause is NOT used to limit rows in SQLite?",
        "options": [
          "LIMIT 5",
          "WHERE id <= 5",
          "LIMIT 5 OFFSET 0",
          "TOP 5"
        ],
        "answerIndex": 3,
        "explanation": "`SELECT TOP 5` is SQL Server / MS Access syntax. SQLite, PostgreSQL, and MySQL use `LIMIT`."
      },
      {
        "id": "m1-16",
        "subtopic": "Schema & Keys",
        "difficulty": "easy",
        "question": "Which query lists all user table names inside a SQLite database?",
        "options": [
          "SHOW DATABASES;",
          "DESCRIBE ALL;",
          "SELECT name FROM sqlite_master WHERE type = 'table';",
          "SELECT * FROM information_tables;"
        ],
        "answerIndex": 2,
        "explanation": "SQLite stores schema metadata in `sqlite_master` (also aliased `sqlite_schema`). Filtering `type = 'table'` lists every table."
      },
      {
        "id": "m1-17",
        "subtopic": "Schema & Keys",
        "difficulty": "medium",
        "question": "What is the difference between a `PRIMARY KEY` and a `UNIQUE` constraint in standard SQL?",
        "options": [
          "UNIQUE only works on integer columns",
          "A table has at most one PRIMARY KEY (cannot be NULL); it can have many UNIQUE constraints (which usually allow NULLs)",
          "A PRIMARY KEY allows NULLs; UNIQUE forbids them",
          "There is no difference"
        ],
        "answerIndex": 1,
        "explanation": "A primary key uniquely identifies each row and implicitly enforces `NOT NULL` (one per table). Multiple `UNIQUE` constraints are allowed and permit NULLs in most RDBMSs."
      },
      {
        "id": "m1-18",
        "subtopic": "Schema & Keys",
        "difficulty": "easy",
        "question": "Which SQL command removes all rows AND the table definition itself from the database?",
        "options": [
          "DROP TABLE staff;",
          "DELETE FROM staff;",
          "TRUNCATE TABLE staff;",
          "CLEAR staff;"
        ],
        "answerIndex": 0,
        "explanation": "`DELETE` removes rows (DML, filterable with WHERE); `TRUNCATE` empties rows keeping the schema (DDL); `DROP TABLE` permanently deletes both rows and structure."
      }
    ]
  },
  {
    "caseId": "case-02",
    "caseCode": "CF-02",
    "title": "The Alibi on Elm Street",
    "focus": "LIKE, BETWEEN, IN, NOT IN, NULL Logic & String Slicing",
    "questions": [
      {
        "id": "m2-1",
        "subtopic": "LIKE & Wildcards",
        "difficulty": "easy",
        "question": "Which pair lists the ONLY two standard SQL `LIKE` wildcard characters?",
        "options": [
          "`%` and `_`",
          "`*` and `?`",
          "`*` and `_`",
          "`%` and `?`"
        ],
        "answerIndex": 0,
        "explanation": "`%` matches zero or more characters; `_` matches exactly one character. `*` and `?` are glob/regex wildcards, not SQL LIKE wildcards."
      },
      {
        "id": "m2-2",
        "subtopic": "LIKE & Wildcards",
        "difficulty": "easy",
        "question": "Which string matches `WHERE code LIKE 'M4_9'`?",
        "options": [
          "`M4009`",
          "`M49`",
          "`M47-9`",
          "`M479`"
        ],
        "answerIndex": 3,
        "explanation": "The single underscore `_` matches EXACTLY ONE character. Only `M479` has one character between `M4` and `9`."
      },
      {
        "id": "m2-3",
        "subtopic": "LIKE & Wildcards",
        "difficulty": "tricky",
        "question": "What does `WHERE plate = 'M4%9'` match?",
        "options": [
          "Any plate starting with M4 and ending with 9",
          "A syntax error",
          "Only the literal 4-character string `M4%9`",
          "Any plate containing M4 or 9"
        ],
        "answerIndex": 2,
        "explanation": "Wildcards are ONLY interpreted by `LIKE` (or `NOT LIKE`). With `=`, `%` is treated as an ordinary literal percent character."
      },
      {
        "id": "m2-4",
        "subtopic": "LIKE & Wildcards",
        "difficulty": "tricky",
        "question": "How do you find codes containing a **literal underscore** `_` (e.g., `AB_12`) instead of using `_` as a wildcard?",
        "options": [
          "WHERE code LIKE '%[_]%'",
          "WHERE code LIKE '%\\_%' ESCAPE '\\'",
          "WHERE code = '%_%'",
          "WHERE code LIKE '%_%'"
        ],
        "answerIndex": 1,
        "explanation": "In ANSI SQL (and SQLite/Postgres/MySQL), define an escape character with `ESCAPE '\\'` so `\\_` matches a literal underscore."
      },
      {
        "id": "m2-5",
        "subtopic": "LIKE & Wildcards",
        "difficulty": "medium",
        "question": "In SQLite, does `WHERE name LIKE 'daniel%'` match `'Daniel Cho'` by default?",
        "options": [
          "Yes—SQLite LIKE is case-insensitive for ASCII letters by default",
          "Only on primary keys",
          "Only if `UPPER()` is applied",
          "No—LIKE is always case-sensitive"
        ],
        "answerIndex": 0,
        "explanation": "In SQLite, `LIKE` ignores case for ASCII characters (A–Z) by default, whereas `=` is case-sensitive! (In PostgreSQL, `LIKE` is case-sensitive and `ILIKE` is case-insensitive.)"
      },
      {
        "id": "m2-6",
        "subtopic": "BETWEEN & IN",
        "difficulty": "easy",
        "question": "`WHERE age BETWEEN 20 AND 30` matches which values?",
        "options": [
          "21 to 29 (exclusive of both)",
          "Only 20 and 30",
          "20 to 29 (inclusive start, exclusive end)",
          "20 to 30 (inclusive of BOTH endpoints)"
        ],
        "answerIndex": 3,
        "explanation": "`BETWEEN low AND high` is shorthand for `col >= low AND col <= high`—it ALWAYS includes both endpoints."
      },
      {
        "id": "m2-7",
        "subtopic": "BETWEEN & IN",
        "difficulty": "tricky",
        "question": "What does `WHERE age BETWEEN 30 AND 20` return?",
        "options": [
          "Rows between 20 and 30 (SQL swaps them automatically)",
          "A syntax error",
          "0 rows, because `age >= 30 AND age <= 20` is always false",
          "Rows outside 20 and 30"
        ],
        "answerIndex": 2,
        "explanation": "The lower bound MUST come first. `BETWEEN 30 AND 20` evaluates to `age >= 30 AND age <= 20`, which no number can satisfy."
      },
      {
        "id": "m2-8",
        "subtopic": "BETWEEN & IN",
        "difficulty": "medium",
        "question": "Why do analysts prefer `ts >= '2026-10-12' AND ts < '2026-10-13'` over `ts BETWEEN '2026-10-12' AND '2026-10-12 23:59'` for timestamps?",
        "options": [
          "It sorts results automatically",
          "It safely captures fractional seconds like `23:59:59.999` without accidentally including midnight of the next day",
          "It ignores NULL rows automatically",
          "BETWEEN does not support text dates"
        ],
        "answerIndex": 1,
        "explanation": "The half-open interval `[start, next_day)` never misses last-second events (`23:59:42`) and never double-counts midnight boundaries."
      },
      {
        "id": "m2-9",
        "subtopic": "NULL & 3-Valued Logic",
        "difficulty": "easy",
        "question": "What does `SELECT * FROM badge_swipes WHERE exit_time = NULL;` return?",
        "options": [
          "0 rows, because `= NULL` evaluates to UNKNOWN",
          "A syntax error",
          "Rows where exit_time is empty string `\"\"`",
          "All rows where exit_time is missing"
        ],
        "answerIndex": 0,
        "explanation": "NULL means \"unknown\". Any standard comparison (`=`, `!=`, `<`, `>`) with NULL yields UNKNOWN, and WHERE keeps only TRUE rows. Always use `IS NULL`."
      },
      {
        "id": "m2-10",
        "subtopic": "NULL & 3-Valued Logic",
        "difficulty": "medium",
        "question": "What does the standalone expression `SELECT NULL = NULL;` return in SQL?",
        "options": [
          "FALSE (0)",
          "TRUE (1)",
          "Error",
          "NULL (UNKNOWN)"
        ],
        "answerIndex": 3,
        "explanation": "Because two unknown values aren’t guaranteed to be equal, `NULL = NULL` returns `NULL` (UNKNOWN)."
      },
      {
        "id": "m2-11",
        "subtopic": "NULL & 3-Valued Logic",
        "difficulty": "medium",
        "question": "Given rows `(1, 'Pune'), (2, NULL), (3, '')`, which row(s) does `WHERE city IS NULL` return?",
        "options": [
          "0 rows",
          "Rows 2 and 3",
          "Row 2 only",
          "Row 3 only"
        ],
        "answerIndex": 2,
        "explanation": "An empty string `''` is a known value of length 0—it is NOT NULL! Only Row 2 (`NULL`) matches `IS NULL`."
      },
      {
        "id": "m2-12",
        "subtopic": "NULL & 3-Valued Logic",
        "difficulty": "tricky",
        "question": "A table `T(val)` holds `{5, NULL, 7}`. Which rows does `SELECT val FROM T WHERE NOT (val = 5);` return?",
        "options": [
          "`7` and `NULL`",
          "`7` only",
          "0 rows",
          "`5` only"
        ],
        "answerIndex": 1,
        "explanation": "For `NULL`, `NULL = 5` is `UNKNOWN`, and `NOT UNKNOWN` is STILL `UNKNOWN`! Since WHERE keeps only TRUE rows, only `7` survives."
      },
      {
        "id": "m2-13",
        "subtopic": "NOT IN Trap",
        "difficulty": "tricky",
        "question": "Suppose `banned_ids` contains `(1, 2, NULL)`. What does `SELECT id FROM users WHERE id NOT IN (1, 2, NULL);` return?",
        "options": [
          "0 rows (EMPTY RESULT)!",
          "Only users with NULL id",
          "All users whose ID is not 1 or 2",
          "A runtime error"
        ],
        "answerIndex": 0,
        "explanation": "This is the single most famous SQL interview trap! `id NOT IN (1, 2, NULL)` expands to `id <> 1 AND id <> 2 AND id <> NULL`. Since `id <> NULL` is UNKNOWN, the entire AND-chain can NEVER be TRUE—so 0 rows are returned!"
      },
      {
        "id": "m2-14",
        "subtopic": "NOT IN Trap",
        "difficulty": "medium",
        "question": "Which rewrite safely avoids the `NOT IN (... NULL ...)` empty-result bug?",
        "options": [
          "Add `DISTINCT` to the outer SELECT",
          "Replace `NOT IN` with `!= ANY`",
          "Wrap `id` in `UPPER(id)`",
          "Use `WHERE NOT EXISTS (...)` or filter `WHERE col IS NOT NULL` inside the subquery"
        ],
        "answerIndex": 3,
        "explanation": "`NOT EXISTS` checks row existence without comparing values against NULL, making it immune to NULLs in the subquery. Filtering `IS NOT NULL` inside the subquery also fixes `NOT IN`."
      },
      {
        "id": "m2-15",
        "subtopic": "NOT IN Trap",
        "difficulty": "medium",
        "question": "Why does `WHERE dept_id = (SELECT dept_id FROM depts WHERE city = 'North')` fail when 2 departments are in North?",
        "options": [
          "Subqueries cannot have WHERE clauses",
          "Text literals cannot appear in subqueries",
          "`=` expects a single scalar value; use `IN` for a list of values",
          "You must use `GROUP BY` inside the subquery"
        ],
        "answerIndex": 2,
        "explanation": "Scalar comparison operators (`=`, `>`, `<`) expect at most 1 value. Switch `=` to `IN` whenever a subquery can return multiple rows."
      },
      {
        "id": "m2-16",
        "subtopic": "String Functions",
        "difficulty": "easy",
        "question": "What does `SUBSTR('Harbor', 1, 3)` return in SQLite?",
        "options": [
          "`Harb`",
          "`Har`",
          "`arbo`",
          "`arb`"
        ],
        "answerIndex": 1,
        "explanation": "SQL’s `SUBSTR(string, start, length)` is **1-indexed**! Starting at position 1 with length 3 returns `Har`."
      },
      {
        "id": "m2-17",
        "subtopic": "String Functions",
        "difficulty": "medium",
        "question": "What does `SUBSTR('M47-X9', -2)` return in SQLite?",
        "options": [
          "`X9`",
          "Empty string",
          "'-X'",
          "`M4`"
        ],
        "answerIndex": 0,
        "explanation": "A negative start index counts backward from the END of the string, so `-2` extracts the last 2 characters: `X9`."
      },
      {
        "id": "m2-18",
        "subtopic": "String Functions",
        "difficulty": "easy",
        "question": "What does `SELECT 10 + NULL;` return?",
        "options": [
          "`0`",
          "`10`",
          "Syntax error",
          "`NULL`"
        ],
        "answerIndex": 3,
        "explanation": "NULL propagates through arithmetic and concatenation (`'hi' || NULL` is also `NULL`). Use `COALESCE(col, 0)` when you want a fallback."
      }
    ]
  },
  {
    "caseId": "case-03",
    "caseCode": "CF-03",
    "title": "The Night Market Count",
    "focus": "COUNT, SUM, AVG, MIN/MAX, GROUP BY, HAVING & Ratios",
    "questions": [
      {
        "id": "m3-1",
        "subtopic": "COUNT Variants",
        "difficulty": "easy",
        "question": "A `bonus` column has values `(100, NULL, 200, 100)`. What do `COUNT(*)` and `COUNT(bonus)` return?",
        "options": [
          "3 and 2",
          "4 and 4",
          "4 and 2",
          "4 and 3"
        ],
        "answerIndex": 3,
        "explanation": "`COUNT(*)` counts every row (4). `COUNT(column)` skips NULL values (3). Their difference equals the exact number of NULLs in that column."
      },
      {
        "id": "m3-2",
        "subtopic": "COUNT Variants",
        "difficulty": "medium",
        "question": "For values `(1, NULL, 1, 2, NULL)`, what does `COUNT(DISTINCT col)` return?",
        "options": [
          "3",
          "1",
          "2",
          "5"
        ],
        "answerIndex": 2,
        "explanation": "`COUNT(DISTINCT col)` skips NULLs AND removes duplicates, leaving only `{1, 2}` → `2`."
      },
      {
        "id": "m3-3",
        "subtopic": "COUNT Variants",
        "difficulty": "medium",
        "question": "What is the practical difference between `COUNT(*)` and `COUNT(1)` in modern SQL databases?",
        "options": [
          "`COUNT(1)` only counts the first column",
          "None—both count all rows and modern query optimizers treat them identically",
          "`COUNT(1)` ignores NULL rows; `COUNT(*)` includes them",
          "`COUNT(*)` is always 10× slower"
        ],
        "answerIndex": 1,
        "explanation": "`1` is a non-NULL constant evaluated per row, so both count every row identically. Modern optimizers generate the exact same plan—`COUNT(*)` is idiomatic SQL."
      },
      {
        "id": "m3-4",
        "subtopic": "AVG & SUM with NULL",
        "difficulty": "medium",
        "question": "A `score` column holds `(10, 20, NULL, 30)`. What does `AVG(score)` return?",
        "options": [
          "20 (60 ÷ 3)",
          "15 (60 ÷ 4)",
          "30",
          "NULL"
        ],
        "answerIndex": 0,
        "explanation": "`AVG(col)` ignores NULLs in BOTH numerator and denominator! It computes `(10 + 20 + 30) / 3 = 20`, NOT `60 / 4 = 15`."
      },
      {
        "id": "m3-5",
        "subtopic": "AVG & SUM with NULL",
        "difficulty": "tricky",
        "question": "On the same values `(10, 20, NULL, 30)`, what does `AVG(COALESCE(score, 0))` return?",
        "options": [
          "10",
          "NULL",
          "20",
          "15"
        ],
        "answerIndex": 3,
        "explanation": "`COALESCE(score, 0)` turns NULL into a real `0` BEFORE `AVG()` runs, so the engine averages `(10, 20, 0, 30)` = `60 / 4 = 15`."
      },
      {
        "id": "m3-6",
        "subtopic": "AVG & SUM with NULL",
        "difficulty": "tricky",
        "question": "What do `COUNT(*)` and `SUM(amount)` return when `WHERE 1 = 0` matches **0 rows**?",
        "options": [
          "Both return `NULL`",
          "0 rows returned for both",
          "`COUNT(*)` returns `0`; `SUM(amount)` returns `NULL` (1 row each)",
          "Both return `0`"
        ],
        "answerIndex": 2,
        "explanation": "An aggregate query without `GROUP BY` always returns 1 row! `COUNT(*)` returns `0`, while `SUM`/`AVG`/`MIN`/`MAX` return `NULL` over an empty set."
      },
      {
        "id": "m3-7",
        "subtopic": "MIN & MAX",
        "difficulty": "easy",
        "question": "Which data types can `MIN()` and `MAX()` work on?",
        "options": [
          "Integers only",
          "Any orderable type: numbers, dates, AND text strings",
          "Numbers only",
          "Numbers and dates only"
        ],
        "answerIndex": 1,
        "explanation": "Unlike `SUM()` and `AVG()` (numeric only), `MIN()` and `MAX()` work on numbers, dates/timestamps (oldest/latest), and strings (alphabetical A–Z / Z–A)."
      },
      {
        "id": "m3-8",
        "subtopic": "MIN & MAX",
        "difficulty": "tricky",
        "question": "If a column stores numbers as TEXT (`'9'`, `'100'`, `'25'`), what does `MAX(val)` return?",
        "options": [
          "`9`",
          "`100`",
          "`25`",
          "Syntax error"
        ],
        "answerIndex": 0,
        "explanation": "Text sorts lexicographically (character by character): `'9' > '2' > '1'`, so `MAX()` returns `'9'`! Always store numbers as numeric types or `CAST()` them."
      },
      {
        "id": "m3-9",
        "subtopic": "WHERE vs HAVING",
        "difficulty": "easy",
        "question": "Which clause filters summary groups AFTER `GROUP BY` runs?",
        "options": [
          "DISTINCT",
          "WHERE",
          "GROUP BY",
          "HAVING"
        ],
        "answerIndex": 3,
        "explanation": "`WHERE` filters individual rows before grouping. `HAVING` filters grouped/aggregated results afterward."
      },
      {
        "id": "m3-10",
        "subtopic": "WHERE vs HAVING",
        "difficulty": "easy",
        "question": "Why does `SELECT stall_id, COUNT(*) FROM inspections WHERE COUNT(*) >= 3 GROUP BY stall_id;` fail?",
        "options": [
          "`>=` is invalid on COUNT(*)",
          "You must write `COUNT(1)` inside WHERE",
          "WHERE executes before grouping/aggregation, so `COUNT(*)` does not exist yet",
          "COUNT(*) cannot be used with GROUP BY"
        ],
        "answerIndex": 2,
        "explanation": "Move aggregate conditions out of `WHERE` and into `HAVING COUNT(*) >= 3`."
      },
      {
        "id": "m3-11",
        "subtopic": "WHERE vs HAVING",
        "difficulty": "medium",
        "question": "Suppose you want total sales for `2026` only, keeping customers with total > 500. Where does each condition belong?",
        "options": [
          "`SUM(amount) > 500` in `WHERE`, and `year = 2026` in `HAVING`",
          "`year = 2026` in `WHERE`, and `SUM(amount) > 500` in `HAVING`",
          "Both in `WHERE`",
          "Both in `HAVING`"
        ],
        "answerIndex": 1,
        "explanation": "Filter individual rows early in `WHERE` (cheaper & cleaner!), then filter grouped totals in `HAVING`."
      },
      {
        "id": "m3-12",
        "subtopic": "GROUP BY Rules",
        "difficulty": "medium",
        "question": "Does `GROUP BY stall_id` guarantee results are sorted by `stall_id` ascending?",
        "options": [
          "No—you must add an explicit `ORDER BY stall_id` to guarantee sort order",
          "Only when paired with `HAVING`",
          "Only in SQLite",
          "Yes—SQL standard requires sorting"
        ],
        "answerIndex": 0,
        "explanation": "Grouping may internally use hashing or sorting depending on the query plan. Always write `ORDER BY` when order matters."
      },
      {
        "id": "m3-13",
        "subtopic": "GROUP BY Rules",
        "difficulty": "medium",
        "question": "Can you use `HAVING` WITHOUT a `GROUP BY` clause?",
        "options": [
          "Never—always a syntax error",
          "Only with `JOIN`",
          "Only with `ORDER BY`",
          "Yes—SQL treats the whole table as one single group (e.g. `SELECT COUNT(*) FROM t HAVING COUNT(*) > 5`)"
        ],
        "answerIndex": 3,
        "explanation": "Valid standard SQL! Without GROUP BY, the entire result set acts as a single group for HAVING to test."
      },
      {
        "id": "m3-14",
        "subtopic": "GROUP BY Rules",
        "difficulty": "medium",
        "question": "In standard SQL (PostgreSQL, strict MySQL), what rule applies to non-aggregated columns in `SELECT` when using `GROUP BY`?",
        "options": [
          "They must appear in `ORDER BY`",
          "They must be integers",
          "They must appear in `GROUP BY` (or be wrapped in an aggregate function)",
          "They cannot have aliases"
        ],
        "answerIndex": 2,
        "explanation": "Every unaggregated column in SELECT must be part of GROUP BY so the engine knows which single value represents each collapsed group."
      },
      {
        "id": "m3-15",
        "subtopic": "Ratios & Nesting",
        "difficulty": "tricky",
        "question": "What does `SELECT 5 / 40;` return in SQLite (and PostgreSQL)?",
        "options": [
          "`8`",
          "`0` (integer division truncates decimals!)",
          "`0.125`",
          "`0.1`"
        ],
        "answerIndex": 1,
        "explanation": "Dividing two integers performs integer division, dropping the fractional part and returning `0`. Multiply by `1.0` or `100.0` first to force floating-point division."
      },
      {
        "id": "m3-16",
        "subtopic": "Ratios & Nesting",
        "difficulty": "tricky",
        "question": "Stall A had `5/10` fakes (50%) on Day 1 and `1/100` fake (1%) on Day 2. What is the TRUE overall counterfeit rate?",
        "options": [
          "`SUM(fakes) * 100.0 / SUM(bills)` = `6 / 110` ≈ 5.5%",
          "They are mathematically identical",
          "`SUM(fakes) / COUNT(*)` = 3.0%",
          "`AVG(daily_rate)` = 25.5%"
        ],
        "answerIndex": 0,
        "explanation": "Never average unweighted percentages across unequal sample sizes! Always divide `SUM(numerator)` by `SUM(denominator)`."
      },
      {
        "id": "m3-17",
        "subtopic": "Ratios & Nesting",
        "difficulty": "medium",
        "question": "Can you directly write `SELECT MAX(AVG(amount)) FROM orders GROUP BY cust_id;` in a single query level?",
        "options": [
          "Only in SQLite",
          "Yes if you omit `GROUP BY`",
          "Yes—standard SQL allows nesting aggregates",
          "No—compute `AVG(amount)` per group in a subquery/CTE first, then take `MAX()` outside"
        ],
        "answerIndex": 3,
        "explanation": "SQL forbids directly nesting aggregate functions in one query block. Wrap the inner aggregation in a CTE or subquery first."
      },
      {
        "id": "m3-18",
        "subtopic": "Ratios & Nesting",
        "difficulty": "medium",
        "question": "Which pattern counts ONLY rows where `status = 'fake'` while still keeping all rows in the same query?",
        "options": [
          "`WHERE status = 'fake'`",
          "`HAVING status = 'fake'`",
          "`SUM(CASE WHEN status = 'fake' THEN 1 ELSE 0 END)`",
          "`COUNT(status = 'fake')` (always safe in ANSI SQL)"
        ],
        "answerIndex": 2,
        "explanation": "Conditional aggregation (`SUM(CASE WHEN ... THEN 1 ELSE 0 END)`) is portable across every SQL database and lets you compute multiple filtered metrics in one scan!"
      }
    ]
  },
  {
    "caseId": "case-b4",
    "caseCode": "CF-04",
    "title": "The Metro Dispatch Files",
    "focus": "String Cleanup, OFFSET, COALESCE, NULLIF & CASE WHEN",
    "questions": [
      {
        "id": "m4-1",
        "subtopic": "String Cleanup",
        "difficulty": "easy",
        "question": "What does `TRIM('  R-44  ')` return?",
        "options": [
          "`R-44  `",
          "`R44`",
          "`R-44` (removes leading and trailing spaces)",
          "`  R-44`"
        ],
        "answerIndex": 2,
        "explanation": "`TRIM()` removes whitespace from BOTH ends of a string without touching characters inside the middle."
      },
      {
        "id": "m4-2",
        "subtopic": "String Cleanup",
        "difficulty": "easy",
        "question": "What does `REPLACE('A-1-2-B', '-', '')` return?",
        "options": [
          "`A-1-2-B`",
          "`A12B` (replaces ALL occurrences)",
          "`A1-2-B` (replaces first only)",
          "`A 1 2 B`"
        ],
        "answerIndex": 1,
        "explanation": "SQL `REPLACE()` substitutes EVERY matching substring throughout the entire value, not just the first occurrence."
      },
      {
        "id": "m4-3",
        "subtopic": "String Cleanup",
        "difficulty": "medium",
        "question": "What does `LENGTH('  ab ')` return vs `LENGTH(TRIM('  ab '))`?",
        "options": [
          "5 and 2",
          "5 and 3",
          "2 and 2",
          "4 and 2"
        ],
        "answerIndex": 0,
        "explanation": "`LENGTH()` counts every character including spaces (`2 + 2 + 1 = 5`). Trimming first gives `2`."
      },
      {
        "id": "m4-4",
        "subtopic": "String Cleanup",
        "difficulty": "tricky",
        "question": "What does `SELECT LENGTH(NULL);` return?",
        "options": [
          "`0`",
          "Error",
          "`4`",
          "`NULL`"
        ],
        "answerIndex": 3,
        "explanation": "Almost all scalar string functions return `NULL` when given `NULL` (not `0` and not the length of the word `\"NULL\"`)."
      },
      {
        "id": "m4-5",
        "subtopic": "String Cleanup",
        "difficulty": "medium",
        "question": "In `WHERE TRIM(UPPER(route_code)) = 'R12'`, which value fails to match?",
        "options": [
          "`' r12  '`",
          "`'R12'`",
          "`'R-12'`",
          "`'r12'`"
        ],
        "answerIndex": 2,
        "explanation": "`TRIM` only removes spaces and `UPPER` fixes casing—neither removes the hyphen `-`. You need `REPLACE(..., '-', '')` too."
      },
      {
        "id": "m4-6",
        "subtopic": "String Cleanup",
        "difficulty": "easy",
        "question": "Which pair trims spaces from ONLY the left side or ONLY the right side of a string?",
        "options": [
          "`LEFT()` / `RIGHT()`",
          "`LTRIM()` / `RTRIM()`",
          "`SLICE()` / `CUT()`",
          "`STRIM()` / `ETRIM()`"
        ],
        "answerIndex": 1,
        "explanation": "`LTRIM()` strips leading (left) characters and `RTRIM()` strips trailing (right) characters."
      },
      {
        "id": "m4-7",
        "subtopic": "OFFSET & Pagination",
        "difficulty": "easy",
        "question": "A sorted table has 10 rows (1st..10th). Which rows does `LIMIT 3 OFFSET 2` return?",
        "options": [
          "Rows 3, 4, 5",
          "Rows 2, 3, 4",
          "Rows 4, 5, 6",
          "Rows 1, 2, 3"
        ],
        "answerIndex": 0,
        "explanation": "`OFFSET 2` skips the first 2 rows (1st and 2nd), then `LIMIT 3` takes the next 3 rows (3rd, 4th, 5th)."
      },
      {
        "id": "m4-8",
        "subtopic": "OFFSET & Pagination",
        "difficulty": "medium",
        "question": "Why must you ALWAYS pair `LIMIT ... OFFSET ...` with an `ORDER BY` (and ideally a unique tie-breaker)?",
        "options": [
          "Without ORDER BY, OFFSET skips columns instead of rows",
          "ORDER BY makes OFFSET faster automatically",
          "OFFSET is illegal without ORDER BY",
          "Without deterministic sorting, pages can duplicate or skip rows between queries"
        ],
        "answerIndex": 3,
        "explanation": "Relational tables have no guaranteed physical row order. Adding `ORDER BY delay_min DESC, log_id ASC` makes pagination repeatable."
      },
      {
        "id": "m4-9",
        "subtopic": "OFFSET & Pagination",
        "difficulty": "easy",
        "question": "What happens if you run `SELECT * FROM bus_logs LIMIT 5 OFFSET 100;` on a 10-row table?",
        "options": [
          "Returns the last 5 rows",
          "Throws an out-of-range error",
          "Returns 0 rows cleanly",
          "Loops back to row 1"
        ],
        "answerIndex": 2,
        "explanation": "An OFFSET past the end of the result set simply returns an empty result (0 rows) without error."
      },
      {
        "id": "m4-10",
        "subtopic": "COALESCE & NULLIF",
        "difficulty": "easy",
        "question": "What does `COALESCE(NULL, NULL, 'Backup', 'Default')` return?",
        "options": [
          "An error (too many arguments)",
          "`Backup`",
          "`Default`",
          "`NULL`"
        ],
        "answerIndex": 1,
        "explanation": "`COALESCE()` evaluates left-to-right and returns the **first non-NULL** argument."
      },
      {
        "id": "m4-11",
        "subtopic": "COALESCE & NULLIF",
        "difficulty": "medium",
        "question": "How does `COALESCE()` differ from `IFNULL()` (SQLite/MySQL) or `NVL()` (Oracle)?",
        "options": [
          "`COALESCE` is ANSI SQL standard (portable across databases) and accepts 2 or more arguments",
          "`COALESCE` converts empty strings `\"\"` into NULL",
          "There is no difference in portability",
          "`COALESCE` only accepts 2 arguments"
        ],
        "answerIndex": 0,
        "explanation": "Prefer `COALESCE(a, b, ...)`—it works in SQLite, PostgreSQL, MySQL, SQL Server, and Oracle, and chains any number of fallbacks."
      },
      {
        "id": "m4-12",
        "subtopic": "COALESCE & NULLIF",
        "difficulty": "tricky",
        "question": "What does `SELECT NULLIF(10, 10);` return vs `SELECT NULLIF(10, 5);`?",
        "options": [
          "`0` and `10`",
          "`NULL` and `NULL`",
          "`10` and `5`",
          "`NULL` and `10`"
        ],
        "answerIndex": 3,
        "explanation": "`NULLIF(a, b)` returns `NULL` when `a = b`, and returns `a` otherwise."
      },
      {
        "id": "m4-13",
        "subtopic": "COALESCE & NULLIF",
        "difficulty": "medium",
        "question": "Why do analysts write `fake_bills * 100.0 / NULLIF(bills_checked, 0)`?",
        "options": [
          "To round to 2 decimal places",
          "To skip NULL rows faster",
          "To convert a `0` denominator into `NULL`, preventing division-by-zero errors (returning `NULL` instead)",
          "To multiply by 0 safely"
        ],
        "answerIndex": 2,
        "explanation": "Dividing by `NULLIF(x, 0)` turns `x = 0` into `NULL`, so `n / NULL` yields `NULL` cleanly instead of crashing."
      },
      {
        "id": "m4-14",
        "subtopic": "CASE WHEN",
        "difficulty": "medium",
        "question": "In `CASE WHEN delay >= 10 THEN 'High' WHEN delay >= 30 THEN 'Severe' ELSE 'Low' END`, what does `delay = 40` return?",
        "options": [
          "`Severe`",
          "`High`",
          "Both `High` and `Severe`",
          "`Low`"
        ],
        "answerIndex": 1,
        "explanation": "`CASE WHEN` stops at the **FIRST** matching branch! Because `40 >= 10` is checked before `40 >= 30`, it returns `High`. Always order thresholds from most specific/highest to lowest!"
      },
      {
        "id": "m4-15",
        "subtopic": "CASE WHEN",
        "difficulty": "easy",
        "question": "What does a `CASE WHEN` expression return when NO `WHEN` condition matches and there is NO `ELSE` clause?",
        "options": [
          "`NULL`",
          "`0`",
          "Empty string `''`",
          "A syntax error"
        ],
        "answerIndex": 0,
        "explanation": "Omitting `ELSE` is valid SQL—unmatched rows automatically evaluate to `NULL`."
      },
      {
        "id": "m4-16",
        "subtopic": "CASE WHEN",
        "difficulty": "tricky",
        "question": "What does `SELECT CASE NULL WHEN NULL THEN 'Match' ELSE 'No Match' END;` return?",
        "options": [
          "Error",
          "`NULL`",
          "`Match`",
          "`No Match`"
        ],
        "answerIndex": 3,
        "explanation": "Simple `CASE x WHEN y` uses equality (`x = y`), and `NULL = NULL` is UNKNOWN! Use searched `CASE WHEN x IS NULL THEN 'Match'` instead."
      },
      {
        "id": "m4-17",
        "subtopic": "CASE WHEN",
        "difficulty": "easy",
        "question": "Which keyword MUST terminate every SQL `CASE` expression?",
        "options": [
          "`CLOSE`",
          "`FI`",
          "`END`",
          "`STOP`"
        ],
        "answerIndex": 2,
        "explanation": "Every `CASE` block—whether in `SELECT`, `WHERE`, `GROUP BY`, or `ORDER BY`—must end with `END`."
      },
      {
        "id": "m4-18",
        "subtopic": "CASE WHEN",
        "difficulty": "medium",
        "question": "Can a `CASE WHEN` expression be placed inside `ORDER BY` (e.g., sorting `'Critical'` before `'Routine'`)?",
        "options": [
          "Only when paired with DISTINCT",
          "Yes—for custom sort priority such as `ORDER BY CASE WHEN severity = 'Critical' THEN 1 ELSE 2 END`",
          "Only in SQL Server",
          "No—CASE only works in SELECT"
        ],
        "answerIndex": 1,
        "explanation": "Using `CASE WHEN` in `ORDER BY` is a clean SQL pattern for custom business-priority sorting."
      }
    ]
  },
  {
    "caseId": "case-b5",
    "caseCode": "CF-05",
    "title": "The Bookshop Inventory Twist",
    "focus": "INNER JOIN Fundamentals, Duplicate Keys, Aliases & Full Pipeline",
    "questions": [
      {
        "id": "m5-1",
        "subtopic": "INNER JOIN Basics",
        "difficulty": "easy",
        "question": "What is the difference between `JOIN` and `INNER JOIN` in SQL?",
        "options": [
          "`JOIN` is a LEFT JOIN by default",
          "None—`JOIN` is shorthand for `INNER JOIN`",
          "`INNER JOIN` keeps unmatched rows",
          "`JOIN` performs a CROSS JOIN"
        ],
        "answerIndex": 1,
        "explanation": "In standard SQL, bare `JOIN` always means `INNER JOIN`—returning only rows with matching keys in both tables."
      },
      {
        "id": "m5-2",
        "subtopic": "INNER JOIN Basics",
        "difficulty": "easy",
        "question": "An `INNER JOIN` between `members` and `loans` on `member_id` keeps which rows?",
        "options": [
          "Only matching `(member, loan)` pairs where `member_id` exists in BOTH tables",
          "Every possible combination of members and loans",
          "Every member, even if they never borrowed a book",
          "Only loans with no matching member"
        ],
        "answerIndex": 0,
        "explanation": "`INNER JOIN` keeps only matched rows. Members with 0 loans are excluded (use `LEFT JOIN` in Tier II to keep them!)."
      },
      {
        "id": "m5-3",
        "subtopic": "INNER JOIN Basics",
        "difficulty": "tricky",
        "question": "Table A has key values `(1, NULL)` and Table B has `(1, NULL)`. How many rows does `A INNER JOIN B ON A.k = B.k` return?",
        "options": [
          "4 rows",
          "0 rows",
          "2 rows (matching `1` and `NULL`)",
          "1 row (matching `1` only)"
        ],
        "answerIndex": 3,
        "explanation": "`NULL = NULL` evaluates to UNKNOWN, so NULL keys NEVER match in an INNER JOIN. Only `k = 1` matches."
      },
      {
        "id": "m5-4",
        "subtopic": "Row Multiplication",
        "difficulty": "tricky",
        "question": "Table A has `id` values `(1, 1)` and Table B has `(1, 1, 1)`. How many rows does `A INNER JOIN B ON A.id = B.id` return?",
        "options": [
          "3 rows",
          "5 rows",
          "6 rows (`2 × 3`)",
          "2 rows"
        ],
        "answerIndex": 2,
        "explanation": "Each matching row in A pairs with EVERY matching row in B! `2 × 3 = 6` rows. Duplicate join keys are the #1 cause of unexpected row inflation."
      },
      {
        "id": "m5-5",
        "subtopic": "Row Multiplication",
        "difficulty": "medium",
        "question": "What happens if you join a 10-row table and a 20-row table with `CROSS JOIN` (or forget the `ON` condition)?",
        "options": [
          "10 rows",
          "200 rows (`10 × 20` Cartesian product)",
          "30 rows",
          "20 rows"
        ],
        "answerIndex": 1,
        "explanation": "Without a join condition, every row from Table A pairs with every row from Table B, producing `10 × 20 = 200` rows!"
      },
      {
        "id": "m5-6",
        "subtopic": "Row Multiplication",
        "difficulty": "tricky",
        "question": "After joining `members` (1 row per member) to `loans` (many rows per member), what does `COUNT(*)` measure?",
        "options": [
          "Number of matched loan rows (parents are counted once per loan!)",
          "Always equals `COUNT(members.member_id)`",
          "Number of unmatched members",
          "Number of unique members"
        ],
        "answerIndex": 0,
        "explanation": "A 1-to-many JOIN expands the parent row once for every child row. Use `COUNT(DISTINCT m.member_id)` to count unique parents!"
      },
      {
        "id": "m5-7",
        "subtopic": "Row Multiplication",
        "difficulty": "medium",
        "question": "Which expression safely counts unique members who borrowed at least one Rare book after an `INNER JOIN`?",
        "options": [
          "`SUM(m.member_id)`",
          "`COUNT(m.member_id)`",
          "`COUNT(*)`",
          "`COUNT(DISTINCT m.member_id)`"
        ],
        "answerIndex": 3,
        "explanation": "`COUNT(DISTINCT m.member_id)` deduplicates a member who borrowed 3 Rare books so they are counted as 1 member, not 3."
      },
      {
        "id": "m5-8",
        "subtopic": "Aliases & Ambiguity",
        "difficulty": "easy",
        "question": "Why does `SELECT member_id FROM loans JOIN members ON loans.member_id = members.member_id;` fail?",
        "options": [
          "Table names must be capitalized",
          "Primary keys cannot be selected in JOINs",
          "Ambiguous column name—SQL doesn’t know whether to read `loans.member_id` or `members.member_id`",
          "You must use `USING` instead of `ON`"
        ],
        "answerIndex": 2,
        "explanation": "Whenever a column name exists in more than one joined table, qualify it with the table name or alias (`m.member_id`)."
      },
      {
        "id": "m5-9",
        "subtopic": "Aliases & Ambiguity",
        "difficulty": "medium",
        "question": "Once you write `FROM loans l JOIN members m ON ...`, is `SELECT loans.book_title` still valid?",
        "options": [
          "Yes—both `loans` and `l` work",
          "No—once a table is aliased to `l`, you must refer to it by its alias `l`, not `loans`",
          "Only in SQLite",
          "Only inside `ORDER BY`"
        ],
        "answerIndex": 1,
        "explanation": "Standard SQL replaces the table’s reference name in that query block with its alias (`l`). Using the old table name raises `no such column: loans.book_title`."
      },
      {
        "id": "m5-10",
        "subtopic": "Aliases & Ambiguity",
        "difficulty": "medium",
        "question": "How does `JOIN members m USING (member_id)` differ from `ON l.member_id = m.member_id`?",
        "options": [
          "`USING` requires the key column to share the exact same name in both tables, and merges it into a single column in `SELECT *`",
          "`USING` works even when column names differ",
          "`USING` performs a CROSS JOIN",
          "`USING` skips NULLs differently than `ON`"
        ],
        "answerIndex": 0,
        "explanation": "`USING (col)` is handy when both tables share an identical join column name—it avoids duplicate columns in output and removes ambiguity."
      },
      {
        "id": "m5-11",
        "subtopic": "ON vs WHERE",
        "difficulty": "medium",
        "question": "For an **INNER JOIN**, does putting `AND l.category = 'Rare'` in `ON` vs `WHERE` change the result?",
        "options": [
          "Yes—`WHERE` errors on joined columns",
          "`ON` ignores indexes",
          "Yes—`ON` keeps non-Rare rows as NULLs",
          "No—for INNER JOINs, both produce the exact same result (though for LEFT JOINs they differ massively!)"
        ],
        "answerIndex": 3,
        "explanation": "For `INNER JOIN`, filters in `ON` and `WHERE` produce identical rows. For `LEFT JOIN` (Tier II!), putting a right-table filter in `WHERE` kills unmatched rows!"
      },
      {
        "id": "m5-12",
        "subtopic": "ON vs WHERE",
        "difficulty": "easy",
        "question": "Which clause links two tables in a JOIN?",
        "options": [
          "`LINK`",
          "`CONNECT`",
          "`ON`",
          "`FILTER`"
        ],
        "answerIndex": 2,
        "explanation": "`ON` declares the matching predicate between the joined tables (e.g., `ON m.member_id = l.member_id`)."
      },
      {
        "id": "m5-13",
        "subtopic": "Grouping Joins",
        "difficulty": "medium",
        "question": "When summarizing loans per member, why is `GROUP BY m.member_id, m.full_name` safer than `GROUP BY m.full_name`?",
        "options": [
          "`GROUP BY` forbids text columns alone",
          "Two different members could share the exact same name (`John Smith`) and get wrongly merged together!",
          "It sorts alphabetically",
          "It avoids using `HAVING`"
        ],
        "answerIndex": 1,
        "explanation": "Always include the unique primary key (`member_id`) in `GROUP BY` so distinct people with identical names never collapse into one bucket."
      },
      {
        "id": "m5-14",
        "subtopic": "Grouping Joins",
        "difficulty": "medium",
        "question": "In a query combining `JOIN`, `WHERE`, `GROUP BY`, `HAVING`, `SELECT`, `DISTINCT`, `ORDER BY`, and `LIMIT`, which executes FIRST?",
        "options": [
          "`FROM` / `JOIN`",
          "`GROUP BY`",
          "`SELECT`",
          "`WHERE`"
        ],
        "answerIndex": 0,
        "explanation": "SQL must first assemble the source tables (`FROM` and `JOIN`) before filtering rows (`WHERE`), grouping, computing output, sorting, and limiting."
      },
      {
        "id": "m5-15",
        "subtopic": "Grouping Joins",
        "difficulty": "easy",
        "question": "To connect 3 tables (`orders`, `customers`, `products`), how many `JOIN` clauses do you write?",
        "options": [
          "3",
          "1",
          "4",
          "2"
        ],
        "answerIndex": 3,
        "explanation": "Joining N tables generally requires N − 1 JOIN clauses: `FROM orders o JOIN customers c ON ... JOIN products p ON ...`."
      },
      {
        "id": "m5-16",
        "subtopic": "Grouping Joins",
        "difficulty": "easy",
        "question": "Which statement about a **Foreign Key** is true?",
        "options": [
          "It automatically creates a duplicate table",
          "It cannot be NULL",
          "It references a primary/unique key in another table to enforce valid relationships (referential integrity)",
          "It must always be unique in the child table"
        ],
        "answerIndex": 2,
        "explanation": "A foreign key (like `loans.member_id`) can repeat many times in the child table and enforces that each value corresponds to a real row in the parent table (`members.member_id`)."
      },
      {
        "id": "m5-17",
        "subtopic": "Grouping Joins",
        "difficulty": "medium",
        "question": "If you run `SELECT * FROM loans l JOIN members m ON l.member_id = m.member_id;`, how many columns appear if `loans` has 7 and `members` has 4?",
        "options": [
          "10",
          "11 (both `member_id` columns appear)",
          "7",
          "4"
        ],
        "answerIndex": 1,
        "explanation": "With `ON` and `SELECT *`, SQL outputs ALL columns from both tables (7 + 4 = 11), including both copies of `member_id`. Select explicit columns instead!"
      },
      {
        "id": "m5-18",
        "subtopic": "Grouping Joins",
        "difficulty": "easy",
        "question": "You want ALL members listed—including members who have **never** borrowed a book (showing 0/NULL). Which join will you need next in Tier II?",
        "options": [
          "`LEFT JOIN`",
          "`CROSS JOIN`",
          "`INNER JOIN`",
          "`SELF JOIN`"
        ],
        "answerIndex": 0,
        "explanation": "`LEFT JOIN` preserves every row from the left table (`members`) and fills unmatched right-table columns with NULLs—essential for finding missing records!"
      }
    ]
  }
];

  const API = { MCQ_PACKS };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.CASEFILE_MCQS = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
