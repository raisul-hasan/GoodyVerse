$ErrorActionPreference = 'Stop'
$workspace = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$tlsDirectory = [IO.Path]::GetFullPath((Join-Path $workspace '.local/tls'))
if (-not $tlsDirectory.StartsWith($workspace + [IO.Path]::DirectorySeparatorChar)) { throw 'Unexpected TLS directory.' }
$certificatePath = Join-Path $tlsDirectory 'localhost.crt'
$privateKeyPath = Join-Path $tlsDirectory 'localhost.key'
$openssl = 'C:/Program Files/Git/usr/bin/openssl.exe'
if (-not (Test-Path -LiteralPath $openssl)) { throw 'The approved installed Git OpenSSL tool is unavailable.' }
if ((Test-Path -LiteralPath $certificatePath) -and (Test-Path -LiteralPath $privateKeyPath)) {
  if (-not ((Test-Path -LiteralPath $certificatePath) -and (Test-Path -LiteralPath $privateKeyPath))) { throw 'Incomplete TLS artifacts preserved; review them before continuing.' }
  $check = & $openssl x509 -in $certificatePath -noout -checkend 86400 2>&1
  if ($LASTEXITCODE -ne 0) { throw 'Local certificate needs reviewed renewal; existing artifacts were preserved.' }
} elseif ((Test-Path -LiteralPath $privateKeyPath) -and -not (Test-Path -LiteralPath $certificatePath)) {
  # Finish an interrupted initialization without replacing or printing the existing private key.
  $arguments = @('req', '-x509', '-new', '-key', $privateKeyPath, '-out', $certificatePath, '-days', '30', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1', '-addext', 'basicConstraints=critical,CA:FALSE', '-addext', 'keyUsage=critical,digitalSignature', '-addext', 'extendedKeyUsage=serverAuth')
  $generation = Start-Process -FilePath $openssl -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru -RedirectStandardError (Join-Path $tlsDirectory 'openssl.log')
  if ($generation.ExitCode -ne 0) { throw 'Local certificate initialization could not complete; artifacts preserved.' }
} elseif (Test-Path -LiteralPath $certificatePath) {
  throw 'Certificate without its private key preserved; review it before continuing.'
} else {
  if (-not (Test-Path -LiteralPath $tlsDirectory)) { New-Item -ItemType Directory -Path $tlsDirectory | Out-Null }
  $arguments = @('req', '-x509', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1', '-noenc', '-keyout', $privateKeyPath, '-out', $certificatePath, '-days', '30', '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1', '-addext', 'basicConstraints=critical,CA:FALSE', '-addext', 'keyUsage=critical,digitalSignature', '-addext', 'extendedKeyUsage=serverAuth')
  $generation = Start-Process -FilePath $openssl -ArgumentList $arguments -WindowStyle Hidden -Wait -PassThru -RedirectStandardError (Join-Path $tlsDirectory 'openssl.log')
  if ($generation.ExitCode -ne 0) { throw 'Local certificate generation failed; artifacts preserved.' }
}
$acl = New-Object Security.AccessControl.FileSecurity
$acl.SetAccessRuleProtection($true, $false)
$identity = [Security.Principal.WindowsIdentity]::GetCurrent().User
$owner = New-Object Security.Principal.NTAccount((Get-Acl -LiteralPath $workspace).Owner)
$acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($identity, 'FullControl', 'Allow')))
$acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($owner, 'FullControl', 'Allow')))
Set-Acl -LiteralPath $privateKeyPath -AclObject $acl
Write-Output 'Verified private loopback TLS artifacts. No trust store was changed.'
