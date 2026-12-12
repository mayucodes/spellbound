import {
  houses,
  sortRepo,
  parseUsername,
  fetchRepositories,
} from "./sorting.js";
const get = (id) => document.getElementById(id);
const input = get("user"),
  message = get("msg"),
  cards = get("cards"),
  results = get("results"),
  heading = get("heading");
const sample = [
  ["quidditch-challenge", "A broomstick racing game for the House Cup."],
  ["potions-lab", "Study potion ingredients with SQL and data analysis."],
  ["house-elf-help", "A community guide to accessible common rooms."],
  ["owl-post", "A delivery bot for workflow automation."],
  ["marauders-map", "An experimental prototype of a moving castle map."],
  ["spellbook", "A Python tutorial for first-year witches and wizards."],
].map(([name, description]) => ({ name, description }));
function show(t, p) {
  const crest = get("detail-crest");
  crest.hidden = !houses.some((h) => h.name === t);
  if (!crest.hidden) crest.src = t.toLowerCase() + ".svg";
  get("title").textContent = t;
  get("bodyText").textContent = p;
  get("modal").showModal();
}
function info() {
  show(
    "How the Hat decides",
    "Enter a GitHub username to sort up to 100 recently updated public repositories, including forks. Each distinct matching keyword in the name, description, topics or main language earns one point for its house. Select any house before sorting to see its keywords.\n\nA tie or an empty score is settled by a repeatable calculation using the repository name. This is a playful reading of project metadata, never a rating of your work.",
  );
}
function about() {
  show(
    "About Spellbound",
    "An independent Harry Potter fan project by Mayumi Shehara. Unaffiliated with GitHub or the Harry Potter rights holders.\n\nYour browser sends the username directly to GitHub’s REST API. No sign-in, private code or tokens are used. Results stay in this tab until you reload.\n\nSupport · mayumishehara2601@gmail.com",
  );
}
let repositories = [];
let selectedHouse = null;
let activeRequest = null;
function add(parent, tag, label = "") {
  const node = document.createElement(tag);
  node.textContent = label;
  parent.append(node);
  return node;
}
function makeCrest(house) {
  const img = document.createElement("img");
  img.src = house.name.toLowerCase() + ".svg";
  img.alt = "";
  img.className = "crest";
  return img;
}

// Keep the same buttons mounted so changing a filter preserves keyboard focus.
const controls = houses.map((house) => {
  const button = add(cards, "button");
  button.dataset.house = house.name;
  button.append(makeCrest(house));
  const label = add(button, "span");
  add(label, "b", house.name);
  const detail = add(label, "small", house.trait);
  button.addEventListener("click", () => {
    if (!repositories.length) {
      show(
        house.name,
        house.trait +
          "\n\nThe Hat looks for these words in project metadata.\n\n" +
          house.keywords.join(", "),
      );
      return;
    }
    selectedHouse = selectedHouse === house ? null : house;
    render();
  });
  return { button, detail, house };
});

