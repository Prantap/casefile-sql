(function (root) {
  let sqlRuntimePromise = null;

  async function getSqlRuntime() {
    if (sqlRuntimePromise) return sqlRuntimePromise;
    sqlRuntimePromise = (async () => {
      if (typeof root.initSqlJs !== 'function') {
        throw new Error('SQLite runtime (sql.js) failed to load.');
      }
      // If using sql-asm.js (no wasm needed), locateFile is ignored cleanly.
      const isAsm = !!root.__CASEFILE_USE_ASM__;
      return root.initSqlJs(
        isAsm
          ? {}
          : {
              locateFile: file => `vendor/${file}`,
            }
      );
    })();
    return sqlRuntimePromise;
  }

  async function createCaseDatabase(caseData) {
    const SQL = await getSqlRuntime();
    const db = new SQL.Database();
    db.run('PRAGMA foreign_keys = ON;');
    db.run(caseData.schemaSql);
    db.run(caseData.seedSql);
    return db;
  }

  function getSchemaInfo(db) {
    const tablesRes = db.exec(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid;"
    );
    const names = tablesRes.length ? tablesRes[0].values.map(r => r[0]) : [];
    const schema = [];

    for (const name of names) {
      const colsRes = db.exec(`PRAGMA table_info("${name}");`);
      const fksRes = db.exec(`PRAGMA foreign_key_list("${name}");`);
      const countRes = db.exec(`SELECT COUNT(*) FROM "${name}";`);
      const fkSet = new Set(fksRes.length ? fksRes[0].values.map(r => r[3]) : []);
      const columns = colsRes.length
        ? colsRes[0].values.map(r => ({
            name: r[1],
            type: r[2] || 'TEXT',
            notNull: r[3] === 1,
            pk: r[5] > 0,
            fk: fkSet.has(r[1]),
          }))
        : [];
      schema.push({
        name,
        rowCount: countRes.length ? countRes[0].values[0][0] : 0,
        columns,
      });
    }
    return schema;
  }

  function stripCommentsAndStrings(sql) {
    return sql
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/--[^\n]*/g, ' ')
      .replace(/'(?:''|[^'])*'/g, "''");
  }

  function detectConcepts(sql, schema) {
    const clean = stripCommentsAndStrings(sql).toUpperCase();
    const found = new Set();

    if (/\bSELECT\b/.test(clean)) found.add('select');
    if (/\bDISTINCT\b/.test(clean)) found.add('distinct');
    if (/\bWHERE\b/.test(clean)) found.add('where');
    if (/\bORDER\s+BY\b|\bLIMIT\b/.test(clean)) found.add('order_limit');
    if (/\bSQLITE_MASTER\b|\bPRAGMA\s+TABLE_INFO\b/.test(clean)) found.add('introspect');
    if (/\bLIKE\b|\bGLOB\b/.test(clean)) found.add('like');
    if (/\bBETWEEN\b|\bIN\s*\(/.test(clean)) found.add('between_in');
    if (/\bIS\s+(NOT\s+)?NULL\b/.test(clean)) found.add('nulls');
    if (/\b(LOWER|UPPER|SUBSTR|SUBSTRING)\s*\(/.test(clean)) found.add('string_funcs');
    if (/\b(TRIM|LTRIM|RTRIM|REPLACE|LENGTH)\s*\(/.test(clean)) found.add('text_cleanup');
    if (/\bAS\s+[A-Z0-9_"]+|\bOFFSET\s+\d+/.test(clean)) found.add('alias_offset');
    if (/\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/.test(clean)) found.add('aggregates');
    if (/\bGROUP\s+BY\b|\bHAVING\b/.test(clean)) found.add('group_having');
    if (/\bLEFT\s+(OUTER\s+)?JOIN\b/.test(clean)) found.add('left_join');
    if (/(?<!LEFT\s)(?<!LEFT\sOUTER\s)\bJOIN\b/.test(clean)) found.add('inner_join');
    if (/\bCASE\b[\s\S]*\bWHEN\b/.test(clean)) found.add('case_when');
    if (/\b(COALESCE|NULLIF|IFNULL)\s*\(/.test(clean)) found.add('coalesce');
    if (/\b(UNION|INTERSECT|EXCEPT)\b/.test(clean)) found.add('set_ops');
    if (/\bWITH\s+RECURSIVE\b/.test(clean)) {
      found.add('recursive_cte');
      found.add('cte');
    } else if (/\bWITH\s+[A-Z0-9_]+\s*(\([^)]*\))?\s+AS\s*\(/.test(clean)) {
      found.add('cte');
    }
    if (/\b(ROW_NUMBER|RANK|DENSE_RANK|NTILE)\s*\(\s*\)\s+OVER\b/.test(clean) || /\bOVER\s*\([\s\S]*PARTITION\s+BY\b/.test(clean)) {
      found.add('window_rank');
    }
    if (/\b(LAG|LEAD|FIRST_VALUE|LAST_VALUE)\s*\(/.test(clean) || /\bSUM\s*\([^)]*\)\s+OVER\b/.test(clean)) {
      found.add('window_offset');
    }
    if (/\b(NOT\s+)?EXISTS\s*\(/.test(clean)) found.add('exists');

    // Subquery detection (more than one SELECT outside plain UNION/INTERSECT/EXCEPT)
    const selectCount = (clean.match(/\bSELECT\b/g) || []).length;
    if (selectCount >= 2 && !found.has('cte') && !found.has('set_ops')) {
      found.add('subquery');
    } else if (/\b(IN|ANY|ALL|>|<|=)\s*\(\s*SELECT\b/.test(clean)) {
      found.add('subquery');
    }

    // Self-JOIN detection: same table name joined directly against itself (e.g. FROM staff a JOIN staff b)
    if (schema && schema.length) {
      for (const tbl of schema) {
        const directRx = new RegExp(`\\bFROM\\s+${tbl.name}\\b[^;]*?\\bJOIN\\s+${tbl.name}\\b`, 'i');
        // Exclude cases where a subquery/EXISTS opened in between
        const m = clean.match(directRx);
        if (m && !/\(\s*SELECT\b/i.test(m[0])) {
          found.add('self_join');
          break;
        }
      }
    }

    return Array.from(found);
  }

  function levenshtein(a, b) {
    a = a.toLowerCase();
    b = b.toLowerCase();
    const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
        );
      }
    }
    return dp[a.length][b.length];
  }

  function translateError(message, schema) {
    const allTables = schema.map(t => t.name);
    const allCols = [];
    schema.forEach(t => t.columns.forEach(c => allCols.push({ table: t.name, name: c.name })));

    let match;
    if ((match = message.match(/no such column:\s*(?:[\w]+\.)?([\w]+)/i))) {
      const bad = match[1];
      let best = null;
      let bestD = 99;
      for (const c of allCols) {
        const d = levenshtein(bad, c.name);
        if (d < bestD && d <= 3) {
          bestD = d;
          best = c;
        }
      }
      return best
        ? `Column "${bad}" does not exist. Did you mean "${best.table}.${best.name}"? Click any column in the Schema/ERD panel to insert it directly.`
        : `Column "${bad}" was not found in the referenced tables. Check spelling or inspect the Schema tab.`;
    }

    if ((match = message.match(/no such table:\s*([\w]+)/i))) {
      const bad = match[1];
      let best = null;
      let bestD = 99;
      for (const t of allTables) {
        const d = levenshtein(bad, t);
        if (d < bestD && d <= 3) {
          bestD = d;
          best = t;
        }
      }
      return best
        ? `Table "${bad}" doesn't exist in this case database. Did you mean "${best}"?`
        : `Table "${bad}" isn't in this database. Available tables: ${allTables.join(', ')}.`;
    }

    if ((match = message.match(/ambiguous column name:\s*([\w.]+)/i))) {
      return `Column "${match[1]}" exists in more than one joined table. Prefix it with a table alias (for example, p.${match[1].split('.').pop()}).`;
    }

    if (/misuse of aggregate/i.test(message)) {
      return 'Aggregate functions like COUNT(), SUM(), or AVG() cannot go inside WHERE. Move that condition into HAVING (after GROUP BY) or wrap it in a CTE.';
    }

    if (/syntax error/i.test(message)) {
      return 'Check for missing commas between columns, unclosed quotes (\'), stray semicolons, or clauses out of order (SELECT → FROM → JOIN → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT).';
    }

    if (/foreign key/i.test(message)) {
      return 'This case database is best explored with read-only SELECT queries.';
    }

    return 'Review your table names, column aliases, and SQL clause order.';
  }

  function runQuery(db, sql, schema) {
    const trimmed = sql.trim();
    if (!trimmed) {
      return { ok: false, error: 'Write a SQL query first.', tip: 'Try: SELECT name FROM sqlite_master WHERE type = \'table\';' };
    }
    const t0 = performance.now();
    try {
      const results = db.exec(trimmed);
      const elapsedMs = Math.max(0.1, +(performance.now() - t0).toFixed(2));
      const last = results.length ? results[results.length - 1] : { columns: [], values: [] };
      return {
        ok: true,
        columns: last.columns,
        values: last.values,
        elapsedMs,
        detectedConcepts: detectConcepts(trimmed, schema),
        allResultsCount: results.length,
      };
    } catch (err) {
      return {
        ok: false,
        error: err.message || String(err),
        tip: translateError(err.message || '', schema),
      };
    }
  }

  function runExplain(db, sql) {
    const cleaned = sql.trim().replace(/;+\s*$/, '');
    if (!cleaned) return { ok: false, error: 'Write a query to inspect its plan.' };
    try {
      const res = db.exec(`EXPLAIN QUERY PLAN ${cleaned}`);
      const last = res.length ? res[0] : { columns: [], values: [] };
      return { ok: true, columns: last.columns, values: last.values };
    } catch (err) {
      return { ok: false, error: err.message || String(err) };
    }
  }

  function normVal(v) {
    if (v === null || v === undefined) return '<<NULL>>';
    if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
    const s = String(v).trim().toLowerCase();
    // Normalize numeric strings so "14.0" matches "14"
    if (/^-?\d+(\.\d+)?$/.test(s)) {
      return String(Math.round(parseFloat(s) * 1000) / 1000);
    }
    return s;
  }

  /**
   * Flexible forensic result verifier:
   * - Order-independent across rows
   * - Allows extra helpful columns in user's SELECT
   * - Allows renamed aliases as long as every expected row's key cell values appear in a matching user row!
   */
  function verifyCheckpoint(db, userResult, checkpoint) {
    if (!userResult || !userResult.ok) {
      return { passed: false, message: 'Run a valid SQL query first before checking.' };
    }
    const expRes = db.exec(checkpoint.checkQuery);
    if (!expRes.length || !expRes[0].values.length) {
      return { passed: false, message: 'Internal checkpoint reference returned empty.' };
    }
    const expRows = expRes[0].values;
    const userRows = userResult.values;

    if (!userRows.length) {
      return {
        passed: false,
        message: 'Your query returned 0 rows. Double-check your WHERE filters or JOIN keys.',
      };
    }

    const userNormSets = userRows.map(row => new Set(row.map(normVal)));

    // Check every expected row can be matched to a distinct user row containing all expected cell values
    const used = new Set();
    let matchedCount = 0;

    for (const eRow of expRows) {
      const eNorm = eRow.map(normVal);
      const matchIdx = userNormSets.findIndex((uSet, idx) => {
        if (used.has(idx)) return false;
        return eNorm.every(val => uSet.has(val));
      });
      if (matchIdx !== -1) {
        used.add(matchIdx);
        matchedCount++;
      }
    }

    if (matchedCount === expRows.length && userRows.length === expRows.length) {
      return {
        passed: true,
        exact: true,
        message: `Checkpoint verified! Returned the exact ${expRows.length} expected record(s).`,
      };
    }

    if (matchedCount === expRows.length && userRows.length > expRows.length) {
      // Generous pass? Let's require reasonably tight filtering unless it's way too broad!
      if (userRows.length <= expRows.length + 5) {
        return {
          passed: true,
          exact: false,
          message: `Checkpoint verified! Your result contains the exact evidence (you returned ${userRows.length} rows instead of ${expRows.length} — try tightening WHERE/LIMIT next time).`,
        };
      }
      return {
        passed: false,
        message: `You surfaced the right clue, but your result is too broad (${userRows.length} rows vs expected ${expRows.length}). Narrow it down with WHERE, HAVING, or LIMIT!`,
      };
    }

    return {
      passed: false,
      message: `Matched ${matchedCount} of ${expRows.length} expected evidence row(s). Check required columns (${(checkpoint.keyColumns || []).join(', ')}) and filters.`,
    };
  }

  const API = {
    getSqlRuntime,
    createCaseDatabase,
    getSchemaInfo,
    detectConcepts,
    translateError,
    runQuery,
    runExplain,
    verifyCheckpoint,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.CASEFILE_ENGINE = API;
  }
})(typeof window !== 'undefined' ? window : globalThis);
