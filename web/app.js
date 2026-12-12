(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const D = TLData,
    E = TLEngine,
    base = E.train(D);
  const routes = D.routes,
    limit = 100;
  const modal = $("modal");
  const esc = (str) =>
    String(str).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const ico = (name, size = 17) =>
    `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.outerHTML = ico(el.dataset.icon)));
  const routesPalette = [
    ["#e6f1ff", "#2b5997"],
    ["#f1eaff", "#6b46a2"],
    ["#ffece1", "#974920"],
    ["#fbe7ef", "#99456f"],
    ["#e8ebfc", "#4857a8"],
    ["#fff3d4", "#805e08"],
  ];
  const avatarPalette = [
    ["#ece5fc", "#614aa4"],
    ["#dcecff", "#316699"],
    ["#ffe4db", "#a55337"],
    ["#d8f3ec", "#206e63"],
    ["#ffeacc", "#92612e"],
    ["#f8e0ea", "#9c4971"],
  ];
  const paint = (pair) => `style="--bg:${pair[0]};--ink:${pair[1]}"`;
  const pct = (n) => Math.round(100 * n) + "%";
  const labelName = (i) => (i == null ? "Unclear" : routes[i][0]);
  const pill = (i) =>
    i == null
      ? '<span class="pill">Unclear</span>'
      : `<span class="pill" ${paint(routesPalette[i])}>${ico(routes[i][1], 14)}${labelName(i)}</span>`;
  const flag = (t) =>
    t.label != null
      ? `<span class="pill mint">${ico("check", 13)}Reviewed</span>`
      : t.pred.weak
        ? '<span class="pill amber">Low confidence</span>'
        : "";
  const avatar = (t) =>
    `<span class="avatar" ${paint(avatarPalette[(t.id - 1042) % 6])}>${
      t.sample
        ? t.name
            .split(" ")
            .map((n) => n[0])
            .join("")
        : ico("user-round")
    }</span>`;
  const selectOpts = (value, any = "") =>
    `${any ? '<option value="-1">' + any + "</option>" : ""}${routes.map(([name], i) => `<option value="${i}" ${i === value ? "selected" : ""}>${name}</option>`).join("")}`;
  const phone = window.matchMedia("(max-width:800px)");
  let rows = [],
    model = base,
    report,
    filter = -1,
    tab = 0,
    selected,
    visible = [],
    seq = 1042,
    noticeTimer;
  function notify(s) {
    $("notice").textContent = s;
    $("notice").hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => ($("notice").hidden = true), 3400);
  }
  function resetState() {
    seq = 1042;
    model = base;
    rows = D.samples.map(([name, subject, lang, text]) => ({
      id: seq++,
      name,
      subject,
      lang,
      text,
      sample: true,
      label: null,
      pred: base.classify(text),
    }));
    selected = rows[0];
    clearSearch();
    $("workspace").classList.remove("showDetail");
  }
  function clearSearch() {
    tab = 0;
    filter = -1;
    $("q").value = "";
    $("queue").scrollTop = 0;
  }
  function refit() {
    model = E.train(
      D,
      rows.filter((r) => r.label != null),
    );
    for (const row of rows)
      if (row.label == null) row.pred = model.classify(row.text);
  }
  function synced(t) {
    const id = E.key(t.text);
    return rows.filter((row) => E.key(row.text) === id);
  }
  function review(t, label) {
    const same = synced(t);
    for (const row of same) row.label = label;
    refit();
    render();
    if (!selected) $("workspace").classList.remove("showDetail");
    notify(
      label == null
        ? "Review undone. Model retrained."
        : `${same.length > 1 ? same.length + " matching tickets" : t.subject.slice(0, 26) + (t.subject.length > 26 ? "…" : "")} · ${labelName(label)} saved. Model retrained.`,
    );
  }
  function fillQueue() {
    $("ticketCount").textContent = rows.length;
    $("filter").classList.toggle("filtered", filter >= 0);
    $("filter").title =
      filter >= 0 ? "Filtered to " + labelName(filter) : "Filter by route";
    let q = $("q").value.trim().toLowerCase();
    const hits = rows.filter(
      (t) =>
        (filter < 0 || (t.label ?? t.pred.label) === filter) &&
        [
          t.name,
          t.subject,
          t.text,
          t.lang,
          "#TL-" + t.id,
          labelName(t.label ?? t.pred.label),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
    );
    const sets = [
      hits,
      hits.filter((t) => t.label == null && t.pred.weak),
      hits.filter((t) => t.label != null),
    ];
    $("tabs").innerHTML = sets
      .map(
        (list, i) =>
          `<button data-tab="${i}" aria-pressed="${tab === i}" class="${tab === i ? "selected" : ""}">${["All", "Low confidence", "Reviewed"][i]} <span>${list.length}</span></button>`,
      )
      .join("");
    visible = sets[tab];
    if (!visible.includes(selected)) selected = visible[0];
    $("queue").innerHTML =
      visible
        .map(
          (
            t,
          ) => `<button class="ticket ${t === selected ? "current" : ""}" aria-current="${t === selected}" data-id="${t.id}">
    ${avatar(t)}<span class="summary">
    <span class="name"><span>${esc(t.name)}</span><small>#TL-${t.id}</small></span>
    <span class="subject">${esc(t.subject)}</span>
    <span class="between">${pill(t.label ?? t.pred.label)}
    ${t.label != null ? `<span class="rowEnd done">${ico("check-check", 14)} Reviewed</span>` : `<span class="rowEnd ${t.pred.weak ? "warn" : ""}">${t.pred.label == null ? "Unclear" : pct(t.pred.score)}</span>`}</span></span>
  </button>`,
        )
        .join("") ||
      `<div class="empty">${q || filter >= 0 ? "No matching tickets." : tab === 2 ? "Confirm a route to see it here." : "No low-confidence tickets."}<button class="secondary" data-action="clear">Show all tickets</button></div>`;
  }
  function ring(p) {
    const degrees = p.label == null ? 0 : p.score * 360;
    const ticks = Array.from(
      { length: 60 },
      (_, i) =>
        `<path transform="rotate(${i * 6} 70 70)" d="M70 1v5" stroke="${i * 6 < degrees ? "#47b19a" : "#cce0dc"}" stroke-width="1.45"/>`,
    ).join("");
    return `<div class="gauge"><svg viewBox="0 0 140 140" aria-hidden="true">${ticks}<circle cx="70" cy="70" r="54" fill="white" stroke="#dcedea" stroke-width="10"/>
    ${degrees ? `<circle cx="70" cy="70" r="54" fill="none" stroke="#078979" stroke-width="10" stroke-linecap="round" transform="rotate(-90 70 70)" pathLength="100" stroke-dasharray="${p.score * 100} 100"/>` : ""}</svg>
    <div class="value">${p.label == null ? "—" : pct(p.score)}<small>Confidence</small></div>
    <b>${labelName(p.label)}</b></div>`;
  }
  function bars(p) {
    return `<div class="ranks">${p.scores
      .map(
        ({
          label,
          p: mass,
        }) => `<div class="rank"><span class="scoreLabel">${ico(routes[label][1], 15)}${labelName(label)}</span>
    <span class="track"><span class="bar" style="width:${p.label == null ? 0 : mass * 100}%"></span></span><strong>${p.label == null ? "—" : pct(mass)}</strong></div>`,
      )
      .join("")}</div>`;
  }
  function messageHTML(text, signals) {
    const active = new Set(signals.map((x) => x.token));
    return text
      .split(/([A-Za-z]+)/)
      .map((part) =>
        active.has(part.toLowerCase())
          ? `<mark>${esc(part)}</mark>`
          : esc(part),
      )
      .join("");
  }
  function render() {
    fillQueue();
    const t = selected;
    if (!t) {
      $("detail").innerHTML =
        `<div class="empty">${ico("messages-square", 32)} Select a ticket to inspect its prediction.</div>`;
      return;
    }
    const p = t.pred,
      idx = visible.indexOf(t),
      reviewed = t.label != null;
    const signals = p.scores[0].evidence
      .slice(0, 4)
      .filter((e) => e.amount >= p.scores[0].rawScore * 0.06);
    const team = t.label ?? p.label;
    const copies = synced(t).length;
    $("detail").innerHTML = `
    <div class="ticketHead">
      <div class="between"><button class="icon small" id="back" title="Back to inbox" aria-label="Back to inbox">${ico("chevron-left", 19)}</button>
      #TL-${t.id} <span class="pill tags">${t.sample ? "Sample" : t.batch ? "Batch" : "Manual"}</span>${flag(t)}</div>
      <div class="tools"><span>${idx + 1} of ${visible.length}</span>
      <button class="icon small" id="prev" aria-label="Previous ticket" title="Previous ticket" ${idx === 0 ? "disabled" : ""}>${ico("chevron-left")}</button>
      <button class="icon small" id="next" aria-label="Next ticket" title="Next ticket" ${idx === visible.length - 1 ? "disabled" : ""}>${ico("chevron-right")}</button></div>
    </div>
    <h2>${esc(t.title || t.subject)}</h2>
    <div class="byline">${avatar(t)}${esc(t.name)} ${t.lang ? `<small>·</small><small>${esc(t.lang)}</small>` : ""}</div>
    <div class="message">${messageHTML(t.text, signals)}</div>
    <div class="analysis">
      <div class="cardTitle"><h3>${ico("sparkles", 18)}${reviewed ? "Before review" : "Suggested route"}</h3>
      <button class="text" id="explain">${ico("circle-help", 15)}Why this?</button></div>
      <div class="visual">${ring(p)}${bars(p)}</div>
      <div class="evidence">${signals.length ? `Key terms ${signals.map(({ token }) => `<span class="pill white" title="${esc(token)}">${esc(token)}</span>`).join("")}` : "No vocabulary match. Choose a route manually."}</div>
    </div>
    <div class="actions">
      <label for="route">${reviewed ? "Saved route" : "Route to"}</label>
      <select id="route">${selectOpts(team, team == null ? "Choose a route" : "")}</select>
      ${reviewed ? `<button class="secondary" id="undo" title="Undo review">${ico("rotate-ccw")}Undo</button>` : ""}
      <button class="primary" id="train"></button>
    </div>
    <p class="hint">${copies > 1 ? `This decision applies to all ${copies} matching messages. ` : ""}${reviewed ? "Your label is in the session model. The chart keeps the original prediction." : "Confirm or change the route to retrain the model for unreviewed tickets."}</p>`;
    $("back").onclick = () => {
      $("workspace").classList.remove("showDetail");
      window.scrollTo(0, 0);
    };
    $("next").onclick = () => openTicket(visible[idx + 1]);
    $("prev").onclick = () => openTicket(visible[idx - 1]);
    $("explain").onclick = () => explain(t);
    $("route").onchange = () => {
      const label = Number($("route").value);
      $("train").disabled = label < 0 || t.label === label;
      $("train").innerHTML =
        ico("check", 18) +
        (reviewed
          ? "Update & train"
          : label === p.label || label < 0
            ? "Confirm & train"
            : "Correct & train");
    };
    $("route").onchange();
    $("train").onclick = () => review(t, Number($("route").value));
    if (reviewed) $("undo").onclick = () => review(t, null);
  }
  function openTicket(t) {
    if (!t) return;
    selected = t;
    $("workspace").classList.add("showDetail");
    render();
    if (phone.matches) {
      window.scrollTo({ top: $("workspace").offsetTop - 8 });
      $("back").focus({ preventScroll: true });
    } else {
      const active = $("queue").querySelector(".current"),
        box = $("queue");
      const b = box.getBoundingClientRect(),
        a = active.getBoundingClientRect();
      active.focus({ preventScroll: true });
      if (a.top < b.top) box.scrollTop += a.top - b.top;
      if (a.bottom > b.bottom) box.scrollTop += a.bottom - b.bottom;
    }
  }
  function show(title, html, submitLabel, callback) {
    modal.innerHTML = `<form id="entry">
    <div class="between"><h2 id="modalTitle">${title}</h2><button type="button" class="icon small" data-close aria-label="Close">${ico("x")}</button></div>
    ${html}<div role="alert" id="error" class="alert"></div>
    <div class="buttons">${callback ? '<button class="secondary" data-close type="button">Cancel</button>' : ""}<button id="submit" class="primary">${submitLabel}</button></div>
  </form>`;
    modal
      .querySelectorAll("[data-close]")
      .forEach((b) => (b.onclick = () => modal.close()));
    $("entry").onsubmit = (ev) => {
      ev.preventDefault();
      try {
        if (callback) callback();
        modal.close();
      } catch (err) {
        $("error").textContent = err.message;
      }
    };
    modal.showModal();
  }
  function explain(t) {
    const p = t.pred,
      best = p.scores[0];
    show(
      "Prediction details",
      `
    <p>Threadline compares groups of letters and whole words with labeled tickets. It combines the closest example in each route with that route’s average pattern.</p>
    ${
      p.label != null
        ? `<h3>Closest ${labelName(p.label)} example</h3>
    <blockquote>${esc(best.neighbor)}</blockquote>
    <h3>Word contributions</h3>
    <p>Up to eight words are shown as shares of the winning route’s raw similarity.</p>
    ${best.evidence
      .slice(0, 8)
      .map(
        (x) =>
          `<div class="explainLine"><span title="${esc(x.token)}">${esc(x.token)}</span><i style="width:${(100 * x.amount) / best.rawScore}%"></i>${pct(x.amount / best.rawScore)}</div>`,
      )
      .join("")}`
        : "<p>No matching terms were found in the model vocabulary.</p>"
    }
    <p>The confidence score compares all six routes. It is uncalibrated and can be wrong. Scores below 60% are flagged for review.</p>`,
      "Done",
    );
  }
  function newTickets(batch) {
    if (rows.length >= limit) {
      notify("The inbox is full. Export your work and reset to start again.");
      return;
    }
    show(
      batch ? "Import tickets" : "New ticket",
      `
    <p>${batch ? "Paste one message per line or choose a plain text file." : "Write a support message in English or Roman Urdu."} Use fictional details only. You can add ${limit - rows.length} more tickets.</p>
    ${batch ? `<label for="file">Plain text file, up to 250 KB</label><input type="file" id="file" accept=".txt,text/plain">` : `<label for="subject">Subject (optional)</label><input id="subject" maxlength="100" placeholder="Short title for the inbox">`}
    <label for="message">${batch ? "Messages" : "Message"}</label>
    <textarea id="message" autofocus maxlength="${batch ? 90000 : 800}" placeholder="${batch ? "Mera parcel kahan hai?&#10;The payment was charged twice." : "Meri payment fail ho rahi hai…"}"></textarea>
    <p class="hint">Up to 800 characters per message. Only the message is classified.</p>`,
      batch ? "Import & classify" : "Add & classify",
      () => {
        const value = $("message").value.trim();
        const items = batch
          ? E.parseBatch(value, limit - rows.length)
          : [value];
        if (!E.clean(items[0]))
          throw Error("Enter a message using Latin letters.");
        const incoming = items.map((text, index) => {
          const prior = rows.find(
            (t) => t.label != null && E.key(t.text) === E.key(text),
          );
          const preview = text.length > 70 ? text.slice(0, 70) + "…" : text;
          const subject = batch
            ? preview
            : $("subject").value.trim() || preview;
          return {
            id: seq++,
            name: batch ? "Batch import" : "Manual entry",
            subject,
            title: batch
              ? "Imported ticket " + (index + 1)
              : $("subject").value.trim() || "New support request",
            batch,
            text,
            lang: "",
            sample: false,
            pred: prior?.pred || model.classify(text),
            label: prior?.label ?? null,
          };
        });
        rows.unshift(...incoming);
        clearSearch();
        openTicket(incoming[0]);
        notify(
          items.length === 1
            ? "Ticket added to the inbox."
            : items.length + " tickets added to the inbox.",
        );
      },
    );
    if (batch) {
      const field = $("file"),
        message = $("message"),
        submit = $("submit"),
        error = $("error");
      field.onchange = async () => {
        const file = field.files[0];
        if (!file) return;
        const token = field.value;
        error.textContent = "";
        submit.disabled = true;
        try {
          if (file.size > 250000)
            throw Error("Choose a file smaller than 250 KB.");
          const text = await file.text();
          if (text.includes("\0") || text.includes("\uFFFD"))
            throw Error("Select a UTF-8 plain text file.");
          if (token === field.value) message.value = text;
        } catch (err) {
          error.textContent = err.message;
          field.value = "";
          message.value = "";
        } finally {
          submit.disabled = false;
        }
      };
    }
  }
  function exportAll() {
    const content = E.csv([
      [
        "ticket_id",
        "source",
        "subject",
        "message",
        "sample_language",
        "suggestion",
        "confidence",
        "status",
        "reviewed_route",
        "closest_training_text",
        "key_terms",
        ...routes.map(([r]) => r + "_score"),
      ],
      ...rows.map((t) => [
        "TL-" + t.id,
        t.sample ? "sample" : t.batch ? "batch" : "typed",
        t.title || t.subject,
        t.text,
        t.lang,
        labelName(t.pred.label),
        t.pred.label == null ? "" : t.pred.score.toFixed(5),
        t.label != null
          ? "reviewed"
          : t.pred.weak
            ? "low confidence"
            : "unreviewed",
        t.label == null ? "" : labelName(t.label),
        t.pred.label == null ? "" : t.pred.scores[0].neighbor,
        t.pred.scores[0].evidence
          .slice(0, 4)
          .map((x) => x.token)
          .join(" "),
        ...routes.map((_, i) =>
          t.pred.label == null
            ? ""
            : t.pred.scores.find((x) => x.label === i).p.toFixed(5),
        ),
      ]),
    ]);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
    );
    a.download = "threadline-tickets.csv";
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    notify("CSV prepared for all " + rows.length + " tickets.");
  }
  function modelReport() {
    report ||= E.evaluate(base, D);
    const r = report;
    const short = ["Pay", "Ship", "Ret", "Edit", "Acct", "Prod"];
    const rates = ["English", "Roman Urdu"]
      .map((lang) => {
        const items = r.cases.filter((c) => c.lang === lang);
        return `<div class="between"><p>${lang}</p><b>${items.filter((c) => c.label === c.guess).length} / ${items.length}</b></div>`;
      })
      .join("");
    $("model").innerHTML = `
    <div class="pageHead"><div><h1>Model report</h1><p>Fixed baseline results on an original bilingual test set. Your session labels stay separate.</p></div>
    <span class="pill mint">${ico("database", 15)} ${model.size} live examples</span></div>
    <div class="metrics">
    ${[
      ["Training messages", base.size],
      ["Correct predictions", r.correct + " / " + r.cases.length],
      ["Top-1 accuracy", (100 * r.accuracy).toFixed(1) + "%"],
      ["Macro F1", r.macroF1.toFixed(3)],
    ]
      .map(
        ([name, value]) =>
          `<div class="panel"><span>${name}</span><b>${value}</b></div>`,
      )
      .join("")}
    </div>
    <div class="reportgrid">
      <div class="panel"><h3>Confusion matrix</h3><p>Rows show expected routes. Columns show predictions. Select a count to inspect those messages.</p>
      <div class="tableWrap"><table aria-label="Held-out predictions"><thead><tr><th>Expected</th>${short.map((s, i) => `<th title="${labelName(i)}">${s}</th>`).join("")}</tr></thead>
      <tbody>${r.matrix
        .map(
          (line, i) =>
            `<tr><th>${labelName(i)}</th>${line
              .slice(0, 6)
              .map(
                (n, j) =>
                  `<td><button class="${n ? (i === j ? "hit" : "miss") : ""}" data-cell="${i}-${j}" aria-label="${labelName(i)} predicted as ${labelName(j)}, ${n} messages" title="${labelName(i)} predicted as ${labelName(j)}" ${n ? "" : "disabled"}>${n}</button></td>`,
              )
              .join("")}</tr>`,
        )
        .join("")}</tbody></table></div>
      <p>Green marks correct predictions. Amber marks errors.</p></div>
      <div class="panel"><h3>Correct by language</h3>${rates}
      <details open><summary>How the test works</summary>
      <p>The model learns from 32 messages per route, then predicts 12 separate ones per route. Each split is evenly divided between English and Roman Urdu. Every prediction counts, including low scores. Macro F1 gives each route equal weight.</p></details>
      <details><summary>Model and session training</summary>
      <p>Weighted word features and groups of 3 to 5 characters represent each message. Each route score combines its nearest example (56%) with its normalized class center (44%). A softmax turns six scores into relative confidence.</p><p>${model.updates} distinct reviewed messages currently inform the inbox. Updates rebuild the live model from scratch. Reviewed tickets keep their pre-review scores to avoid scoring them on their own labels.</p></details>
      <details><summary>Limits</summary><p>All examples are fictional and written for this demo. Shared vocabulary and a small test set limit generalization. The system can struggle with unfamiliar spellings, mixed requests and unrelated topics. Treat suggestions as review aids.</p></details></div>
    </div>
    <section class="panel" id="inspection">
      <div class="sectionTitle"><h3>Test messages <span class="count" id="testCount"></span></h3>
      <select id="scope" aria-label="Filter test messages"><option value="errors">Errors</option><option value="all">All messages</option><option>English</option><option>Roman Urdu</option></select></div>
      <div id="cases"></div>
    </section>`;
    function inspect() {
      const type = $("scope").value;
      const examples = r.cases.filter(
        (t) =>
          type === "all" ||
          (type === "errors" && t.label !== t.guess) ||
          t.lang === type ||
          t.label + "-" + t.guess === type,
      );
      $("testCount").textContent = examples.length;
      $("cases").innerHTML = examples
        .map(
          (t) =>
            `<div class="case"><div><small>${t.lang} · Expected ${labelName(t.label)}</small>${esc(t.text)}</div><span>${t.guess === t.label ? ico("circle-check", 15) : ico("circle-alert", 15)} Predicted ${pill(t.guess)}</span></div>`,
        )
        .join("");
    }
    $("scope").onchange = inspect;
    $("model")
      .querySelectorAll("[data-cell]")
      .forEach(
        (el) =>
          (el.onclick = () => {
            const [a, b] = el.dataset.cell.split("-");
            $("cellOption")?.remove();
            const o = new Option(
              short[a] + " predicted as " + short[b],
              el.dataset.cell,
            );
            o.id = "cellOption";
            $("scope").add(o);
            $("scope").value = o.value;
            inspect();
            $("inspection").scrollIntoView({ block: "start" });
          }),
      );
    inspect();
  }
  function page() {
    const showModel = location.hash === "#/model";
    $("inbox").hidden = showModel;
    $("model").hidden = !showModel;
    $("nav-inbox").classList.toggle("active", !showModel);
    $("nav-model").classList.toggle("active", showModel);
    if (showModel) modelReport();
    else render();
    window.scrollTo(0, 0);
  }
  $("q").oninput = () => {
    render();
    $("queue").scrollTop = 0;
  };
  $("tabs").onclick = (ev) => {
    const b = ev.target.closest("[data-tab]");
    if (!b) return;
    tab = Number(b.dataset.tab);
    render();
    $("queue").scrollTop = 0;
  };
  $("queue").onclick = (ev) => {
    if (ev.target.closest('[data-action="clear"]')) {
      clearSearch();
      render();
      return;
    }
    const b = ev.target.closest("[data-id]");
    if (b) openTicket(rows.find((t) => t.id === Number(b.dataset.id)));
  };
  $("filter").onclick = () =>
    show(
      "Filter inbox",
      `<p>Filter by saved decision or current suggestion for unreviewed tickets.</p>
  <label for="routeFilter">Route</label><select id="routeFilter">${selectOpts(filter, "All routes")}</select>`,
      "Apply filter",
      () => {
        filter = Number($("routeFilter").value);
        render();
        $("queue").scrollTop = 0;
      },
    );
  $("reset").onclick = () =>
    show(
      "Reset session?",
      `<p>This removes imported tickets and all training decisions. The original 12 samples and baseline model will return.</p>`,
      "Reset session",
      () => {
        resetState();
        page();
        notify("Restored the sample inbox and baseline model.");
      },
    );
  $("batch").onclick = () => newTickets(true);
  $("create").onclick = () => newTickets(false);
  $("export").onclick = exportAll;
  $("nav-inbox").onclick = () => {
    $("workspace").classList.remove("showDetail");
  };
  window.addEventListener("hashchange", page);
  resetState();
  page();
})();
