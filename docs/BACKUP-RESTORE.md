# Development backup and recovery

## Create a private archive

Run from the local owner account. Keep all files on D. Back up before changing the schema.

```powershell
Set-Location -LiteralPath D:\ToolGuard\app
$env:TEMP = $env:TMP = 'D:\ToolGuard\local\temporary'
npm.cmd run db:start
.\node_modules\.bin\tsx.cmd scripts/db.ts check
.\node_modules\.bin\tsx.cmd scripts/db-backup.ts
```

The backup command uses the local migration role with [pg_dump custom format](https://www.postgresql.org/docs/18/app-pgdump.html) for `toolguard_dev`. A new random filename under `D:\ToolGuard\local\backups` prevents an earlier backup being replaced. Files end in `.partial` until the script confirms key manifest entries and decodes the archive to the Windows null device. A failure leaves no new completed archive. Ignore incomplete files.

The dump includes private records such as account hashes, authentication sessions, chat history and security evidence. It is compressed, **unencrypted** data. Keep the directory private and under device encryption when sensitive data is involved. Keep the local secret configuration protected separately. The archive excludes the cluster roles, owner secret, application environment, Mailpit inbox, upload files, anonymous demo sessions, logs, application source and test database. A copy on the same drive does not protect against failure of that drive.

No automated retention schedule deletes archives. Retain only the copies needed for recovery. Deleting an account does not update an older dump. Before reinstating any snapshot, reconcile account deletions, outstanding approvals, verification codes and sessions. Never serve stale credentials or pending actions from an old snapshot.

## Validate a backup without changing a database

Use one specific archive that you created. Replace the filename below with its actual name. No credentials or SQL output are displayed.

```powershell
$pg = 'D:\ToolGuard\local\PostgreSQL\bin'
$archive = 'D:\ToolGuard\local\backups\toolguard_dev-YYYY-MM-DD-UUID.dump'
if (!(Test-Path -LiteralPath $archive -PathType Leaf)) { throw 'Select an existing completed archive.' }
& "$pg\pg_restore.exe" --list $archive | Select-String 'schema_migrations|workspaces|audit_logs'
if ($LASTEXITCODE -ne 0) { throw 'Archive manifest is unreadable.' }
& "$pg\pg_restore.exe" --exit-on-error --file=NUL $archive
if ($LASTEXITCODE -ne 0) { throw 'Archive cannot be decoded.' }
```

This verifies archive readability. A full restore drill also requires an isolated empty destination. [PostgreSQL warns that restores can execute code from the archive](https://www.postgresql.org/docs/18/app-pgrestore.html). Only restore trusted, verified ToolGuard dumps.

## Recovery drill for an authorized database operator

The following optional procedure creates a **new** recovery database on the same local cluster. It leaves both configured databases untouched. For the current machine use port 5432. A new installation may have selected another port. Run privately, using the password prompts and credentials from the project's protected configuration. Avoid credentials on the command line or in console history.

1. Verify the source and prepare the variables in the previous section. Stop the application and gateway. Leave the managed PostgreSQL server running. Only proceed on a trusted local machine.
2. Create a unique isolated destination. The administrator is needed to create the database. Restore as the restricted migration owner.

```powershell
$port = 5432
$drill = 'toolguard_restore_' + [guid]::NewGuid().ToString('N')
& "$pg\createdb.exe" -h 127.0.0.1 -p $port -U postgres -W -T template0 -O tg_migrator $drill
if ($LASTEXITCODE -ne 0) { throw 'Creation failed. Do not use an existing database.' }
& "$pg\psql.exe" -X -h 127.0.0.1 -p $port -U tg_migrator -W -d $drill -v ON_ERROR_STOP=1 -c "REVOKE ALL ON DATABASE $drill FROM PUBLIC"
if ($LASTEXITCODE -ne 0) { throw 'Stop and check recovery database permissions.' }
& "$pg\pg_restore.exe" -h 127.0.0.1 -p $port -U tg_migrator -W --single-transaction --exit-on-error --dbname=$drill $archive
if ($LASTEXITCODE -ne 0) { throw 'Stop and inspect the restore result.' }
& "$pg\psql.exe" -X -h 127.0.0.1 -p $port -U tg_migrator -W -d $drill -v ON_ERROR_STOP=1 -c 'SELECT current_database(), COUNT(*) AS migrations FROM schema_migrations' -c 'SELECT COUNT(*) AS workspaces FROM workspaces' -c 'SELECT COUNT(*) AS events FROM audit_logs'
```

3. Compare migration names, role grants, row counts and workspace policies with the source snapshot. Keep the recovery copy isolated from the application. Record the recovery database name and decide when to retire it. A recovery cutover or deletion requires separate review. Never point a recovery command at `toolguard_dev` or `toolguard_test`.

