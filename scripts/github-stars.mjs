// Snapshot once per Pages build. Never send visitor traffic or credentials to GitHub.
export async function repositoryStars(request = fetch) {
  try {
    const response = await request('https://api.github.com/repos/kukumlangoni-ui/stea-code', {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'steacode-pages-build' },
      signal: AbortSignal.timeout(3000),
      redirect: 'error',
    });
    if (!response.ok) return null;
    const { stargazers_count: count, private: hidden } = await response.json();
    return hidden === false && Number.isSafeInteger(count) && count >= 0 ? count : null;
  } catch {
    return null;
  }
}
