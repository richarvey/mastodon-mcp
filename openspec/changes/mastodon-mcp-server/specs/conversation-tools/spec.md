## ADDED Requirements

### Requirement: List conversations
The server SHALL provide a `mastodon_get_conversations` tool to retrieve the authenticated user's direct message conversations.

#### Scenario: Fetch conversations
- **WHEN** `mastodon_get_conversations` is called
- **THEN** the server returns a paginated list of conversations with the last status in each

### Requirement: Delete a conversation
The server SHALL provide a `mastodon_delete_conversation` tool to remove a conversation from the user's view.

#### Scenario: Delete conversation
- **WHEN** `mastodon_delete_conversation` is called with a valid `conversation_id`
- **THEN** the server removes the conversation from the user's list

### Requirement: Mark conversation as read
The server SHALL provide a `mastodon_mark_conversation_read` tool to mark a conversation as read.

#### Scenario: Mark as read
- **WHEN** `mastodon_mark_conversation_read` is called with a valid `conversation_id`
- **THEN** the server marks the conversation as read and returns the updated conversation object
