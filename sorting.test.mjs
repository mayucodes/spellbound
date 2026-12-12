import test from "node:test";
import assert from "node:assert/strict";
import { sortRepo, parseUsername, fetchRepositories } from "./sorting.js";

for (const [repo, expected] of [
  [{ name: "Quidditch-game" }, "Gryffindor"],
  [{ name: "notes", language: "Python" }, "Ravenclaw"],
  [{ name: "team", topics: ["qa", "testing"] }, "Hufflepuff"],
  [{ name: "owl", description: "Automate an API workflow" }, "Slytherin"],
]) {
  test("Classify " + expected, () =>
    assert.equal(sortRepo(repo).house.name, expected),
  );
}
test("Repeated words count once and partial words never match", () => {
  const repo = {
    name: "game-games",
    description: "API api api apiary cloudless",
  };
  assert.equal(sortRepo(repo).house.name, "Gryffindor");
});
test("Stable ties and empty scores", () => {
  for (const name of ["game-sql", "xyz"]) {
    const result = sortRepo({ name, description: null, topics: null });
    assert.equal(result.house.name, sortRepo({ name }).house.name);
    assert.match(result.why, /tie|lucky draw/);
  }
});
test("Trim handles and reject invalid usernames", () => {
  assert.equal(parseUsername(" @mayucodes "), "mayucodes");
  assert.equal(parseUsername("a".repeat(39)), "a".repeat(39));
  for (const invalid of [
    "",
    "@",
    "foo--bar",
    "-abc",
    "xyz-",
    "two words",
    "a/b",
    "a".repeat(40),
  ])
    assert.equal(parseUsername(invalid), null);
});
const mock = async (status, body) =>
  fetchRepositories("mayucodes", undefined, async () => ({
    status,
    ok: status === 200,
    json: async () => body,
  }));
for (const [status, message] of [
  [404, /not found/],
  [429, /restricted/],
  [403, /restricted/],
  [503, /unavailable/],
]) {
  test("Handle GitHub " + status, async () =>
    assert.match((await mock(status)).error, message),
  );
}
test("Empty and malformed responses", async () => {
  assert.match((await mock(200, [])).error, /No public/);
  for (const body of [
    null,
    {},
    [null],
    [{ name: "a", full_name: "user/a", topics: {} }],
  ])
    assert.match((await mock(200, body)).error, /Unexpected/);
});
test("Public lookup omits credentials and supports cancellation", async () => {
  const data = [{ name: "example", full_name: "mayucodes/example" }];
  const { signal } = new AbortController();
  const result = await fetchRepositories(
    "mayucodes",
    signal,
    async (url, options) => {
      assert.equal(url.origin, "https://api.github.com");
      assert.equal(url.pathname, "/users/mayucodes/repos");
      assert.equal(url.searchParams.get("per_page"), "100");
      assert.equal(options.credentials, "omit");
      assert.equal(options.signal, signal);
      return { ok: true, status: 200, json: async () => data };
    },
  );
  assert.deepEqual(result.data, data);
});
