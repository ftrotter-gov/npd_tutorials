import { guides } from "./examples.js";
import { renderResponse } from "./results.js";

const base = "https://directory.cms.gov/fhir/";
const accept = "application/fhir+json";
const byId = id => document.getElementById(id);
const query = byId("query");
const picker = byId("picker");
const output = byId("output");
const status = byId("status");
const feedback = byId("feedback");
const runLabel = byId("run-label");
const drafts = new Map();
let current;
let activeRequest;

function clearResults() {
  activeRequest?.abort();
  activeRequest = null;
  runLabel.textContent = "Run query";
  feedback.textContent = "";
  status.textContent = "";
  status.className = "";
  const prompt = document.createElement("p");
  prompt.textContent = "Run the query to see the directory response here.";
  output.replaceChildren(prompt);
  byId("response").removeAttribute("aria-busy");
}

function fitQuery() {
  if (byId("workspace").hidden) return;
  query.style.height = "auto";
  query.style.height = Math.min(query.scrollHeight + 2, 360) + "px";
}

function showExamples(topic, groups) {
  const category = topic === "payer" ? "Payer" : "Practitioner";
  const nav = byId("examples");
  byId("topic").textContent = category + " search";
  byId("workspace").classList.toggle("payer", topic === "payer");
  byId("guide").href = "https://github.com/ftrotter-gov/npd_tutorials/blob/main/NPD%20FHIR%20Queries/" +
    category + "%20Queries.md";
  nav.replaceChildren();
  picker.replaceChildren();
  for (const group of groups) {
    const heading = document.createElement("h3");
    heading.textContent = group.heading;
    heading.className = "group-title";
    nav.append(heading);
    const choices = document.createElement("optgroup");
    choices.label = group.heading;
    for (const example of group.examples) {
      const hash = "#" + topic + "/" + example.id;
      const link = document.createElement("a");
      link.href = hash;
      link.textContent = example.title;
      if (example === current) link.setAttribute("aria-current", "page");
      nav.append(link);
      choices.append(new Option(example.title, hash, false, example === current));
    }
    picker.append(choices);
  }
}

function navigate(event) {
  if (current) drafts.set(current, query.value);
  clearResults();
  const [topic, id] = location.hash.slice(1).split("/");
  const groups = Object.hasOwn(guides, topic) && guides[topic];
  byId("home").hidden = Boolean(groups);
  byId("workspace").hidden = !groups;
  if (groups) {
    const examples = groups.flatMap(group => group.examples);
    current = examples.find(example => example.id === id) || examples[0];
    showExamples(topic, groups);
    byId("position").textContent = "Example " + (examples.indexOf(current) + 1) + " of " + examples.length;
    byId("title").textContent = current.title;
    byId("hint").textContent = current.hint;
    query.value = drafts.get(current) ?? base + current.query;
    fitQuery();
    document.title = current.title + " · NPD Tutorials";
  } else {
    current = null;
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
  clearResults();
  const controller = new AbortController();
  activeRequest = controller;
  const timeout = setTimeout(() => controller.abort(), 30000);
  const panel = byId("response");
  runLabel.textContent = "Cancel";
  output.replaceChildren();
  status.textContent = "Requesting data…";
  panel.setAttribute("aria-busy", "true");
  const top = panel.getBoundingClientRect().top;
  const reveal = top > window.innerHeight - 240 || top < 0;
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
    status.textContent = "HTTP " + response.status;
    status.className = response.ok ? "ok" : "error";
    if (!data?.resourceType) {
      output.textContent = "The directory did not return FHIR JSON. Check the request and try again.";
      return;
    }
    renderResponse(output, data, url, {
      copy,
      failed: !response.ok,
      goToPage(value) {
        const page = directoryURL(value);
        if (page) run(page);
        else status.textContent = "The paging link is outside the directory API.";
      },
    });
  } catch {
    if (controller !== activeRequest) return;
    status.textContent = controller.signal.aborted ? "Timed out after 30 seconds" : "Request failed";
    status.className = "error";
    output.textContent = "Check the URL and your connection, then try again. You can also copy the curl command to run it in a terminal.";
  } finally {
    clearTimeout(timeout);
    if (controller === activeRequest) {
      activeRequest = null;
      panel.removeAttribute("aria-busy");
      if (reveal) panel.scrollIntoView({ block: "start" });
      runLabel.textContent = "Run query";
    }
  }
}

byId("request").addEventListener("submit", event => {
  event.preventDefault();
  if (activeRequest) clearResults();
  else run(editorURL());
});
query.addEventListener("input", clearResults);
query.addEventListener("keydown", event => {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    byId("request").requestSubmit();
  }
});
byId("reset").addEventListener("click", () => {
  query.value = base + current.query;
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
picker.addEventListener("change", () => { location.hash = picker.value; });
window.addEventListener("hashchange", navigate);
window.addEventListener("resize", fitQuery);
for (const [topic, groups] of Object.entries(guides)) {
  byId(topic + "-count").textContent = groups.flatMap(group => group.examples).length;
}
navigate();
