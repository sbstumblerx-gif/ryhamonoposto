import { auth, defineMcp } from "@lovable.dev/mcp-js";
import listRaces from "./tools/list-races";
import listDrivers from "./tools/list-drivers";
import listSessions from "./tools/list-calendar-sessions";
import getStandings from "./tools/get-standings";
import getTeamStandings from "./tools/get-team-standings";
import { getDriverContracts, getTeamEngine } from "./tools/get-contracts-and-engines";
import getLatestRace from "./tools/get-latest-race";
import getRaceResult from "./tools/get-race-result";
import readPublicData from "./tools/read-public-data";
import searchRyhamonoposto from "./tools/search-ryhamonoposto";

// Vite inlines the stable ref; the published SUPABASE_URL may be a proxy.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "ryh-monoposto",
  title: "RyhäMonoposto",
  version: "0.4.0",
  instructions: "Authenticated read-only access to RyhäMonoposto series data using OAuth. Available information includes active-season driver and team standings, driver contract records, team engine suppliers, races and results, calendar sessions, site search, and public datasets. Tools perform bounded reads under the signed-in caller's permissions; they cannot create, update or delete anything. Standings without a year always mean the explicitly active season, never all-time totals. Missing or unknown contract values must not be guessed.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [
    listRaces,
    listDrivers,
    listSessions,
    getStandings,
    getTeamStandings,
    getDriverContracts,
    getTeamEngine,
    getLatestRace,
    getRaceResult,
    searchRyhamonoposto,
    readPublicData,
  ],
});