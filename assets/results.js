// Render FHIR data as text, including narrative fields and server diagnostics.
const overview = document.getElementById("overview");
const totals = document.getElementById("totals");
const paging = document.getElementById("paging");
const raw = document.getElementById("raw");
const copyJSON = document.getElementById("copy-json");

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

function record(resource, label) {
  const { title, detail } = describe(resource);
  const details = element("details");
  const summary = element("summary", label || title);
  summary.append(element("span", detail, "detail"));
  details.append(summary);
  details.addEventListener("toggle", () => {
    if (details.open && !details.querySelector("pre")) {
      details.append(element("pre", JSON.stringify(resource, null, 2)));
    }
  });
  return details;
}

// Only annotate addresses actually returned and referenced by the named payer.
// Feed labels are for the overview. Keep the FHIR resources unchanged.
function advertisedEndpoints(entries, feed) {
  const matches = new Map();
  if (!feed) return matches;
  const payer = entries.find(({ resource }) =>
    resource?.resourceType === "Organization" && resource.id === feed.organization
  )?.resource;
  if (!payer?.endpoint) return matches;

  const references = new Set(payer.endpoint.map(item => item.reference));
  for (const { address, label } of feed.endpoints) {
    for (const { resource } of entries) {
      if (resource?.resourceType === "Endpoint" && resource.address === address &&
          references.has("Endpoint/" + resource.id)) {
        matches.set(resource, label);
      }
    }
  }
  return matches;
}

function recordsView(data, url, feed) {
  const view = element("div", "", "records");
  const bundle = data.resourceType === "Bundle";
  const entries = bundle ? data.entry || [] : [{ resource: data }];
  const advertised = advertisedEndpoints(entries, feed);
  const groups = new Map();
  for (const { resource, search } of entries) {
    if (!resource || advertised.has(resource)) continue;
    const group = advertised.size && resource.resourceType === "Endpoint" ? "Other endpoints" : resource.resourceType;
    const key = group + (search?.mode === "include" ? " · included" : "");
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
    totals.textContent = summary.join(" · ");
    if (!entries.length && !countOnly) view.append(element("p", "No records on this page."));
    if (countOnly) view.append(element("p", "This query requests a count only."));
  }

  if (advertised.size) {
    const heading = element("h4", "Prior authorization endpoints (" + advertised.size + ") · ");
    const source = element("a", "Labels from payer feed ↗");
    source.href = feed.source;
    heading.append(source);
    view.append(heading);
    for (const [resource, label] of advertised) view.append(record(resource, label));
  }

  for (const [key, resources] of groups) {
    view.append(element("h4", key + " (" + resources.length + ")"));
    for (const resource of resources) view.append(record(resource));
  }
  return view;
}

export function resetResponse(message = "Run the query to see matching records.") {
  overview.replaceChildren(element("p", message, "placeholder"));
  totals.textContent = "";
  paging.replaceChildren();
  raw.replaceChildren();
  document.getElementById("copied").textContent = "";
  copyJSON.disabled = true;
  overview.scrollTop = raw.scrollTop = 0;
  raw.scrollLeft = 0;
}

function displayJSON(data) {
  const text = JSON.stringify(data, null, 2);
  // Keep large responses in a single text node to limit browser memory use.
  if (text.length > 1000000) {
    raw.textContent = text;
    return;
  }
  const fragment = document.createDocumentFragment();
  let start = 0;
  for (const key of text.matchAll(/^ *"(?:[^"\\]|\\.)*"(?=: )/gm)) {
    fragment.append(text.slice(start, key.index), element("span", key[0], "key"));
    start = key.index + key[0].length;
  }
  fragment.append(text.slice(start));
  raw.replaceChildren(fragment);
}

export function renderResponse(data, url, goToPage, feed) {
  displayJSON(data);
  copyJSON.disabled = false;
  overview.replaceChildren();
  if (!data.resourceType) {
    overview.append(element("p", "The directory returned JSON without a FHIR resource type.", "error"));
    return;
  }
  const errors = data.resourceType === "OperationOutcome" ? [data] :
    (data.entry || []).map(e => e.resource).filter(r => r?.resourceType === "OperationOutcome");
  for (const outcome of errors) {
    for (const issue of outcome.issue || []) {
      const message = issue.diagnostics || issue.details?.text || issue.code;
      overview.append(element("p", [issue.severity, message].filter(Boolean).join(" · "), "error"));
    }
  }
  overview.append(recordsView(data, url, feed));
  if (data.resourceType !== "Bundle") return;
  for (const relation of ["previous", "next"]) {
    const link = data.link?.find(item => item.relation === relation);
    if (link?.url) {
      const label = relation === "previous" ? "← Previous page" : "Next page →";
      paging.append(button(label, () => goToPage(link.url)));
    }
  }
}
