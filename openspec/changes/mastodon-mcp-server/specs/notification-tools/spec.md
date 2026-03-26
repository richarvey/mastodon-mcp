## ADDED Requirements

### Requirement: List notifications
The server SHALL provide a `mastodon_get_notifications` tool to retrieve the authenticated user's notifications.

#### Scenario: Fetch all notifications
- **WHEN** `mastodon_get_notifications` is called
- **THEN** the server returns a paginated list of notifications

#### Scenario: Filter by type
- **WHEN** `mastodon_get_notifications` is called with `types` set to `["mention", "favourite"]`
- **THEN** the server returns only mention and favourite notifications

#### Scenario: Exclude types
- **WHEN** `mastodon_get_notifications` is called with `exclude_types` set to `["follow"]`
- **THEN** the server returns all notifications except follow notifications

### Requirement: Get a single notification
The server SHALL provide a `mastodon_get_notification` tool to retrieve a specific notification by ID.

#### Scenario: Fetch specific notification
- **WHEN** `mastodon_get_notification` is called with a valid `notification_id`
- **THEN** the server returns the notification object

### Requirement: Dismiss a notification
The server SHALL provide a `mastodon_dismiss_notification` tool to dismiss a single notification.

#### Scenario: Dismiss notification
- **WHEN** `mastodon_dismiss_notification` is called with a valid `notification_id`
- **THEN** the server dismisses the notification and returns confirmation

### Requirement: Clear all notifications
The server SHALL provide a `mastodon_clear_notifications` tool to dismiss all notifications.

#### Scenario: Clear all
- **WHEN** `mastodon_clear_notifications` is called
- **THEN** the server clears all notifications for the authenticated user
