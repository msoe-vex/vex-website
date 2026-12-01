import { TARGET_REPO, bytesToBase64 } from "../auth/githubAuth";

export interface GitHubFileCommitResult {
    content: { name: string; path: string; sha: string; html_url: string };
    commit: { sha: string; message: string; html_url: string };
}

export interface PullRequestResult {
    number: number;
    html_url: string;
    title: string;
    state: string;
}

export function utf8ToBase64(str: string): string {
    return bytesToBase64(new TextEncoder().encode(str));
}

function encodeRepoPath(filePath: string): string {
    return filePath.split("/").map(encodeURIComponent).join("/");
}

async function ghFetch<T>(
    token: string,
    repoPath: string,
    errorPrefix: string,
    init: RequestInit = {}
): Promise<T> {
    const res = await fetch(`https://api.github.com/repos/${TARGET_REPO}/${repoPath}`, {
        ...init,
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/vnd.github.v3+json",
            ...(init.body ? { "Content-Type": "application/json" } : {}),
            ...init.headers,
        },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`${errorPrefix}: ${err.message || res.status}`);
    }
    return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

async function getExistingFileSha(token: string, branch: string, encodedPath: string): Promise<string | undefined> {
    try {
        const data = await ghFetch<{ sha: string }>(
            token,
            `contents/${encodedPath}?ref=${encodeURIComponent(branch)}`,
            "Lookup failed"
        );
        return data.sha;
    } catch {
        return undefined;
    }
}

export async function createBranch(token: string, newBranchName: string, baseBranch = "main"): Promise<string> {
    const branchData = await ghFetch<{ commit: { sha: string } }>(
        token,
        `branches/${encodeURIComponent(baseBranch)}`,
        `Failed to read base branch '${baseBranch}'`
    );
    const baseSha = branchData.commit.sha;
    await ghFetch(token, "git/refs", `Failed to create branch '${newBranchName}'`, {
        method: "POST",
        body: JSON.stringify({ ref: `refs/heads/${newBranchName}`, sha: baseSha }),
    });
    return baseSha;
}

export async function deleteBranch(token: string, branchName: string): Promise<void> {
    const res = await fetch(
        `https://api.github.com/repos/${TARGET_REPO}/git/refs/heads/${encodeRepoPath(branchName)}`,
        {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github.v3+json",
            },
        }
    );
    if (!res.ok && res.status !== 404) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`Failed to delete branch '${branchName}': ${err.message || res.status}`);
    }
}

export async function commitFile(
    token: string,
    branch: string,
    filePath: string,
    content: string,
    commitMessage: string,
    isBase64 = false
): Promise<GitHubFileCommitResult> {
    const encodedPath = encodeRepoPath(filePath);
    const existingSha = await getExistingFileSha(token, branch, encodedPath);

    return ghFetch<GitHubFileCommitResult>(token, `contents/${encodedPath}`, `Failed to commit file ${filePath}`, {
        method: "PUT",
        body: JSON.stringify({
            message: commitMessage,
            content: isBase64 ? content : utf8ToBase64(content),
            branch,
            ...(existingSha ? { sha: existingSha } : {}),
        }),
    });
}

export async function deleteFile(
    token: string,
    branch: string,
    filePath: string,
    commitMessage: string
): Promise<void> {
    const encodedPath = encodeRepoPath(filePath);
    const sha = await getExistingFileSha(token, branch, encodedPath);
    if (!sha) return;

    await ghFetch(token, `contents/${encodedPath}`, `Failed to delete ${filePath}`, {
        method: "DELETE",
        body: JSON.stringify({ message: commitMessage, sha, branch }),
    });
}

export async function createPullRequest(
    token: string,
    branch: string,
    title: string,
    body: string,
    base = "main"
): Promise<PullRequestResult> {
    const data = await ghFetch<PullRequestResult>(token, "pulls", "Failed to create pull request", {
        method: "POST",
        body: JSON.stringify({ title, head: branch, base, body }),
    });
    return { number: data.number, html_url: data.html_url, title: data.title, state: data.state };
}
