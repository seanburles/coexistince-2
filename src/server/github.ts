// One commit of several files to a branch of a GitHub repository, by GitHub's own API.
// This is how a body leaves the dashboard and becomes part of the site: as plain files in
// the repository, which the site is then built from again. Nothing here knows what the
// files are.

export interface Repo {
  /** owner/name */
  repo: string;
  branch: string;
  token: string;
}
/** a file to be written, or (with no bytes) one to be taken out */
export interface File { path: string; bytes: Uint8Array | null }

const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64');

/** Commit the files in one commit and move the branch to it. Gives back the commit's id. */
export async function commit(at: Repo, files: File[], message: string, ask: typeof fetch = fetch): Promise<string> {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(at.repo)) throw new Error('The repository is not named as owner/name.');
  const api = `https://api.github.com/repos/${at.repo}/git`;
  const call = async (path: string, method = 'GET', body?: unknown) => {
    const r = await ask(api + path, {
      method,
      headers: { Authorization: `Bearer ${at.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'specimen-publisher', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!r.ok) throw Object.assign(new Error(`GitHub would not ${method === 'GET' ? 'be read' : 'take it'} (${r.status}).`), { status: r.status });
    return (await r.json()) as Record<string, any>;
  };
  // (were the branch moved by someone else between the reading of it and the moving of it, it is all done once more from where it now stands)
  for (let tries = 0; ; tries++) {
    const head = (await call(`/ref/heads/${encodeURIComponent(at.branch)}`)).object.sha as string;
    const base = (await call(`/commits/${head}`)).tree.sha as string;
    const tree = [];
    // (a file with no bytes is taken out of the tree: GitHub reads a null there as a removal)
    for (const f of files) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: f.bytes ? ((await call('/blobs', 'POST', { content: b64(f.bytes), encoding: 'base64' })).sha as string) : null });
    const made = (await call('/trees', 'POST', { base_tree: base, tree })).sha as string;
    const next = (await call('/commits', 'POST', { message, tree: made, parents: [head] })).sha as string;
    try {
      await call(`/refs/heads/${encodeURIComponent(at.branch)}`, 'PATCH', { sha: next, force: false });
      return next;
    } catch (e) {
      if (tries >= 2 || (e as { status?: number }).status !== 422) throw e;
    }
  }
}
