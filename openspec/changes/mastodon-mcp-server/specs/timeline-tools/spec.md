## ADDED Requirements

### Requirement: Get home timeline
The server SHALL provide a `mastodon_get_timeline_home` tool to retrieve the authenticated user's home timeline.

#### Scenario: Fetch home timeline
- **WHEN** `mastodon_get_timeline_home` is called
- **THEN** the server returns a paginated list of statuses from the user's home timeline

#### Scenario: Fetch with pagination
- **WHEN** `mastodon_get_timeline_home` is called with `limit`, `max_id`, or `since_id` parameters
- **THEN** the server returns the corresponding page of results

### Requirement: Get public timeline
The server SHALL provide a `mastodon_get_timeline_public` tool to retrieve the public (federated or local) timeline.

#### Scenario: Fetch federated timeline
- **WHEN** `mastodon_get_timeline_public` is called without `local` parameter
- **THEN** the server returns statuses from the federated public timeline

#### Scenario: Fetch local timeline
- **WHEN** `mastodon_get_timeline_public` is called with `local` set to `true`
- **THEN** the server returns statuses from the local instance timeline only

### Requirement: Get hashtag timeline
The server SHALL provide a `mastodon_get_timeline_hashtag` tool to retrieve statuses tagged with a specific hashtag.

#### Scenario: Fetch hashtag timeline
- **WHEN** `mastodon_get_timeline_hashtag` is called with `hashtag` set to `"mastodon"`
- **THEN** the server returns statuses containing the #mastodon hashtag

### Requirement: Get list timeline
The server SHALL provide a `mastodon_get_timeline_list` tool to retrieve statuses from a specific list.

#### Scenario: Fetch list timeline
- **WHEN** `mastodon_get_timeline_list` is called with a valid `list_id`
- **THEN** the server returns statuses from accounts in the specified list
