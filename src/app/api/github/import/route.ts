import { z } from "zod";
import { db } from "@/db";
import { importedSources } from "@/db/schema";
import { fail, ok, parseJson, route } from "@/lib/api";
import { fetchGithubImport } from "@/features/github/client";
import { parseGithubUsername } from "@/features/github/url";
import { GithubError } from "@/features/github/types";
import { getEnv } from "@/lib/env";

export const dynamic = "force-dynamic";

export const POST = route({ limit: { name: "github-import", max: 20, windowMs: 10 * 60_000 } }, async ({ req, user }) => {
  const { url } = await parseJson(req, z.object({ url: z.string().min(1, "Enter a GitHub profile URL").max(300) }));
  const username = parseGithubUsername(url);
  if (!username) return fail(400, "That doesn't look like a GitHub profile URL. Try https://github.com/your-username.", "invalid_url");
  try {
    const data = await fetchGithubImport(username, getEnv().GITHUB_TOKEN);
    await db.insert(importedSources).values({
      userId: user.id,
      sourceType: "github",
      sourceUrl: data.profileUrl,
      metadataJson: { username: data.username, repoCount: data.repos.length, fetchedAt: data.fetchedAt },
    });
    return ok(data);
  } catch (error) {
    if (error instanceof GithubError) return fail(error.status, error.message, error.code);
    throw error;
  }
});
