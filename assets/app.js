import { guides } from "./examples.js?v=06d90d8dcf";
import { renderResponse, resetResponse } from "./results.js?v=0ec8382324";

const guideBase = "https://github.com/ftrotter-gov/npd_tutorials/blob/main/NPD%20FHIR%20Queries/";
const base = "https://directory.cms.gov/fhir/";
const accept = "application/fhir+json";
const byId = id => document.getElementById(id);
const query = byId("query");
const preview = byId("preview");
const menu = byId("examples");
const toggle = byId("menu-toggle");
const category = { practitioner: "Practitioner", payer: "Payer", bugs: "Bugs" };
const status = byId("status");
const feedback = byId("feedback");
const runLabel = byId("run-label");
const drafts = new Map();
let current;
let activeRequest;

function clearResults(message) {
  activeRequest?.abort();
  activeRequest = null;
  runLabel.textContent = "Run query";
  feedback.textContent = "";
  status.textContent = "";
  status.className = "";
  resetResponse(message);
  byId("response").removeAttribute("aria-busy");
}

function fitQuery() {
  if (byId("workspace").hidden) return;
  query.style.height = "auto";
  query.style.height = Math.min(query.scrollHeight + 2, 160) + "px";
}

// Use the original text offsets so encoded values and repeated parameters
// keep their exact spelling and select the right occurrence in the editor.
function updatePreview() {
  const text = query.value;
  const start = text.indexOf("?");
  const end = text.includes("#") ? text.indexOf("#") : text.length;
  if (start < 0 || start >= end) {
    preview.textContent = text;
    return;
  }

  const parts = document.createDocumentFragment();
  parts.append(text.slice(0, start));
  let offset = start;
  for (const pair of text.slice(start + 1, end).split("&")) {
    const separator = text[offset];
    const equals = pair.indexOf("=");
    if (equals < 0) {
      parts.append(separator + pair);
    } else {
      const valueStart = offset + 1 + equals + 1;
      const valueEnd = offset + 1 + pair.length;
      const button = document.createElement("button");
      button.type = "button";
      button.title = "Select this value in the query editor";
      const value = document.createElement("span");
      value.textContent = text.slice(valueStart, valueEnd);
      button.append(separator + pair.slice(0, equals + 1), value);
      button.addEventListener("click", () => {
        query.focus();
        query.setSelectionRange(valueStart, valueEnd);
      });
      parts.append(button);
    }
    offset += pair.length + 1;
  }
  parts.append(text.slice(end));
  preview.replaceChildren(parts);
  preview.scrollTop = 0;
}

function exampleLabel(example, text = example.title) {
  return example.kind ? example.kind + ": " + text : text;
}

function exampleLink(topic, example, text) {
  const link = document.createElement("a");
  link.href = "#" + topic + "/" + example.id;
  link.textContent = exampleLabel(example, text);
  link.classList.toggle("known-failure", example.kind === "FAIL");
  return link;
}

function buildMenu() {
  const topics = document.createElement("div");
  topics.className = "topics";
  menu.append(topics);
  for (const [topic, groups] of Object.entries(guides)) {
    const filter = document.createElement("button");
    filter.textContent = category[topic];
    filter.setAttribute("aria-controls", topic + "-list");
    filter.addEventListener("click", () => showTopic(topic));
    topics.append(filter);
    const list = document.createElement("div");
    list.id = topic + "-list";
    list.className = "search-list";
    for (const group of groups) {
      const heading = document.createElement("h3");
      heading.textContent = group.heading;
      heading.className = "group-title";
      list.append(heading);
      for (const example of group.examples) {
        list.append(exampleLink(topic, example));
      }
    }
    menu.append(list);
    const count = byId(topic + "-count");
    if (count) count.textContent = list.querySelectorAll("a").length;
  }
}

function showTopic(topic) {
  menu.scrollTop = 0;
  for (const filter of menu.querySelectorAll("button")) {
    const list = byId(filter.getAttribute("aria-controls"));
    list.hidden = list.id !== topic + "-list";
    filter.setAttribute("aria-pressed", String(!list.hidden));
  }
}

function setMenu(open) {
  menu.hidden = !open;
  toggle.setAttribute("aria-expanded", String(open));
  fitQuery();
}

toggle.addEventListener("click", () => setMenu(menu.hidden));
menu.addEventListener("click", event => {
  if (event.target.closest("a") && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !menu.hidden) {
    setMenu(false);
    toggle.focus();
  }
});

// Keep the reported request and its workarounds together, even with the menu closed.
function showBug(group) {
  const steps = byId("bug-steps");
  const number = guides.bugs.indexOf(group) + 1;
  byId("position").textContent = "Current confirmed bugs · " + number + " of " + guides.bugs.length;
  byId("guide").href = guideBase + "confirmed_bugs.md#" + group.anchor;
  steps.replaceChildren();
  for (const example of group.examples) {
    const link = exampleLink("bugs", example, example.step);
    if (example === current) link.setAttribute("aria-current", "page");
    steps.append(link);
  }
  const next = guides.bugs[number % guides.bugs.length];
  const link = exampleLink("bugs", next.examples[0], next.heading + " →");
  link.classList.add("next-bug");
  steps.append(link);
}

