// Render FHIR data as text, including narrative fields and server diagnostics.
function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function button(label, action) {
  const node = element("button", label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function describe(resource) {
  const { name, address, resourceType, identifier, specialty } = resource;
  const person = Array.isArray(name) && (name.find(n => n.use === "official") || name[0]);
  const fullName = person && (person.text || [...(person.given || []), person.family].join(" "));
  const plan = identifier?.find(item => item.system?.endsWith("/cms_contract_id/plan/plan_id"));
  const topic = specialty?.[0]?.coding?.[0]?.display || specialty?.[0]?.text;
  const title = fullName || (typeof name === "string" && name) || topic ||
    resource.organization?.display || resource.organization?.reference || resourceType;
  const site = Array.isArray(address) ? address[0] : address;
  const place = [site?.city, site?.state, site?.postalCode].filter(Boolean).join(" ");
  const info = [
    resourceType === "Endpoint" && address,
    resource.connectionType?.code,
    resource.status,
    place,
    resource.practitioner?.reference,
    resourceType === "PractitionerRole" && resource.organization?.reference,
    resource.id && resourceType + "/" + resource.id,
  ];
  return {
    title: [plan?.value, title].filter(Boolean).join(" · "),
    detail: info.filter(Boolean).join(" · "),
  };
}

function record(resource) {
  const { title, detail } = describe(resource);
  const details = element("details");
  const summary = element("summary", title);
  summary.append(element("span", detail, "detail"));
  details.append(summary);
  details.addEventListener("toggle", () => {
    if (details.open && !details.querySelector("pre")) {
      details.append(element("pre", JSON.stringify(resource, null, 2)));
    }
  });
  return details;
}

function recordsView(data, url) {
  const view = element("div", "", "records");
  const bundle = data.resourceType === "Bundle";
  const entries = bundle ? data.entry || [] : [{ resource: data }];
  const groups = new Map();
  for (const { resource, search } of entries) {
    if (!resource) continue;
    const key = resource.resourceType + (search?.mode === "include" ? " · included" : "");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(resource);
  }

  if (bundle) {
    const countOnly = url.searchParams.get("_summary") === "count" || url.searchParams.get("_count") === "0";
    const summary = [];
    if (Number.isInteger(data.total)) {
      summary.push(data.total.toLocaleString() + (data.total === 1 ? " total match" : " total matches"));
    }
    if (!countOnly) {
      summary.push(entries.length === 1 ? "1 entry on this page" : entries.length + " entries on this page");
    } else if (!summary.length) {
      summary.push("The directory did not report a total.");
    }
    view.append(element("p", summary.join(" · ")));
  }

  for (const [key, resources] of groups) {
    view.append(element("h3", key + " (" + resources.length + ")"));
    for (const resource of resources) view.append(record(resource));
  }
  return view;
}

export function renderResponse(output, data, url, { copy, goToPage, failed }) {
  const errors = data.resourceType === "OperationOutcome" ? [data] :
    (data.entry || []).map(e => e.resource).filter(r => r?.resourceType === "OperationOutcome");
  for (const outcome of errors) {
    for (const issue of outcome.issue || []) {
      const message = issue.diagnostics || issue.details?.text || issue.code;
      output.append(element("p", [issue.severity, message].filter(Boolean).join(" · "), "error"));
    }
  }

  const toolbar = element("div", "", "toolbar");
  const tabs = element("div", "", "tabs");
  const records = button("Overview", () => selectView(false));
  const json = button("JSON", () => selectView(true));
  const overview = recordsView(data, url);
  const raw = element("pre");
  raw.tabIndex = 0;
  function selectView(rawMode) {
    overview.hidden = rawMode;
    raw.hidden = !rawMode;
    records.setAttribute("aria-pressed", String(!rawMode));
    json.setAttribute("aria-pressed", String(rawMode));
    if (rawMode && !raw.textContent) raw.textContent = JSON.stringify(data, null, 2);
  }
  selectView(failed || data.resourceType === "OperationOutcome");
  const copied = element("span");
  copied.setAttribute("role", "status");
  tabs.append(records, json);
  toolbar.append(tabs, copied, button("Copy JSON", () => copy(JSON.stringify(data, null, 2), "JSON", copied)));
  output.append(toolbar, overview, raw);

  if (data.resourceType !== "Bundle") return;
  const paging = element("div", "", "paging");
  for (const relation of ["previous", "next"]) {
    const link = data.link?.find(item => item.relation === relation);
    if (link?.url) {
      const label = relation === "previous" ? "← Previous page" : "Next page →";
      paging.append(button(label, () => goToPage(link.url)));
    }
  }
  if (paging.childElementCount) output.append(paging);
}
