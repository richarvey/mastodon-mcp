## ADDED Requirements

### Requirement: Search across types
The server SHALL provide a `mastodon_search` tool that searches for accounts, statuses, and hashtags.

#### Scenario: General search
- **WHEN** `mastodon_search` is called with `query` set to `"mastodon"`
- **THEN** the server returns results grouped by `accounts`, `statuses`, and `hashtags`

#### Scenario: Search with type filter
- **WHEN** `mastodon_search` is called with `query` and `type` set to `"accounts"`
- **THEN** the server returns only account results matching the query

#### Scenario: Search with limit
- **WHEN** `mastodon_search` is called with `query` and `limit` set to `5`
- **THEN** the server returns at most 5 results per category

#### Scenario: Search with account scope
- **WHEN** `mastodon_search` is called with `query` and `account_id` set to a valid account ID
- **THEN** the server returns only statuses from that specific account matching the query
