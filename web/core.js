const Core = (() => {
  function mask(s) {
    return s
      .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[email]")
      .replace(/(?:\+?\d[\d ()-]{5,}\d)/g, "[number]")
      .replace(/#[A-Z\d-]{3,}/gi, "[reference]");
  }
  function split(s) {
    const rows = s
      .split(
        /(?:[!?;\n]+|\.\s+|,\s+|\s+(?:and|also|plus|aur|lekin|magar|but|or phir)\s+)/i,
      )
      .map((t) => t.trim())
      .filter((t) => /[A-Za-z]/.test(t));
    if (!rows.length || rows.length > 30 || rows.some((t) => t.length > 800))
      throw Error("Use 1 to 30 short requests in English or Roman Urdu.");
    return rows;
  }
  function group(rows, routes) {
    const batches = {};
    for (let r of rows) {
      let key = routes[r.label]?.[2] ?? "Manual review";
      (batches[key] ??= []).push(mask(r.text));
    }
    return batches;
  }
  return { mask, split, group };
})();
if (typeof module !== "undefined") module.exports = Core;
