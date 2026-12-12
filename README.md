# Spellbound - The Sorting Hat

[Try Spellbound](https://mayucodes.github.io/spellbound/) · [Mayumi Shehara](https://github.com/mayucodes)

Which Hogwarts house does your code belong to? Enter a GitHub username or try the six sample projects. Choose a crest to see its keywords before sorting or to filter the results afterwards.

Spellbound uses the GitHub REST API to read up to 100 recently updated public repositories, including forks. It scores distinct keywords in names, descriptions, topics and primary languages. A repeatable calculation based on the repository name resolves ties and sorts projects without keyword matches. It runs in your browser without a token.

## Run locally

Serve the repository root with `python -m http.server 8000` and open http://localhost:8000. No dependencies or build step are required.

## Artwork

Unofficial fan project. House crests sourced from the official Harry Potter house pages for [Gryffindor](https://www.harrypotter.com/house/gryffindor), [Ravenclaw](https://www.harrypotter.com/house/ravenclaw), [Hufflepuff](https://www.harrypotter.com/house/hufflepuff) and [Slytherin](https://www.harrypotter.com/house/slytherin). The imagery and marks belong to their respective rights holders. This project is unaffiliated with GitHub and the Harry Potter rights holders.

## Checks

Run `node --test sorting.test.mjs` with Node.js 22.18+ or 24. The tests use mock GitHub responses and make no network requests.

- `sorting.js` contains the house rules, username validation and public repository request.
- `app.js` manages search, cancellation, dialogs, filters and accessible rendering.
- `styles.css` holds the responsive layout and house colours.

For a browser smoke test, open the sample profile and check the six results. Filter by Slytherin to see owl-post, then use Show all. Try an invalid username and check that previous results clear. Repeat with the keyboard and confirm Escape closes the house details.
