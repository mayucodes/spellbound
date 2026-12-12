export const houses = [
  {
    name: "Gryffindor",
    trait: "Courage & daring",
    keywords: [
      "game",
      "games",
      "hackathon",
      "challenge",
      "experiment",
      "prototype",
      "adventure",
      "experimental",
      "creative",
      "demo",
    ],
  },
  {
    name: "Ravenclaw",
    trait: "Wit & wisdom",
    keywords: [
      "data",
      "analysis",
      "research",
      "learning",
      "learn",
      "tutorial",
      "sql",
      "python",
      "study",
      "algorithms",
      "analytics",
      "ai",
      "course",
    ],
  },
  {
    name: "Hufflepuff",
    trait: "Loyalty & patience",
    keywords: [
      "docs",
      "community",
      "guide",
      "accessibility",
      "testing",
      "test",
      "tests",
      "qa",
      "support",
      "documentation",
      "help",
      "template",
      "resources",
    ],
  },
  {
    name: "Slytherin",
    trait: "Ambition & cunning",
    keywords: [
      "automation",
      "cloud",
      "deploy",
      "devops",
      "workflow",
      "api",
      "bot",
      "productivity",
      "tools",
      "cli",
      "backend",
      "optimization",
      "scheduler",
    ],
  },
];
// Keep the name hash stable so ties have the same outcome across sessions.
function nameHash(name) {
  let hash = 0;
  for (const character of name)
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return hash;
}

export function sortRepo(repo) {
  const tokens = new Set(
    [repo.name, repo.description, repo.language, ...(repo.topics ?? [])]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9]+/),
  );
  const scores = houses.map((house) => ({
    house,
    hits: house.keywords.filter((word) => tokens.has(word)),
  }));
  const best = Math.max(...scores.map((score) => score.hits.length));
  const tied = scores.filter((score) => score.hits.length === best);
  const { house, hits } = tied[nameHash(repo.name) % tied.length];
  const why = best
    ? "Clues found · " +
      hits.join(", ") +
      (tied.length > 1 ? " · The repository name broke a tie." : "")
    : "No keyword clues. The Hat used the repository name as a lucky draw.";
  return { ...repo, house, why };
}

export function parseUsername(value) {
  const name = value.trim().replace(/^@/, "");
  return /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/i.test(name) &&
    !name.includes("--")
    ? name
    : null;
}

export async function fetchRepositories(name, signal, request = fetch) {
  const url = new URL(
    "https://api.github.com/users/" + encodeURIComponent(name) + "/repos",
  );
  url.search = new URLSearchParams({
    type: "owner",
    sort: "updated",
    per_page: "100",
  });
  const response = await request(url, {
    signal,
    credentials: "omit",
    headers: { Accept: "application/vnd.github+json" },
  });
  if (response.status === 404)
    return { error: "Profile not found. Check the spelling." };
  if (response.status === 429 || response.status === 403)
    return {
      error:
        "GitHub restricted this request. Try again later or use the sample.",
    };
  if (!response.ok)
    return { error: "GitHub is unavailable. Please try again." };
  const data = await response.json();
  if (
    !Array.isArray(data) ||
    data.some(
      (repo) =>
        !repo ||
        typeof repo.name !== "string" ||
        !repo.name ||
        typeof repo.full_name !== "string" ||
        !repo.full_name.includes("/") ||
        (repo.topics != null && !Array.isArray(repo.topics)),
    )
  )
    return { error: "Unexpected GitHub response. Please retry." };
  if (!data.length)
    return {
      error:
        "No public repositories found. Try another username or the sample.",
    };
  return { data };
}
