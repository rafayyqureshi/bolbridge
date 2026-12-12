(function (root) {
  "use strict";
  const ignore = new Set(
    (
      "a an and are as at be been but by can could did do does for from has have i if in is it me my of on or please so than that the this to was we were will with would you your am hi hello thanks hey salam " +
      "aap ab ap aur bhi da dein de hain hai hu ho hun hi ka ke ki ko kya kyun kar kr karo karein kaise kab main mera mere meri men mein mujhe mujhay ne nahi nai nahi nahin nhi par pe rahay raha rahi rhe se tak tha thi tu woh ye yeh yr"
    ).split(" "),
  );
  const words = (s) => s.toLowerCase().match(/[a-z]+/g) || [];
  const key = (s) => words(s).join(" ");
  const clean = (s) =>
    typeof s === "string" && s.trim().length <= 800 && /[A-Za-z]{2}/.test(s);
  function terms(s) {
    const unique = [...new Set(words(s).filter((t) => t.length >= 2))];
    const kept = unique.filter((t) => !ignore.has(t));
    // A review must be able to teach a previously unknown short message.
    return kept.length ? kept : unique;
  }
  const add = (map, id, inc) => map.set(id, (map.get(id) || 0) + inc);
  function raw(token) {
    const s = "^" + token + "$";
    const spans = new Set();
    for (let size = 3; size <= 5; size++)
      for (let i = 0; i <= s.length - size; i++)
        spans.add(s.slice(i, i + size));
    const m = new Map([["#" + token, 0.7]]);
    for (const part of spans) m.set(part, 1 / Math.sqrt(spans.size));
    return m;
  }
  function norm(map) {
    let n = 0;
    for (const x of map.values()) n += x * x;
    n = Math.sqrt(n) || 1;
    for (const [k, x] of map) map.set(k, x / n);
    return n;
  }
  function dot(a, b) {
    let score = 0;
    for (const [k, x] of a) score += x * (b.get(k) || 0);
    return score;
  }
  function train(data, feedback = []) {
    const labels = data.routes.length;
    const corrections = new Map();
    for (const row of feedback) {
      if (
        !clean(row.text) ||
        !Number.isInteger(row.label) ||
        row.label < 0 ||
        row.label >= labels
      )
        throw Error("Invalid training label.");
      corrections.set(key(row.text), row);
    }
    const documents = data.train
      .filter((r) => !corrections.has(key(r.text)))
      .concat([...corrections.values()]);
    const df = new Map(),
      cache = new Map();
    function parts(token) {
      if (!cache.has(token)) cache.set(token, raw(token));
      return cache.get(token);
    }
    for (const row of documents) {
      const found = new Set();
      for (const token of terms(row.text))
        for (const id of parts(token).keys()) found.add(id);
      for (const id of found) add(df, id, 1);
    }
    const weight = new Map(
      [...df].map(([k, n]) => [
        k,
        Math.sqrt(Math.log((1 + documents.length) / (1 + n)) + 1),
      ]),
    );
    const fallback = Math.sqrt(Math.log(1 + documents.length) + 1);
    function vector(text) {
      const v = new Map(),
        pieces = [];
      for (const token of terms(text)) {
        const m = new Map();
        for (const [id, x] of cache.get(token) || raw(token)) {
          const a = x * (weight.get(id) || fallback);
          add(v, id, a);
          m.set(id, a);
        }
        pieces.push({ token, m });
      }
      const length = norm(v);
      return { v, length, pieces };
    }
    const classes = data.routes.map(() => ({ center: new Map(), rows: [] }));
    for (const r of documents) {
      const { v } = vector(r.text);
      const c = classes[r.label];
      c.rows.push({ text: r.text, v });
      for (const [k, x] of v) add(c.center, k, x);
    }
    for (const c of classes) norm(c.center);
    function classify(text) {
      const { v, pieces, length } = vector(text);
      const scores = classes
        .map(({ center, rows }, label) => {
          const best = rows
            .map((row) => ({ row, s: dot(row.v, v) }))
            .sort((a, b) => b.s - a.s)[0];
          const rawScore = 0.56 * best.s + 0.44 * dot(v, center);
          const evidence = pieces
            .map(({ token, m }) => ({
              token,
              amount:
                (0.56 * dot(m, best.row.v) + 0.44 * dot(m, center)) / length,
            }))
            .filter((e) => e.amount > 0)
            .sort((a, b) => b.amount - a.amount);
          return { label, rawScore, evidence, neighbor: best.row.text };
        })
        .sort((a, b) => b.rawScore - a.rawScore);
      const total = scores.reduce(
        (sum, r) => sum + Math.exp(10 * r.rawScore),
        0,
      );
      for (const r of scores) r.p = Math.exp(10 * r.rawScore) / total;
      const top = scores[0];
      return {
        scores,
        label: top.rawScore > 1e-8 ? top.label : null,
        score: top.p,
        weak: top.p < 0.6,
      };
    }
    return {
      classify,
      size: documents.length,
      updates: corrections.size,
      features: df.size,
    };
  }
  function evaluate(model, data) {
    const n = data.routes.length;
    const cases = data.holdout.map((row) => ({
      ...row,
      guess: model.classify(row.text).label,
    }));
    const matrix = Array.from({ length: n }, () => Array(n + 1).fill(0));
    let correct = 0;
    for (const row of cases) {
      matrix[row.label][row.guess ?? n]++;
      if (row.label === row.guess) correct++;
    }
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const support = matrix[i].reduce((a, b) => a + b, 0);
      const predicted = matrix.reduce((s, row) => s + row[i], 0);
      sum += (2 * matrix[i][i]) / (support + predicted || 1);
    }
    return {
      matrix,
      cases,
      correct,
      accuracy: correct / cases.length,
      macroF1: sum / n,
    };
  }
  function parseBatch(str, slots) {
    if (typeof str !== "string") throw Error("Paste plain text.");
    const rows = str
      .split(/\r\n|\n|\r/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!rows.length) throw Error("Add at least one message.");
    if (rows.length > slots)
      throw Error(
        "There is room for " + slots + " more tickets in this session.",
      );
    const bad = rows.findIndex((s) => !clean(s));
    if (bad !== -1)
      throw Error(
        "Message " +
          (bad + 1) +
          " must contain a word in Latin letters and be at most 800 characters.",
      );
    return rows;
  }
  function csv(rows) {
    const quote = (v) => {
      const value = String(v ?? "");
      return (
        '"' +
        (/^[\s\u0000-\u001f]*[=+@-]/.test(value) ? "'" : "") +
        value.replaceAll('"', '""') +
        '"'
      );
    };
    return rows.map((r) => r.map(quote).join(",")).join("\r\n");
  }
  const engine = { train, evaluate, parseBatch, csv, clean, key };
  if (typeof module !== "undefined") module.exports = engine;
  else root.TLEngine = engine;
})(globalThis);
