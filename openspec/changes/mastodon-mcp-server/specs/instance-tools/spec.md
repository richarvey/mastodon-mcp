## ADDED Requirements

### Requirement: Get instance information
The server SHALL provide a `mastodon_get_instance` tool to retrieve information about the connected Mastodon instance.

#### Scenario: Fetch instance info
- **WHEN** `mastodon_get_instance` is called
- **THEN** the server returns instance details including name, description, version, rules, and configuration limits

### Requirement: Get trending hashtags
The server SHALL provide a `mastodon_get_trending_tags` tool to retrieve currently trending hashtags on the instance.

#### Scenario: Fetch trending tags
- **WHEN** `mastodon_get_trending_tags` is called
- **THEN** the server returns a list of trending hashtags with usage statistics

### Requirement: Get trending statuses
The server SHALL provide a `mastodon_get_trending_statuses` tool to retrieve currently trending statuses.

#### Scenario: Fetch trending statuses
- **WHEN** `mastodon_get_trending_statuses` is called
- **THEN** the server returns a list of currently trending statuses on the instance

### Requirement: Get custom emojis
The server SHALL provide a `mastodon_get_custom_emojis` tool to retrieve custom emojis available on the instance.

#### Scenario: Fetch custom emojis
- **WHEN** `mastodon_get_custom_emojis` is called
- **THEN** the server returns a list of custom emojis with shortcodes and image URLs

### Requirement: Get announcements
The server SHALL provide a `mastodon_get_announcements` tool to retrieve server announcements.

#### Scenario: Fetch announcements
- **WHEN** `mastodon_get_announcements` is called
- **THEN** the server returns a list of active announcements from the instance administrators

### Requirement: Get instance directory
The server SHALL provide a `mastodon_get_directory` tool to browse the profile directory of the instance.

#### Scenario: Browse directory
- **WHEN** `mastodon_get_directory` is called with optional `order` and `local` parameters
- **THEN** the server returns a list of accounts from the instance directory
