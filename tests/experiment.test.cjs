const test = require("node:test"),
  assert = require("node:assert/strict"),
  C = require("../web/core.js");
test("splits a bilingual message", () => {
  assert.equal(
    C.split("Card charge hua aur parcel nahi aya. Also change address.").length,
    3,
  );
});
test("redacts exports", () => {
  assert.deepEqual(
    C.group([{ label: -1, text: "test@example.com 03001234567 #ABC123" }], []),
    { "Manual review": ["[email] [number] [reference]"] },
  );
});
