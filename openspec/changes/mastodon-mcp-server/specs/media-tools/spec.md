## ADDED Requirements

### Requirement: Upload media
The server SHALL provide a `mastodon_upload_media` tool to upload a media attachment for use in statuses.

#### Scenario: Upload image file
- **WHEN** `mastodon_upload_media` is called with `file_path` pointing to a valid image file
- **THEN** the server uploads the file and returns the media attachment object with its ID

#### Scenario: Upload with description
- **WHEN** `mastodon_upload_media` is called with `file_path` and `description` (alt text)
- **THEN** the server uploads the file with the alt text and returns the media attachment object

### Requirement: Update media metadata
The server SHALL provide a `mastodon_update_media` tool to update the description or focus point of a previously uploaded media attachment.

#### Scenario: Update alt text
- **WHEN** `mastodon_update_media` is called with `media_id` and `description`
- **THEN** the server updates the media's alt text and returns the updated media object

### Requirement: Get media attachment
The server SHALL provide a `mastodon_get_media` tool to retrieve information about a media attachment.

#### Scenario: Get media info
- **WHEN** `mastodon_get_media` is called with a valid `media_id`
- **THEN** the server returns the media attachment object including URL, type, and metadata
