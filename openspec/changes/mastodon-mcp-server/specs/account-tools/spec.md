## ADDED Requirements

### Requirement: Get own profile
The server SHALL provide a `mastodon_get_own_account` tool to retrieve the authenticated user's profile information.

#### Scenario: Fetch own profile
- **WHEN** `mastodon_get_own_account` is called
- **THEN** the server returns the authenticated user's account object including display name, bio, follower/following counts

### Requirement: Get another user's profile
The server SHALL provide a `mastodon_get_account` tool to retrieve any user's public profile by account ID.

#### Scenario: Fetch user profile by ID
- **WHEN** `mastodon_get_account` is called with a valid `account_id`
- **THEN** the server returns the specified user's public account object

### Requirement: Lookup account by handle
The server SHALL provide a `mastodon_lookup_account` tool to find an account by `username@domain` or local username.

#### Scenario: Lookup by full handle
- **WHEN** `mastodon_lookup_account` is called with `acct` set to `"user@mastodon.social"`
- **THEN** the server returns the matching account object

### Requirement: Get account statuses
The server SHALL provide a `mastodon_get_account_statuses` tool to retrieve statuses posted by a specific account.

#### Scenario: Fetch user's statuses
- **WHEN** `mastodon_get_account_statuses` is called with a valid `account_id`
- **THEN** the server returns a paginated list of that user's statuses

### Requirement: Follow an account
The server SHALL provide a `mastodon_follow_account` tool to follow a user.

#### Scenario: Follow a user
- **WHEN** `mastodon_follow_account` is called with a valid `account_id`
- **THEN** the server sends a follow request and returns the updated relationship object

### Requirement: Unfollow an account
The server SHALL provide a `mastodon_unfollow_account` tool to unfollow a user.

#### Scenario: Unfollow a user
- **WHEN** `mastodon_unfollow_account` is called with a valid `account_id`
- **THEN** the server unfollows the user and returns the updated relationship object

### Requirement: Mute an account
The server SHALL provide a `mastodon_mute_account` tool to mute a user.

#### Scenario: Mute a user
- **WHEN** `mastodon_mute_account` is called with a valid `account_id`
- **THEN** the server mutes the account and returns the updated relationship

### Requirement: Unmute an account
The server SHALL provide a `mastodon_unmute_account` tool to unmute a user.

#### Scenario: Unmute a user
- **WHEN** `mastodon_unmute_account` is called with a valid `account_id`
- **THEN** the server unmutes the account and returns the updated relationship

### Requirement: Block an account
The server SHALL provide a `mastodon_block_account` tool to block a user.

#### Scenario: Block a user
- **WHEN** `mastodon_block_account` is called with a valid `account_id`
- **THEN** the server blocks the account and returns the updated relationship

### Requirement: Unblock an account
The server SHALL provide a `mastodon_unblock_account` tool to unblock a user.

#### Scenario: Unblock a user
- **WHEN** `mastodon_unblock_account` is called with a valid `account_id`
- **THEN** the server unblocks the account and returns the updated relationship

### Requirement: Get relationships
The server SHALL provide a `mastodon_get_relationships` tool to check the relationship between the authenticated user and one or more accounts.

#### Scenario: Check relationships
- **WHEN** `mastodon_get_relationships` is called with an array of `account_ids`
- **THEN** the server returns relationship objects indicating follow/block/mute status for each

### Requirement: Get followers
The server SHALL provide a `mastodon_get_followers` tool to list an account's followers.

#### Scenario: List followers
- **WHEN** `mastodon_get_followers` is called with a valid `account_id`
- **THEN** the server returns a paginated list of accounts that follow the specified user

### Requirement: Get following
The server SHALL provide a `mastodon_get_following` tool to list accounts that a user follows.

#### Scenario: List following
- **WHEN** `mastodon_get_following` is called with a valid `account_id`
- **THEN** the server returns a paginated list of accounts followed by the specified user