function navigate(event) {
  if (current) drafts.set(current, query.value);
  clearResults();
  const [topic, id] = location.hash.slice(1).split("/");
  const groups = Object.hasOwn(guides, topic) && guides[topic];
  document.body.classList.toggle("searching", Boolean(groups));
  byId("home").hidden = Boolean(groups);
  byId("workspace").hidden = !groups;
  byId("bug-steps").hidden = topic !== "bugs";
  if (groups) {
    const examples = groups.flatMap(group => group.examples);
    current = examples.find(example => example.id === id) || examples[0];
    showTopic(topic);
    menu.querySelector("[aria-current]")?.removeAttribute("aria-current");
    const selection = "#" + topic + "/" + current.id;
    menu.querySelector('a[href="' + selection + '"]').setAttribute("aria-current", "page");
    byId("workspace").classList.toggle("payer", topic === "payer");
    if (topic === "bugs") {
      showBug(groups.find(group => group.examples.includes(current)));
    } else {
      byId("guide").href = guideBase + category[topic] + "%20Queries.md";
      byId("position").textContent = category[topic] + " search · " + (examples.indexOf(current) + 1) + " of " + examples.length;
    }
    byId("request").classList.toggle("known-failure", current.kind === "FAIL");
    byId("title").textContent = exampleLabel(current);
    byId("hint").textContent = current.hint;
    query.value = drafts.get(current) ?? base + current.query;
    updatePreview();
    setMenu(false);
    document.title = exampleLabel(current) + " · NPD Tutorials";
  } else {
    current = null;
    setMenu(false);
    document.title = "FHIR query examples · NPD Tutorials";
  }
  if (event) {
    byId(groups ? "title" : "home-title").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

// Apply the same destination check to user input and paging links.
function directoryURL(value) {
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (!url.href.startsWith(base) || url.hash || url.username || url.password ||
      !/^\/fhir\/[A-Za-z0-9._$-]+(?:\/[A-Za-z0-9._$-]+)*\/?$/.test(url.pathname)) {
    return null;
  }
  return url;
}

function editorURL() {
  const url = directoryURL(query.value);
  if (!url) {
    feedback.textContent = "Enter a full directory URL starting with " + base + " followed by a resource.";
    query.focus();
  }
  return url;
}

async function copy(text, label, target = feedback) {
  try {
    await navigator.clipboard.writeText(text);
    target.textContent = label + " copied.";
  } catch {
    target.textContent = "Clipboard access is unavailable. Select the text and copy it manually.";
  }
}

async function run(url) {
  if (!url) return;
  clearResults("Waiting for the directory…");
  const controller = new AbortController();
  activeRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 30000);
  const panel = byId("response");
  runLabel.textContent = "Cancel";
  status.textContent = "Requesting data…";
  panel.setAttribute("aria-busy", "true");
  try {
    const response = await fetch(url, {
      headers: { Accept: accept },
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (controller !== activeRequest) return;
    if (controller.signal.aborted) throw new Error("Timeout");
    // A successful HTTP response can still report an ignored search parameter.
    const warning = response.ok && data?.entry?.some(({ resource }) =>
      resource?.resourceType === "OperationOutcome" &&
      resource.issue?.some(issue => issue.severity === "warning")
    );
    status.textContent = "HTTP " + response.status + (warning ? " · FHIR warning" : "");
    status.className = !response.ok ? "error" : warning ? "warning" : "ok";
    if (!data) {
      resetResponse("The directory did not return JSON. Check the request and try again.");
      return;
    }
    renderResponse(data, url, value => {
      const page = directoryURL(value);
      if (page) run(page);
      else status.textContent = "The paging link is outside the directory API.";
    }, current.payerFeed);
  } catch {
    if (controller !== activeRequest) return;
    status.textContent = controller.signal.aborted ? "Timed out after 30 seconds" : "Request failed";
    status.className = "error";
    resetResponse("Check the URL and your connection, then try again. You can also copy the curl command to run it in a terminal.");
  } finally {
    clearTimeout(timeout);
    if (controller === activeRequest) {
      activeRequest = null;
      panel.removeAttribute("aria-busy");
      runLabel.textContent = "Run query";
    }
  }
}

byId("request").addEventListener("submit", event => {
  event.preventDefault();
  if (activeRequest) clearResults();
  else run(editorURL());
});
query.addEventListener("input", () => {
  updatePreview();
  clearResults();
  fitQuery();
});
query.addEventListener("keydown", event => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    byId("request").requestSubmit();
  }
});
byId("reset").addEventListener("click", () => {
  query.value = base + current.query;
  updatePreview();
  fitQuery();
  clearResults();
  query.focus();
});
byId("copy-url").addEventListener("click", () => {
  const url = editorURL();
  if (url) copy(url.href, "URL");
});
byId("copy-curl").addEventListener("click", () => {
  const url = editorURL();
  if (url) copy("curl -sS --globoff -H 'Accept: " + accept + "' '" + url.href.replaceAll("'", "%27") + "'", "curl command");
});
byId("copy-json").addEventListener("click", () => {
  copy(byId("raw").textContent, "JSON", byId("copied"));
});
window.addEventListener("hashchange", navigate);
window.addEventListener("resize", fitQuery);
buildMenu();
navigate();
