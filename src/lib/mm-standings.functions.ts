import { createServerFn } from "@tanstack/react-start";
export const getPublicStandings = createServerFn({ method: "GET" }).handler(async () => {
  const { readPublicStandings } = await import("./mm-standings.server");
  return readPublicStandings();
});
