/**
 * Builds the MCP server: its instructions and every Mastodon tool.
 */

import { McpServer, type RegisteredTool } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AccountStore } from "./auth/store.js";
import { AccountResolver } from "./lib/account-resolver.js";
import { TOOL_ANNOTATIONS } from "./lib/tool-annotations.js";
import { registerAccountManagementTools } from "./tools/account-management.js";
import { registerStatusTools } from "./tools/statuses.js";
import { registerTimelineTools } from "./tools/timelines.js";
import { registerAccountTools } from "./tools/accounts.js";
import { registerSearchTools } from "./tools/search.js";
import { registerNotificationTools } from "./tools/notifications.js";
import { registerMediaTools } from "./tools/media.js";
import { registerInstanceTools } from "./tools/instance.js";
import { registerConversationTools } from "./tools/conversations.js";
import { registerListTools } from "./tools/lists.js";
import { registerFilterTools } from "./tools/filters.js";
import { registerCollectionTools } from "./tools/collections.js";
import { registerProfileTools } from "./tools/profile.js";
import { registerAnnualReportTools } from "./tools/annual-reports.js";

export const SERVER_NAME = "mastodon-mcp";
export const SERVER_VERSION = "1.1.1";

export const SERVER_INSTRUCTIONS = `You are connected to a Mastodon MCP server that provides tools for interacting with the Mastodon social network API.

## Multi-Account Support
This server supports multiple Mastodon accounts across different instances. Each tool that performs an action accepts an optional "account" parameter in the format "username@instance" (e.g., "alice@mastodon.social").

- If only one account is configured, it will be used automatically.
- If multiple accounts are configured and no account is specified, you will receive an error listing available accounts. Ask the user which account to use.
- Use mastodon_list_accounts to see all configured accounts.

## Getting Started
1. Use mastodon_add_account to connect a Mastodon account
2. Follow the OAuth flow by visiting the provided URL
3. Use mastodon_complete_auth with the authorization code to finish setup

## Available Tool Groups
- Account Management: add, remove, list accounts
- Statuses: create, edit, delete, boost, favourite, bookmark toots; quote posts and quote policies
- Timelines: home, public, hashtag, list timelines
- Accounts: profiles, follow, mute, block, relationships
- Search: search accounts, statuses, hashtags
- Notifications: list, filter, dismiss notifications, individually or grouped
- Media: upload and manage media attachments
- Instance: instance info, trends, custom emojis, announcements
- Collections: public, curated lists of accounts
- Profile: edit the profile, featured accounts and featured hashtags
- Annual Reports: year-in-review (Wrapstodon) reports
- Conversations: direct message conversations
- Lists: create and manage lists
- Filters: content filters`;

/** Create an MCP server with all tools registered against the given account store. */
export function createMastodonServer(store: AccountStore): McpServer {
  const resolver = new AccountResolver(store);

  const server = new McpServer(
    { name: SERVER_NAME, version: SERVER_VERSION },
    { instructions: SERVER_INSTRUCTIONS },
  );
  annotateTools(server);

  registerAccountManagementTools(server, store);
  registerStatusTools(server, resolver);
  registerTimelineTools(server, resolver);
  registerAccountTools(server, resolver);
  registerSearchTools(server, resolver);
  registerNotificationTools(server, resolver);
  registerMediaTools(server, resolver);
  registerInstanceTools(server, resolver);
  registerConversationTools(server, resolver);
  registerListTools(server, resolver);
  registerFilterTools(server, resolver);
  registerCollectionTools(server, resolver);
  registerProfileTools(server, resolver);
  registerAnnualReportTools(server, resolver);

  return server;
}

/**
 * Give every tool registered on `server` from now on its title and behaviour
 * hints from TOOL_ANNOTATIONS, and refuse any tool that has none, so a new
 * tool cannot ship without them.
 */
function annotateTools(server: McpServer): void {
  const register = server.tool.bind(server) as (...args: unknown[]) => RegisteredTool;
  (server as unknown as { tool: (...args: unknown[]) => RegisteredTool }).tool = (...args) => {
    const name = args[0] as string;
    const annotations = TOOL_ANNOTATIONS[name];
    if (!annotations) throw new Error(`${name} has no entry in TOOL_ANNOTATIONS (src/lib/tool-annotations.ts)`);
    const tool = register(...args);
    tool.update({ title: annotations.title, annotations });
    return tool;
  };
}
