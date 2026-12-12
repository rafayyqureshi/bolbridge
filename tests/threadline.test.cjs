"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../web/corpus.js");
const E = require("../web/engine.js");
const model = E.train(D);
const close = (a, b, tol = 1e-10) =>
  assert.ok(Math.abs(a - b) < tol, `${a} differs from ${b}`);

test("each fixed split is balanced and has no identical normalized messages", () => {
  assert.equal(D.routes.length, 6);
  for (const [rows, n] of [
    [D.train, 16],
    [D.holdout, 6],
  ]) {
    D.routes.forEach((_, label) => {
      for (const lang of ["English", "Roman Urdu"]) {
        assert.equal(
          rows.filter((r) => r.label === label && r.lang === lang).length,
          n,
        );
      }
    });
  }
  const keys = D.train.concat(D.holdout).map((r) => E.key(r.text));
  assert.equal(new Set(keys).size, 264);
  assert.equal(model.size, 192);
  assert.equal(model.features, 3951);
});
test("fixed baseline reproduces the complete confusion matrix and both language totals", () => {
  const r = E.evaluate(model, D);
  assert.deepEqual(r.matrix, [
    [9, 0, 0, 2, 1, 0, 0],
    [0, 10, 0, 2, 0, 0, 0],
    [1, 1, 7, 3, 0, 0, 0],
    [1, 1, 1, 9, 0, 0, 0],
    [0, 1, 0, 0, 11, 0, 0],
    [0, 0, 1, 1, 0, 10, 0],
  ]);
  assert.equal(r.correct, 56);
  close(r.accuracy, 56 / 72);
  close(r.macroF1, 0.7826204322081383);
  for (const lang of ["English", "Roman Urdu"])
    assert.equal(
      r.cases.filter((c) => c.lang === lang && c.guess === c.label).length,
      28,
    );
});
test("handles case, punctuation, non-standard Roman Urdu spelling, and English subword overlap", () => {
  const checks = [
    ["MY CARD was CHARGED twice!", 0],
    ["chargd twise", 0],
    ["Mera parcell kab aye ga?", 1],
    ["meray paisey waps kar do", 2],
    ["order cancel krna hai", 3],
    ["mera pasword bhul gya", 4],
    ["shirt ka size chart", 5],
  ];
  for (const [text, expected] of checks)
    assert.equal(model.classify(text).label, expected, text);
  const first = model.classify("charged twice");
  const repeated = model.classify("twice, charged! twice charged.");
  for (const [i, r] of first.scores.entries()) close(r.p, repeated.scores[i].p);
});
test("scores sum to one, rankings are monotone, token contributions conserve raw score", () => {
  for (const text of [
    ...D.samples.map((s) => s[3]),
    ...D.holdout.map((r) => r.text),
    "zzzzzz",
    "",
  ]) {
    const p = model.classify(text);
    close(
      p.scores.reduce((s, r) => s + r.p, 0),
      1,
    );
    assert.equal(p.weak, p.score < 0.6);
    assert.equal(p.scores.length, D.routes.length);
    for (const [i, r] of p.scores.entries()) {
      assert.ok(r.rawScore >= 0 && r.rawScore < 1 + 1e-10);
      if (i) assert.ok(r.p <= p.scores[i - 1].p);
      close(
        r.rawScore,
        r.evidence.reduce((sum, t) => sum + t.amount, 0),
      );
      assert.ok(
        D.train.some((x) => x.text === r.neighbor && x.label === r.label),
      );
    }
  }
});
test("no overlap produces an abstention instead of assigning a category from a six-way tie", () => {
  for (const text of ["", "!!!!", "zzzzzzzz", "99999"]) {
    const p = model.classify(text);
    assert.equal(p.label, null);
    assert.equal(p.weak, true);
  }
});
test("correction affects a distinct related request without overwriting the frozen baseline", () => {
  const text = D.samples[2][3];
  const related = "Shoes ka size chota hai. Doosra size mil jaye ga?";
  const before = model.classify(text);
  assert.equal(before.label, 3);
  assert.ok(before.weak);
  const adjusted = E.train(D, [{ text, label: 2 }]);
  assert.equal(adjusted.size, 193);
  assert.equal(adjusted.classify(text).label, 2);
  const returnShare = (m) =>
    m.classify(related).scores.find((s) => s.label === 2).p;
  assert.ok(returnShare(adjusted) - returnShare(model) > 0.3);
  assert.deepEqual(model.classify(text), before);
});
test("repeated corrections replace rather than duplicate examples and restore on rebuild", () => {
  const text = D.train[0].text;
  const m = E.train(D, [
    { text, label: 5 },
    { text: text.toUpperCase() + "!", label: 1 },
  ]);
  assert.equal(m.updates, 1);
  assert.equal(m.size, 192);
  assert.equal(m.classify(text).label, 1);
  assert.equal(E.train(D, []).classify(text).label, 0);
  assert.throws(() => E.train(D, [{ text, label: 6 }]), /Invalid/);
  assert.throws(() => E.train(D, [{ text: "", label: 1 }]), /Invalid/);
});
test("batch validation is atomic and constrained by session capacity and character length", () => {
  assert.deepEqual(E.parseBatch(" hello \r\n\n world! \rabc ", 3), [
    "hello",
    "world!",
    "abc",
  ]);
  assert.throws(() => E.parseBatch("hello\nworld", 1), /room/);
  assert.throws(() => E.parseBatch("hello\n123", 5), /Message 2/);
  assert.throws(() => E.parseBatch("x".repeat(801), 1), /800/);
  assert.throws(() => E.parseBatch("    ", 1), /at least/);
  assert.ok(E.clean("A".repeat(800)));
  assert.ok(!E.clean("12345"));
});
test("CSV escapes embedded quotes, commas, line breaks and formula-like prefixes", () => {
  const str = E.csv([
    ["a,b", 'say "hi"', "x\ny"],
    ["=test", "+abc", "   @user", "-foo"],
  ]);
  assert.equal(
    str,
    `"a,b","say ""hi""","x\ny"\r\n"'=test","'+abc","'   @user","'-foo"`,
  );
});
