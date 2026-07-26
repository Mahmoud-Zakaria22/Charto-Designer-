# Backup and Restore

The release gate runs `scripts/validate_backup_restore.ps1`.

It creates a PostgreSQL custom-format backup inside the local database
container, restores it into the exact temporary database
`charto_restore_check`, verifies the Alembic revision and application-table
inventory, then drops only that temporary database and removes the temporary
dump.

Production operations must store encrypted backups in a separate failure
domain, define retention and point-in-time recovery, monitor backup age, and
rehearse restore on the same major PostgreSQL version before every release.
