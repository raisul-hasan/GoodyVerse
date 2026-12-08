param([switch]$Register,[string]$OperatorEnvFile,[string]$ProjectId,[string]$SiteId)
$ErrorActionPreference='Stop'
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$node=(Get-Command node -ErrorAction Stop).Source
if (-not $Register) {
  Write-Output 'Dry run: one current-user daily encrypted catalog backup at 02:00 local time, catch up when available. No task registered.'
  exit 0
}
if (-not $OperatorEnvFile -or $ProjectId -notmatch '^[a-z]{20}$' -or $SiteId -notmatch '^[0-9a-f-]{36}$') { throw 'Provide the exact reviewed private operator env file and target IDs.' }
$operatorPath=[IO.Path]::GetFullPath($OperatorEnvFile)
$allowed=[IO.Path]::GetFullPath((Join-Path $workspace '.local'))+[IO.Path]::DirectorySeparatorChar
if (-not $operatorPath.StartsWith($allowed) -or -not (Test-Path -LiteralPath $operatorPath) -or (Get-Item -LiteralPath $operatorPath).LinkType) { throw 'A real owned private operator env file under .local is required.' }
if (Get-ScheduledTask -TaskName 'GoodyVerseCatalogBackup' -ErrorAction SilentlyContinue) { throw 'Task exists; no overwrite was performed.' }
$quotedNode=$node.Replace("'","''")
$quotedEnvArgument=('--env-file='+$operatorPath).Replace("'","''")
$backupCommand="& '$quotedNode' '$quotedEnvArgument' --conditions react-server --import tsx scripts/backup-catalog.ts --confirm-project $ProjectId --confirm-site $SiteId"
$arguments='-NoProfile -WindowStyle Hidden -Command "'+$backupCommand+'"'
$action=New-ScheduledTaskAction -Execute 'powershell.exe' -Argument $arguments -WorkingDirectory $workspace
$trigger=New-ScheduledTaskTrigger -Daily -At '02:00'
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -Hidden -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
$principal=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
Register-ScheduledTask -TaskName 'GoodyVerseCatalogBackup' -Action $action -Trigger $trigger -Settings $settings -Principal $principal | Out-Null
Write-Output 'Registered one current-user backup task. It requires this PC to be available and the user signed in. Keep the encryption key separately.'
