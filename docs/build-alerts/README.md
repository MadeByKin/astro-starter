# Build failure emails

Use this optional setup for a site deployed by Cloudflare Workers Builds. A failed build sends an event to a dedicated Queue. A separate Worker consumes it and emails the site owner. Stacki can stay closed. Sanity webhook failures that never start a build require separate checks in Sanity.

## Configure one site

1. Confirm the Cloudflare account with `npx wrangler whoami`. Check Queues and Email Sending availability, costs and destination verification requirements. Reuse a verified sending domain where possible. Otherwise follow [Cloudflare Email Sending setup](https://developers.cloudflare.com/email-service/get-started/send-emails/) on an approved subdomain. Check DNS status and verify the recipient in Cloudflare if required by the plan.
2. From the generated project root, copy [index.mjs](index.mjs) and [wrangler.jsonc](wrangler.jsonc) to a new `ops/build-alerts/` directory. Leave the site Worker configuration intact. Use a private checkout for real addresses. Never include API tokens, deploy hook URLs or Sanity credentials.
3. In the copied configuration replace the notifier name and Queue name with unique names. Set `SITE_WORKER` to the exact site Worker name, `DEPLOYMENTS_URL` to its dashboard deployments page and `ALERT_FROM` and `ALERT_TO` to approved addresses. Match both addresses in the email binding allowlists. Leave public routes disabled. The recipient is fixed in configuration and never comes from the event.
4. Substitute the same site and Queue names below. Run from the project root using its installed Wrangler. Only create the Queue and subscription once.

```sh
npx wrangler queues create example-build-failures
npx wrangler deploy --config ops/build-alerts/wrangler.jsonc --dry-run
npx wrangler deploy --config ops/build-alerts/wrangler.jsonc
npx wrangler queues subscription create example-build-failures --source workersBuilds.worker --worker-name example-site --events build.failed
```

Confirm the subscription is enabled and scoped to the site, with the notifier as the Queue’s only consumer. The subscription listens for all failed builds of that Worker, including branch builds. See [event schemas](https://developers.cloudflare.com/queues/event-subscriptions/events-schemas/).

## Test delivery without breaking the site

Send one JSON message to the dedicated Queue using the [Queues API](https://developers.cloudflare.com/api/resources/queues/subresources/messages/methods/push/). Replace the account ID, Queue ID and site name. Supply a scoped Cloudflare token through the environment. This sends a real email marked as a test.

```sh
curl --fail-with-body -X POST \
  "https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/queues/${QUEUE_ID}/messages" \
  -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
  -H "Content-Type: application/json" \
  --data '{"content_type":"json","body":{"type":"cf.workersBuilds.worker.build.failed","source":{"type":"workersBuilds.worker","workerName":"example-site"},"payload":{"status":"failed","buildUuid":"notification-test"}}}'
```

Verify the inbox, dashboard link, consumer logs and empty backlog. This checks Queue-to-inbox delivery. Check the subscription separately or use an approved failing test branch to exercise the full path. A send exception leaves the event unacknowledged for up to three retries at 60-second intervals. Troubleshoot sender DNS, recipient verification and both binding allowlists before retrying. Duplicates are possible. Configure a dead-letter queue if failed deliveries need retention.

## Remove a site

Disable and remove its subscription, check the queue for pending messages, detach the consumer, then remove the dedicated notifier and Queue. Preserve shared email domains, DNS records and unrelated credentials.
