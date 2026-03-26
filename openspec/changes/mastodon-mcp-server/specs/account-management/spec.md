## ADDED Requirements

### Requirement: Server supports any Mastodon-compatible instance
The server SHALL support connecting to any Mastodon-compatible instance at any domain. The server MUST NOT be hardcoded or limited to specific instances. Instance discovery SHALL be driven entirely by the `instance_url` provided by the user.

#### Scenario: Connect to a custom instance
- **WHEN** the user calls `mastodon_add_account` with `instance_url` set to `https://mastodon.squarecows.com`
- **THEN** the server registers an app on that instance, completes OAuth, and stores the account as available

#### Scenario: Connect to multiple different instances
- **WHEN** the user adds accounts on `https://mastodon.squarecows.com`, `https://fosstodon.org`, and `https://hachyderm.io`
- **THEN** all three accounts are available and independently usable

### Requirement: User can add a Mastodon account via OAuth
The server SHALL provide a tool to initiate OAuth authentication with any Mastodon-compatible instance. The server MUST register an app on the instance, direct the user through authorization, and store the resulting access token.

#### Scenario: Add account with browser redirect
- **WHEN** the user calls `mastodon_add_account` with `instance_url` set to `https://mastodon.social`
- **THEN** the server registers an app on mastodon.social, returns an authorization URL for the user to visit, and waits for the OAuth callback to complete authentication

#### Scenario: Add account with OOB code
- **WHEN** the user calls `mastodon_add_account` with `instance_url` and `method` set to `oob`
- **THEN** the server returns an authorization URL and accepts the authorization code via a follow-up `mastodon_complete_auth` tool call

#### Scenario: Add account on a non-Mastodon instance
- **WHEN** the user calls `mastodon_add_account` with an instance URL that does not support the Mastodon API
- **THEN** the server returns an error indicating the instance is not compatible

### Requirement: User can list registered accounts
The server SHALL provide a tool to list all registered accounts with their instance URL and username.

#### Scenario: List accounts
- **WHEN** the user calls `mastodon_list_accounts`
- **THEN** the server returns a list of all registered accounts in `username@instance` format

#### Scenario: No accounts registered
- **WHEN** the user calls `mastodon_list_accounts` with no accounts configured
- **THEN** the server returns an empty list with a message suggesting to add an account

### Requirement: User can remove a registered account
The server SHALL provide a tool to remove a previously registered account and revoke its OAuth token.

#### Scenario: Remove existing account
- **WHEN** the user calls `mastodon_remove_account` with `account` set to `user@mastodon.social`
- **THEN** the server revokes the OAuth token on the instance and removes the account from local storage

#### Scenario: Remove non-existent account
- **WHEN** the user calls `mastodon_remove_account` with an account identifier that doesn't exist
- **THEN** the server returns an error indicating the account was not found

### Requirement: Credentials are stored securely
The server SHALL store OAuth tokens and app credentials in an encrypted local file. Tokens MUST NOT be logged or exposed in tool responses.

#### Scenario: Credential persistence
- **WHEN** the user adds an account and restarts the server
- **THEN** the account remains available without re-authentication

#### Scenario: Token not exposed in responses
- **WHEN** any tool is called
- **THEN** the OAuth access token is never included in tool response content
