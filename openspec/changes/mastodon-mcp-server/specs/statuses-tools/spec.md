## ADDED Requirements

### Requirement: Create a status
The server SHALL provide a `mastodon_create_status` tool to publish a new status (toot).

#### Scenario: Post a simple text status
- **WHEN** `mastodon_create_status` is called with `status` set to `"Hello world"`
- **THEN** the server posts the status and returns the created status object including its ID and URL

#### Scenario: Post with visibility
- **WHEN** `mastodon_create_status` is called with `status` and `visibility` set to `"unlisted"`
- **THEN** the status is posted with unlisted visibility

#### Scenario: Post with media attachments
- **WHEN** `mastodon_create_status` is called with `status` and `media_ids` containing previously uploaded media IDs
- **THEN** the status is posted with the specified media attachments

#### Scenario: Post a reply
- **WHEN** `mastodon_create_status` is called with `status` and `in_reply_to_id` set to an existing status ID
- **THEN** the status is posted as a reply to the specified status

### Requirement: Get a status
The server SHALL provide a `mastodon_get_status` tool to retrieve a single status by ID.

#### Scenario: Get existing status
- **WHEN** `mastodon_get_status` is called with a valid `status_id`
- **THEN** the server returns the full status object

#### Scenario: Get non-existent status
- **WHEN** `mastodon_get_status` is called with an invalid `status_id`
- **THEN** the server returns a not-found error

### Requirement: Delete a status
The server SHALL provide a `mastodon_delete_status` tool to delete a status owned by the authenticated user.

#### Scenario: Delete own status
- **WHEN** `mastodon_delete_status` is called with a `status_id` belonging to the authenticated user
- **THEN** the server deletes the status and returns confirmation

### Requirement: Boost a status
The server SHALL provide a `mastodon_boost_status` tool to reblog/boost a status.

#### Scenario: Boost a status
- **WHEN** `mastodon_boost_status` is called with a valid `status_id`
- **THEN** the server boosts the status and returns the reblog status object

### Requirement: Unboost a status
The server SHALL provide a `mastodon_unboost_status` tool to undo a reblog/boost.

#### Scenario: Unboost a previously boosted status
- **WHEN** `mastodon_unboost_status` is called with a `status_id` that was previously boosted
- **THEN** the server removes the boost and returns the original status

### Requirement: Favourite a status
The server SHALL provide a `mastodon_favourite_status` tool to favourite a status.

#### Scenario: Favourite a status
- **WHEN** `mastodon_favourite_status` is called with a valid `status_id`
- **THEN** the server favourites the status and returns the status object

### Requirement: Unfavourite a status
The server SHALL provide a `mastodon_unfavourite_status` tool to undo a favourite.

#### Scenario: Unfavourite a status
- **WHEN** `mastodon_unfavourite_status` is called with a previously favourited `status_id`
- **THEN** the server removes the favourite and returns the status object

### Requirement: Bookmark a status
The server SHALL provide a `mastodon_bookmark_status` tool to bookmark a status.

#### Scenario: Bookmark a status
- **WHEN** `mastodon_bookmark_status` is called with a valid `status_id`
- **THEN** the server bookmarks the status and returns the status object

### Requirement: Unbookmark a status
The server SHALL provide a `mastodon_unbookmark_status` tool to remove a bookmark.

#### Scenario: Unbookmark a status
- **WHEN** `mastodon_unbookmark_status` is called with a previously bookmarked `status_id`
- **THEN** the server removes the bookmark and returns the status object

### Requirement: Get status context
The server SHALL provide a `mastodon_get_status_context` tool to retrieve ancestor and descendant statuses (thread).

#### Scenario: Get thread context
- **WHEN** `mastodon_get_status_context` is called with a valid `status_id`
- **THEN** the server returns the ancestors and descendants of the status

### Requirement: Edit a status
The server SHALL provide a `mastodon_edit_status` tool to edit a previously published status.

#### Scenario: Edit status text
- **WHEN** `mastodon_edit_status` is called with `status_id` and new `status` text
- **THEN** the server updates the status and returns the modified status object

### Requirement: Schedule a status
The server SHALL provide a `mastodon_schedule_status` tool to create a status scheduled for future publication.

#### Scenario: Schedule a status
- **WHEN** `mastodon_create_status` is called with `status` and `scheduled_at` set to a future ISO 8601 timestamp
- **THEN** the server creates a scheduled status and returns the scheduled status object

### Requirement: View scheduled statuses
The server SHALL provide a `mastodon_list_scheduled_statuses` tool to list all pending scheduled statuses.

#### Scenario: List scheduled statuses
- **WHEN** `mastodon_list_scheduled_statuses` is called
- **THEN** the server returns all scheduled statuses for the authenticated user

### Requirement: Cancel a scheduled status
The server SHALL provide a `mastodon_cancel_scheduled_status` tool to cancel a pending scheduled status.

#### Scenario: Cancel scheduled status
- **WHEN** `mastodon_cancel_scheduled_status` is called with a valid `scheduled_status_id`
- **THEN** the server cancels the scheduled status and returns confirmation
