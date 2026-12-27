export default {
  async queue(batch, env) {
    const worker = env.SITE_WORKER;
    if (
      !worker ||
      worker === "example-site" ||
      !env.DEPLOYMENTS_URL ||
      env.DEPLOYMENTS_URL.includes("REPLACE_WITH") ||
      !env.ALERT_FROM ||
      !env.ALERT_TO
    )
      throw new Error("Configure the build alert Worker before use");
    for (const message of batch.messages) {
      const event = message.body;
      if (
        event?.type !== "cf.workersBuilds.worker.build.failed" ||
        event.source?.workerName !== worker
      ) {
        message.ack();
        continue;
      }
      const id = event.payload?.buildUuid;
      const test = id === "notification-test";
      const result = await env.EMAIL.send({
        from: env.ALERT_FROM,
        to: env.ALERT_TO,
        subject: test
          ? "[Test] Build alerts for " + worker
          : "Cloudflare build failed · " + worker,
        text: [
          test
            ? "This is a test of your Cloudflare failure notifications. No build failed."
            : "Cloudflare reported a failed build for " +
              worker +
              ". Check the build log before retrying.",
          /^[a-f0-9-]{36}$/i.test(id) ? "Build ID " + id : "",
          env.DEPLOYMENTS_URL,
        ]
          .filter(Boolean)
          .join("\n\n"),
      });
      console.log("Build alert accepted", result.messageId);
      message.ack();
    }
  },
};
