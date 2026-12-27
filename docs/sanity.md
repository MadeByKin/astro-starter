# Sanity sites

Use the original starter checkout to generate a new site. Local content remains the default. Select the intended Sanity project ID and dataset explicitly. The generator writes local code only. It does not provision accounts, create content or deploy anything.

```sh
npm run new -- ../client-site --cms=sanity --sanity-project=yourprojectid --sanity-dataset=production --site=https://client.example
cd ../client-site
npm ci
npm --prefix studio install
npm --prefix studio run check
npm run check
npm run build:site
```

Commit the Studio lockfile created by the first install. Use `npm --prefix studio ci` on later checkouts. Run `npm --prefix studio run dev` for the separate local Sanity Studio. Sign in with the intended account. Hosting the Studio and adding allowed preview origins are project-specific steps.

## Connect Stacki

Open the generated Astro project root. In Settings → CMS connections select Sanity and match both values in `studio/sanity.config.js` with the saved connection. The same pair appears in the query URL in `src/content.config.ts`. If you switch datasets, change both files, check the connection again and reopen the site. Never commit an editor key.

The CMS panel can show zero items while the collection contains drafts. Open the collection to check. Changes made in Stacki were saved as drafts in our test. A Sanity edit and a deletion appeared after closing and reopening the collection. The open item remained stale and a later Stacki edit overwrote a newer change to the same field without warning. Reopen before editing and coordinate who edits each document. Treat simultaneous editing as unsafe until verified on the installed version.

## Content model

Use one Site document for a fallback project description. Set the site name, origin and global defaults in `src/consts.ts`. Publish referenced people before projects. Projects use a unique lowercase hyphenated slug, title and optional summary, person, cover with alt text and HTTPS HLS playlist. The sections array supports paragraphs, headings, bold and italic spans, images and labelled HLS video. Additional Portable Text marks, lists and embeds require extending the Studio schema, projection, validation and renderer together.

A project title and summary provide metadata unless search overrides are set. Missing descriptions fall back to Site and then the site constants. A noindex page is still publicly reachable and listed on /projects. Its robots tag excludes it from the generated sitemap. Use drafts for unpublished work.

## Publishing and handover

1. Test the client role with a disposable record. Verify draft isolation before selecting Publish on the **document**.
2. Astro queries the published perspective at build time. Public datasets need no token. For a private dataset set SANITY_VIEW_TOKEN to a read-only token in the local ignored .env and build environment. Keep it out of public variables, the Studio bundle and version control.
3. Rebuild after publishing, changing a slug or unpublishing. Restart development if cached content persists. Check /projects, the detail route, linked names, images, actual video playback, metadata and dist/sitemap-0.xml. Invalid records fail the build. A dataset with no published projects yields an empty listing.
4. Choose one hosting workflow. For client publishing use Workers Builds as described below. Leave Stacki Hosting off. Stacki remains optional for editing.
5. Check the deployed route and its removal after unpublishing. Confirm who monitors failed builds and who can retry them.

## Preview a project

Open `/studio/structure` on the deployed site, sign in, select **Project**, open a document and choose **Preview**. Toggle **Phone width** or **Full width**. Use the form to edit, then review the saved draft before publishing. Only authorised Sanity users can read drafts. Anyone with access to the public Studio URL can load its login screen and empty layout.

The preview uses the current document in Studio and a script-free frame built with the site's Astro styles. It shows video labels and omits playback and motion. Verify those on the deployed page. Changes to layout or content fields need corresponding changes to the preview frame and renderer. Avoid sensitive uploads to public asset URLs.

Run `npm run build:site` to build Astro, regenerate the empty frame and include Studio under dist/studio. Plain `npm run build` produces only the Astro build and is insufficient for hosting Studio. For full local testing run `npx wrangler dev --local --port 8799` after the combined build. Allow the exact local origin in Sanity if signing in. Standalone Studio dev lacks the site's built assets. With Wrangler running, use `BASE_URL=http://127.0.0.1:8799 PLAYWRIGHT_CHANNEL=chrome node tests/draft-preview.mjs` for the fixture checks.

## Automatic publishing

1. Commit both lockfiles and follow [Cloudflare setup](cloudflare.md). Connect the client repository and production branch in Workers Builds. Use `npm run build:cloudflare` for the build and `npx wrangler deploy` for deployment. The build installs Studio dependencies with npm ci. Grant only the required deployment permissions. Verify the initial deployment and a direct visit to /studio/structure.
2. In Sanity project API settings, allow credentials for the exact deployed HTTPS origin, without a path. Use a trusted origin and restrict who can deploy code there.
3. In Worker settings under Builds, create a [deploy hook](https://developers.cloudflare.com/workers/ci-cd/builds/deploy-hooks/) for the production branch. Keep its URL private. Anyone with the URL can start builds. Never put it in source or browser bundles.
4. In Sanity API settings create a [webhook](https://www.sanity.io/docs/content-lake/webhooks) for the selected dataset only. POST to that URL on create, update and delete. Leave drafts and versions disabled. Use this filter to include linked records and deletions.

```groq
coalesce(after()._type, before()._type) in ["project", "person", "site"]
```

Set projection to `{"source": "sanity"}`. The build reads published content directly. Each matching change can start a build, including unpublishing or renaming a slug. No editor app or Git commit is required for content changes.

5. Test a draft first. Verify Preview and confirm the public URL stays unpublished with no new build. Publish, check Sanity delivery history, then wait for Cloudflare deployment and check the listing and detail URL. Unpublish and confirm removal after the next deployment.
6. A successful webhook delivery only confirms the build request. Configure failure notifications for the site owner before handover. For missing builds check webhook attempts, dataset, filter and branch. For failed builds inspect Cloudflare logs, fix the content or configuration and retry the production build. Check the live result before telling the client it is published.

## Client roles

Assign access on the intended Sanity project. Check role availability on the client's plan and review access across datasets. Keep administrative access with the site owner. Each client should use their own login. Never share a Stacki integration token.

| Sanity role | Read drafts | Write drafts | Write published content |
| --- | --- | --- | --- |
| Viewer | Yes | No | No |
| Contributor | Yes | Yes | No |
| Editor | Yes | Yes | Yes |

Use Editor for a client responsible for publishing. Use Contributor when someone else approves changes. Viewer includes unpublished content, so use the public site for published-only review. Recheck [Sanity permissions](https://www.sanity.io/docs/content-lake/roles-concepts) on handover. These are API permissions. Test Studio with the client's actual account, including the Preview tab, before inviting the wider team.

## Operations

See [Build failure emails](build-alerts/README.md) for the optional Cloudflare Queue, notifier Worker and delivery test.

- To rotate a deploy hook, pause the Sanity webhook during a quiet window. Revoke the old Cloudflare deploy hook, create its replacement on the production branch, update the existing Sanity URL and re-enable delivery. Keep the URL out of logs. Publish a test change, verify a successful build and check the live result. Reconcile any edits made during the pause.
- For [Workers Builds alerts](https://developers.cloudflare.com/changelog/post/2025-12-11-builds-event-subscriptions/), provision a per-site Queue and a queue-only consumer. Subscribe to `build.failed` for the named Worker. Restrict senders and recipients, verify the destination on plans that require it, and test with a labelled sample event. Check delivery and monitor retries. Keep email credentials, recipient addresses and DNS settings out of the starter.
- Build alerts cover failures after Cloudflare starts a build. Check Sanity webhook attempts separately when a publish starts no build. Watch for expired credentials and plan changes.
