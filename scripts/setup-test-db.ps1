param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$workspace = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$cluster = [IO.Path]::GetFullPath((Join-Path $workspace '.local/test-postgres'))
if (-not $cluster.StartsWith($workspace + [IO.Path]::DirectorySeparatorChar)) {
  throw 'Refusing a test directory outside the workspace.'
}
Push-Location -LiteralPath $workspace
try {
  if (-not $CheckOnly -and -not (Test-Path -LiteralPath $cluster)) {
    New-Item -ItemType Directory -Path $cluster | Out-Null
    # These newly created artifacts contain private test credentials.
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = New-Object Security.AccessControl.DirectorySecurity
    $acl.SetAccessRuleProtection($true, $false)
    $rule = New-Object Security.AccessControl.FileSystemAccessRule($identity, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($rule)
    $workspaceOwner = New-Object Security.Principal.NTAccount((Get-Acl -LiteralPath $workspace).Owner)
    $ownerRule = New-Object Security.AccessControl.FileSystemAccessRule($workspaceOwner, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
    $acl.AddAccessRule($ownerRule)
    Set-Acl -LiteralPath $cluster -AclObject $acl
  }
  if ($CheckOnly) {
    & node --import tsx scripts/check-db.ts --test
  } else {
    & node --import tsx scripts/check-db.ts --setup-local
  }
  if ($LASTEXITCODE -ne 0) { throw 'Local test database setup/check failed; no cleanup was performed.' }
} finally {
  Pop-Location
}
