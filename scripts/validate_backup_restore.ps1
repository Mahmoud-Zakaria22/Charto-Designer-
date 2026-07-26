$ErrorActionPreference = "Stop"

$restoreDatabase = "charto_restore_check"
if ($restoreDatabase -ne "charto_restore_check") {
  throw "Unexpected restore database target."
}

docker compose exec -T postgres pg_dump `
  --username=charto `
  --dbname=charto `
  --format=custom `
  --file=/tmp/charto_release_check.dump
if ($LASTEXITCODE -ne 0) { throw "Backup failed." }

try {
  docker compose exec -T postgres dropdb `
    --if-exists `
    --username=charto `
    $restoreDatabase
  if ($LASTEXITCODE -ne 0) { throw "Restore database cleanup failed." }

  docker compose exec -T postgres createdb `
    --username=charto `
    $restoreDatabase
  if ($LASTEXITCODE -ne 0) { throw "Restore database creation failed." }

  docker compose exec -T postgres pg_restore `
    --username=charto `
    --dbname=$restoreDatabase `
    --exit-on-error `
    /tmp/charto_release_check.dump
  if ($LASTEXITCODE -ne 0) { throw "Restore failed." }

  $revision = docker compose exec -T postgres psql `
    --username=charto `
    --dbname=$restoreDatabase `
    --tuples-only `
    --no-align `
    --command="SELECT version_num FROM alembic_version"
  if ($LASTEXITCODE -ne 0) { throw "Restored database validation failed." }
  if ($revision.Trim() -ne "20260726_0010") {
    throw "Restored database has unexpected migration revision: $revision"
  }

  $tableCount = docker compose exec -T postgres psql `
    --username=charto `
    --dbname=$restoreDatabase `
    --tuples-only `
    --no-align `
    --command="SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public'"
  if ($LASTEXITCODE -ne 0) { throw "Restored schema inventory failed." }
  if ([int]$tableCount.Trim() -lt 20) {
    throw "Restored database is missing application tables."
  }

  Write-Output "Backup and restore validation passed at revision $($revision.Trim())."
}
finally {
  docker compose exec -T postgres dropdb `
    --if-exists `
    --username=charto `
    $restoreDatabase
  docker compose exec -T postgres rm -f /tmp/charto_release_check.dump
}
