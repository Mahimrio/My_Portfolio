import { GITHUB_USERNAME } from '../data/siteLinks';

export interface RepoActivity {
  name: string;
  url: string;
  description: string | null;
  language: string | null;
  pushedAt: string;
}

interface GitHubRepo {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  pushed_at: string;
  fork: boolean;
}

const CACHE_KEY = 'github-activity';
/** GitHub allows 60 requests an hour per visitor, so one an hour is plenty. */
const CACHE_TIME = 60 * 60 * 1000;
const REPO_COUNT = 3;

function readCache(): RepoActivity[] | null {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as {
      time: number;
      repos: RepoActivity[];
    } | null;
    return saved && Date.now() - saved.time < CACHE_TIME ? saved.repos : null;
  } catch {
    return null;
  }
}

/** The public repositories with the newest pushes. Rejects when GitHub cannot be reached. */
export async function fetchRecentRepos(): Promise<RepoActivity[]> {
  const cached = readCache();
  if (cached) return cached;

  const response = await fetch(
    `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&per_page=10`,
    { headers: { Accept: 'application/vnd.github+json' } }
  );
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);

  const repos = ((await response.json()) as GitHubRepo[])
    // The repository named after the account only holds the profile page.
    .filter((repo) => !repo.fork && repo.name !== GITHUB_USERNAME)
    .slice(0, REPO_COUNT)
    .map((repo) => ({
      name: repo.name,
      url: repo.html_url,
      description: repo.description,
      language: repo.language,
      pushedAt: repo.pushed_at,
    }));
  if (repos.length === 0) throw new Error('GitHub returned no repositories');

  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), repos }));
  } catch {
    // localStorage unavailable — ignore
  }
  return repos;
}
