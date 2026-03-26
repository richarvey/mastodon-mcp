## ADDED Requirements

### Requirement: Tools accept optional account parameter
Every action tool SHALL accept an optional `account` parameter in `username@instance` format to specify which account to use.

#### Scenario: Account parameter provided
- **WHEN** a tool is called with `account` set to `user@mastodon.social`
- **THEN** the server uses the credentials for that specific account

#### Scenario: Account parameter with invalid account
- **WHEN** a tool is called with an `account` value that does not match any registered account
- **THEN** the server returns an error listing all registered accounts

### Requirement: Single account auto-selection
When only one account is registered and no `account` parameter is provided, the server SHALL automatically use that account.

#### Scenario: Auto-select single account
- **WHEN** a tool is called without an `account` parameter and exactly one account is registered
- **THEN** the server uses the single registered account automatically

### Requirement: Multi-account disambiguation prompt
When multiple accounts are registered and no `account` parameter is provided for an action tool, the server SHALL return an error asking the agent to specify which account to use.

#### Scenario: Disambiguation required
- **WHEN** `mastodon_create_status` is called without an `account` parameter and two accounts are registered (`user1@mastodon.social` and `user2@fosstodon.org`)
- **THEN** the server returns an error listing both accounts and asking the agent to specify which one to use

### Requirement: No accounts registered error
When no accounts are registered and any Mastodon API tool is called, the server SHALL return an error directing the user to add an account first.

#### Scenario: No accounts available
- **WHEN** any Mastodon API tool is called with no accounts registered
- **THEN** the server returns an error indicating no accounts are configured and suggesting `mastodon_add_account`
