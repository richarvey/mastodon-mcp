## ADDED Requirements

### Requirement: List filters
The server SHALL provide a `mastodon_get_filters` tool to retrieve all content filters for the authenticated user.

#### Scenario: Fetch all filters
- **WHEN** `mastodon_get_filters` is called
- **THEN** the server returns all filters with their titles, keywords, contexts, and actions

### Requirement: Get a single filter
The server SHALL provide a `mastodon_get_filter` tool to retrieve a specific filter by ID.

#### Scenario: Fetch filter details
- **WHEN** `mastodon_get_filter` is called with a valid `filter_id`
- **THEN** the server returns the filter object with its keywords and settings

### Requirement: Create a filter
The server SHALL provide a `mastodon_create_filter` tool to create a new content filter.

#### Scenario: Create keyword filter
- **WHEN** `mastodon_create_filter` is called with `title`, `context` (e.g., `["home", "public"]`), `filter_action` (e.g., `"warn"`), and `keywords`
- **THEN** the server creates the filter and returns the new filter object

### Requirement: Update a filter
The server SHALL provide a `mastodon_update_filter` tool to update an existing filter's settings.

#### Scenario: Update filter action
- **WHEN** `mastodon_update_filter` is called with `filter_id` and updated fields
- **THEN** the server updates the filter and returns the modified filter object

### Requirement: Delete a filter
The server SHALL provide a `mastodon_delete_filter` tool to delete a content filter.

#### Scenario: Delete filter
- **WHEN** `mastodon_delete_filter` is called with a valid `filter_id`
- **THEN** the server deletes the filter and returns confirmation
