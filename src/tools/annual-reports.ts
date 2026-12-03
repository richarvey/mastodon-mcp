/**
 * Annual report ("Wrapstodon") tools (Mastodon 4.6+).
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { AccountResolver } from "../lib/account-resolver.js";
import { run } from "../lib/tool-result.js";

const accountParam = z.string().optional().describe("Account handle (username@instance)");
const yearParam = z.number().int().describe("The year of the report, e.g. 2026");

export function registerAnnualReportTools(server: McpServer, resolver: AccountResolver): void {
  server.tool(
    "mastodon_get_annual_report_state",
    "Check whether a year-in-review (Wrapstodon) report exists for a year (Mastodon 4.6+). State is one of available, generating, eligible or ineligible. The `wrapstodon` field of mastodon_get_instance gives the year currently on offer, if any.",
    {
      year: yearParam,
      account: accountParam,
    },
    async ({ year, account }) =>
      run(() => resolver.resolveClient(account).client.get(`/api/v1/annual_reports/${year}/state`)),
  );

  server.tool(
    "mastodon_generate_annual_report",
    "Request generation of the year-in-review (Wrapstodon) report for a year whose state is `eligible` (Mastodon 4.6+). Generation runs in the background; poll mastodon_get_annual_report_state until it is `available`.",
    {
      year: yearParam,
      account: accountParam,
    },
    async ({ year, account }) =>
      run(async () => {
        await resolver.resolveClient(account).client.post(`/api/v1/annual_reports/${year}/generate`);
        return `Requested generation of the ${year} annual report. Check mastodon_get_annual_report_state for progress.`;
      }),
  );

  server.tool(
    "mastodon_get_annual_report",
    "Get the generated year-in-review (Wrapstodon) report for a year (Mastodon 4.6+).",
    {
      year: yearParam,
      account: accountParam,
    },
    async ({ year, account }) =>
      run(() => resolver.resolveClient(account).client.get(`/api/v1/annual_reports/${year}`)),
  );
}
