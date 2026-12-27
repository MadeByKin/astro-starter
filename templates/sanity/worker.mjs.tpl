import { handleContact } from "./contact.mjs";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/contact") return handleContact(request, env);
    const response = await env.ASSETS.fetch(request);
    if (
      response.status === 404 &&
      url.pathname.startsWith("/studio/") &&
      request.method === "GET" &&
      request.headers.get("Accept")?.includes("text/html")
    ) {
      return env.ASSETS.fetch(new URL("/studio", url).href);
    }
    return response;
  },
};
