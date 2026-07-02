const QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
    repositories(first: 50, ownerAffiliations: OWNER, isFork: false, orderBy: { field: PUSHED_AT, direction: DESC }) {
      nodes {
        languages(first: 5, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
            }
          }
        }
      }
    }
  }
}`;

export async function fetchData(username, token, now = new Date()) {
  const to = now.toISOString();
  const from = new Date(now.getTime() - 30 * 86400000).toISOString();

  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'night-sky-contrib'
    },
    body: JSON.stringify({ query: QUERY, variables: { login: username, from, to } })
  });
  if (!res.ok) {
    throw new Error(`GitHub API responded ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub API errors: ${JSON.stringify(json.errors)}`);
  }
  const user = json.data.user;
  if (!user) throw new Error(`User not found: ${username}`);

  const days = user.contributionsCollection.contributionCalendar.weeks
    .flatMap((w) => w.contributionDays)
    .map((d) => ({ date: d.date, count: d.contributionCount }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  const sizes = new Map();
  for (const repo of user.repositories.nodes) {
    for (const edge of repo.languages.edges) {
      sizes.set(edge.node.name, (sizes.get(edge.node.name) ?? 0) + edge.size);
    }
  }
  const languages = [...sizes.entries()]
    .map(([name, size]) => ({ name, size }))
    .sort((a, b) => b.size - a.size)
    .slice(0, 5);

  return { username, days, languages };
}
