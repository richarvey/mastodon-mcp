## ADDED Requirements

### Requirement: List all lists
The server SHALL provide a `mastodon_get_lists` tool to retrieve all lists created by the authenticated user.

#### Scenario: Fetch all lists
- **WHEN** `mastodon_get_lists` is called
- **THEN** the server returns all lists with their IDs and titles

### Requirement: Get a single list
The server SHALL provide a `mastodon_get_list` tool to retrieve a specific list by ID.

#### Scenario: Fetch list details
- **WHEN** `mastodon_get_list` is called with a valid `list_id`
- **THEN** the server returns the list object with its title and reply policy

### Requirement: Create a list
The server SHALL provide a `mastodon_create_list` tool to create a new list.

#### Scenario: Create list
- **WHEN** `mastodon_create_list` is called with `title` set to `"Tech News"`
- **THEN** the server creates the list and returns the new list object

### Requirement: Update a list
The server SHALL provide a `mastodon_update_list` tool to update a list's title or reply policy.

#### Scenario: Update list title
- **WHEN** `mastodon_update_list` is called with `list_id` and `title`
- **THEN** the server updates the list and returns the updated list object

### Requirement: Delete a list
The server SHALL provide a `mastodon_delete_list` tool to delete a list.

#### Scenario: Delete list
- **WHEN** `mastodon_delete_list` is called with a valid `list_id`
- **THEN** the server deletes the list and returns confirmation

### Requirement: Get list accounts
The server SHALL provide a `mastodon_get_list_accounts` tool to list accounts in a specific list.

#### Scenario: Fetch list members
- **WHEN** `mastodon_get_list_accounts` is called with a valid `list_id`
- **THEN** the server returns the accounts that are members of the specified list

### Requirement: Add accounts to a list
The server SHALL provide a `mastodon_add_list_accounts` tool to add accounts to a list.

#### Scenario: Add accounts
- **WHEN** `mastodon_add_list_accounts` is called with `list_id` and `account_ids`
- **THEN** the server adds the specified accounts to the list

### Requirement: Remove accounts from a list
The server SHALL provide a `mastodon_remove_list_accounts` tool to remove accounts from a list.

#### Scenario: Remove accounts
- **WHEN** `mastodon_remove_list_accounts` is called with `list_id` and `account_ids`
- **THEN** the server removes the specified accounts from the list
