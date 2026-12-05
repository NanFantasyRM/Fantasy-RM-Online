param([Parameter(Mandatory)][ValidateSet('Protect','Unprotect')][string]$Action)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
$inputStream = [Console]::OpenStandardInput()
$outputStream = [Console]::OpenStandardOutput()
$inputBytes = [System.IO.MemoryStream]::new()
try {
    $inputStream.CopyTo($inputBytes)
    $data = $inputBytes.ToArray()
    $scope = [System.Security.Cryptography.DataProtectionScope]::CurrentUser
    if ($Action -eq 'Protect') {
        $result = [System.Security.Cryptography.ProtectedData]::Protect($data, $null, $scope)
    } else {
        $result = [System.Security.Cryptography.ProtectedData]::Unprotect($data, $null, $scope)
    }
    $outputStream.Write($result, 0, $result.Length)
} finally {
    if ($null -ne $data) { [Array]::Clear($data,0,$data.Length) }
    if ($null -ne $result) { [Array]::Clear($result,0,$result.Length) }
    $inputBytes.Dispose()
}
