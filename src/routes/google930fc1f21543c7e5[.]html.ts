import { createFileRoute } from "@tanstack/react-router";

const verificationContent = "google-site-verification: google930fc1f21543c7e5.html";

export const Route = createFileRoute("/google930fc1f21543c7e5.html")({
  server: {
    handlers: {
      GET: async () => new Response(verificationContent, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      }),
    },
  },
});
