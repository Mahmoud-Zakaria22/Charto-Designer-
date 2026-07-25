# Database Schema

## Main entities

### User

- id
- email
- created_at
- last_login_at

### Workspace

- id
- name
- owner_id
- created_at

### Membership

- workspace_id
- user_id
- role

### Project

- id
- workspace_id
- name
- description
- status
- last_opened_at
- created_at
- updated_at

### BrandPack

- id
- project_id
- name
- logo_asset_id
- palette_json
- typography_json
- chart_defaults_json
- created_at
- updated_at

### Upload

- id
- project_id
- storage_key
- original_filename
- mime_type
- size_bytes
- checksum
- status
- created_at

### Dataset

- id
- project_id
- upload_id
- source_sheet
- source_table
- schema_json
- row_count
- storage_key
- version
- created_at

### CleaningRun

- id
- dataset_id
- rules_version
- findings_json
- approved_actions_json
- output_dataset_id
- created_at

### Chart

- id
- project_id
- dataset_id
- name
- current_version_id
- created_at
- updated_at

### ChartVersion

- id
- chart_id
- chart_spec_json
- preview_asset_id
- created_by
- created_at

### Template

- id
- name
- category
- source_pptx_asset_id
- preview_asset_id
- layout_json
- version
- status

### PresentationDocument

- id
- project_id
- template_id
- document_json
- current_version
- created_at
- updated_at

### ExportJob

- id
- project_id
- resource_type
- resource_id
- format
- options_json
- status
- output_asset_id
- error_code
- created_at
- completed_at

### InsightRun

- id
- chart_id
- provider
- model
- prompt_version
- input_hash
- output_json
- status
- created_at

### AuditEvent

- id
- workspace_id
- project_id
- user_id
- action
- resource_type
- resource_id
- metadata_json
- created_at