function renderRepo(repo) {
  const article = add(results, "article");
  article.dataset.house = repo.house.name;
  const badge = add(article, "b", repo.house.name);
  badge.prepend(makeCrest(repo.house));
  const title = add(article, "h4");
  if (repo.full_name) {
    const link = add(title, "a", repo.name);
    link.href =
      "https://github.com/" +
      repo.full_name.split("/").map(encodeURIComponent).join("/");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else title.textContent = repo.name;
  if (repo.description) add(article, "p", repo.description);
  add(article, "small", repo.why);
}

function render() {
  results.replaceChildren();
  for (const { button, detail, house } of controls) {
    if (!repositories.length) {
      button.removeAttribute("aria-pressed");
      detail.textContent = house.trait;
      continue;
    }
    const count = repositories.filter((repo) => repo.house === house).length;
    detail.textContent =
      count + (count === 1 ? " repository" : " repositories");
    button.setAttribute("aria-pressed", String(selectedHouse === house));
  }
  if (!repositories.length) return;
  const visible = selectedHouse
    ? repositories.filter((repo) => repo.house === selectedHouse)
    : repositories;
  const row = add(results, "div");
  row.className = "row";
  const summary = add(
    row,
    "h3",
    (selectedHouse?.name ?? "All repositories") + " (" + visible.length + ")",
  );
  summary.tabIndex = -1;
  if (selectedHouse)
    add(row, "button", "Show all").addEventListener("click", () => {
      selectedHouse = null;
      render();
      results.querySelector("h3").focus();
    });
  add(row, "button", "Sort another profile").addEventListener("click", () => {
    input.focus();
    input.select();
    window.scrollTo(0, 0);
  });
  if (!visible.length)
    add(results, "p", "The Hat sent no repositories to this house.");
  visible.forEach(renderRepo);
}

// A draw celebrates every leader. Repository scores stay unchanged.
function revealLeaders() {
  const verdict = get("verdict");
  verdict.replaceChildren();
  verdict.hidden = !repositories.length;
  if (verdict.hidden) return;
  const counts = houses.map(
    (house) => repositories.filter((repo) => repo.house === house).length,
  );
  const high = Math.max(...counts);
  const leaders = houses.filter((house, index) => counts[index] === high);
  const emblems = add(verdict, "div");
  for (const house of leaders) emblems.append(makeCrest(house));
  const names = new Intl.ListFormat("en").format(
    leaders.map((house) => house.name),
  );
  const announcement = add(verdict, "p", names + "!");
  if (leaders.length === 1) announcement.dataset.house = leaders[0].name;
  add(
    verdict,
    "small",
    leaders.length > 1
      ? "A tie with " +
          high +
          (high === 1 ? " repository each" : " repositories each")
      : high +
          " of " +
          repositories.length +
          (repositories.length === 1 ? " repository" : " repositories") +
          " sorted here",
  );
}
function display(data, label) {
  repositories = data.map(sortRepo);
  selectedHouse = null;
  heading.textContent = label;
  revealLeaders();
  render();
  if (data.length) {
    message.textContent = "";
    heading.focus({ preventScroll: true });
    get("hall").scrollIntoView({ block: "start" });
  }
}

function cancelLookup() {
  activeRequest?.abort();
  activeRequest = null;
  get("hall").removeAttribute("aria-busy");
  input.removeAttribute("aria-invalid");
}

async function lookup(event) {
  event.preventDefault();
  const name = parseUsername(input.value);
  cancelLookup();
  display([], "The Four Houses");
  if (!name) {
    message.textContent = "Enter a GitHub username, such as mayucodes.";
    input.setAttribute("aria-invalid", "true");
    input.focus();
    return;
  }
  const controller = new AbortController();
  activeRequest = controller;
  get("hall").setAttribute("aria-busy", "true");
  message.textContent = "The Hat is reading your repositories…";
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const { data, error } = await fetchRepositories(name, controller.signal);
    // A newer search or the sample can supersede this response.
    if (activeRequest !== controller) return;
    if (error) {
      message.textContent = error;
      return;
    }
    display(
      data,
      "@" +
        name +
        " · " +
        (data.length === 100 ? "Latest 100" : "Sorting results"),
    );
  } catch {
    if (activeRequest === controller)
      message.textContent = controller.signal.aborted
        ? "The request timed out. Please retry."
        : "Couldn’t reach GitHub. Retry or try the sample profile.";
  } finally {
    clearTimeout(timer);
    if (activeRequest === controller) {
      activeRequest = null;
      get("hall").removeAttribute("aria-busy");
    }
  }
}

get("lookup").addEventListener("submit", lookup);
get("demo").addEventListener("click", () => {
  cancelLookup();
  display(sample, "Sample · Hogwarts");
});
get("info").addEventListener("click", info);
document
  .querySelectorAll("[data-about]")
  .forEach((button) => button.addEventListener("click", about));
get("close").addEventListener("click", () => get("modal").close());

const motion = get("motion");
const preference = matchMedia("(prefers-reduced-motion: reduce)");
function setPaused(paused) {
  document.body.classList.toggle("paused", paused);
  motion.title = paused ? "Resume motion" : "Pause motion";
  motion.setAttribute("aria-label", motion.title);
}
setPaused(preference.matches);
preference.addEventListener("change", (event) => setPaused(event.matches));
motion.addEventListener("click", () =>
  setPaused(!document.body.classList.contains("paused")),
);
