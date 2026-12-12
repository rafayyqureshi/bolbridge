panel(
  "Suggested handoffs",
  '<div class="list" id="queue"></div>',
  btn("export", "↓  Masked handoff") + btn("sample", "Example"),
  '<h2>Message inbox</h2><label>English or Roman Urdu<textarea id="msg" rows="8" maxlength="7000"></textarea></label>' +
    btn("run", "Split & route", true) +
    '<p class="note">Each clause gets a suggested team. Confirm uncertain routes and check for identifying details before sharing the export.</p>',
);
const model = TLEngine.train(TLData),
  teams = TLData.routes;
let rows;
function run() {
  note("");
  el("export").disabled = true;
  el("queue").innerHTML = "";
  text("status", "Waiting for text");
  try {
    rows = Core.split(el("msg").value).map((t) => {
      let pred = model.classify(t),
        pick = pred.scores[0];
      return {
        text: t,
        label: pred.weak ? -1 : pick.label,
        pick,
        weak: pred.weak,
      };
    });
    el("queue").innerHTML = rows
      .map(
        ({ text: t, label: dest, pick, weak }, i) =>
          '<div class="item"><b>0' +
          (i + 1) +
          "  /  " +
          esc(Core.mask(t)) +
          "</b><p>" +
          esc(teams[pick.label][0]) +
          " · " +
          Math.round(pick.p * 100) +
          "% model score" +
          (weak ? " · Check manually" : "") +
          '</p><label>Assign to<select data-i="' +
          i +
          '">' +
          ["Manual review", ...teams.map((t) => t[2])]
            .map(
              (s, j) =>
                '<option value="' +
                (j - 1) +
                '" ' +
                (dest === j - 1 ? "selected" : "") +
                ">" +
                esc(s) +
                "</option>",
            )
            .join("") +
          "</select></label></div>",
      )
      .join("");
    update();
    el("export").disabled = false;
  } catch (e) {
    note(e.message);
  }
}
function update() {
  text(
    "status",
    rows.length +
      " items · " +
      rows.filter((r) => r.label < 0).length +
      " to review",
  );
}
el("queue").onchange = (e) => {
  rows[+e.target.dataset.i].label = +e.target.value;
  update();
};
el("run").onclick = run;
el("msg").oninput = () => {
  el("export").disabled = true;
  text("status", "Message changed");
};
el("export").onclick = () =>
  save("handoff.json", JSON.stringify(Core.group(rows, teams), null, 2));
el("sample").onclick = () => {
  el("msg").value =
    "Mera card do baar charge hua aur parcel abhi tak nahi aya.\nPlease change my shipping address for #RQ234.\nMujhe password reset karna hai.";
  run();
};
el("sample").click();
