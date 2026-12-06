param([Parameter(Mandatory)][ValidateSet('sentinel','tester')][string]$Bot)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Security
$project = 'https://syowzuezyhpowklpyntl.supabase.co'
$publicKey = 'sb_publishable_YeCYx50aTf2aDBhbY-56vA_hHU-nN3Z'
$state = Join-Path (Join-Path $env:ProgramData 'FantasyRM-TestBots') $Bot
$email = @{
    sentinel = 'sentinelfantasyrmteste@gmail.com'
    tester = 'testerfantasyrmteste@gmail.com'
}[$Bot]

function Read-Hidden([string]$Label) {
    $secure = Read-Host $Label -AsSecureString
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer); $secure.Dispose() }
}
function Invoke-TestApi([string]$Method,[string]$Route,[hashtable]$Body,[string]$Token) {
    $headers = @{ apikey = $publicKey }
    if ($Token) { $headers.Authorization = 'Bearer ' + $Token }
    $parameters = @{
        Uri = $project + $Route; Method = $Method; Headers = $headers
        TimeoutSec = 20; MaximumRedirection = 0; UseBasicParsing = $true
    }
    if ($null -ne $Body) {
        $parameters.ContentType = 'application/json'
        $parameters.Body = ConvertTo-Json -InputObject $Body -Compress
    }
    Invoke-RestMethod @parameters
}
function Confirm-Factor([string]$Token,[string]$Id,[string]$Code) {
    if ($Id -notmatch '^[0-9a-f-]{36}$' -or $Code -notmatch '^\d{6}$') { throw 'Fator ou codigo invalido.' }
    $base = '/auth/v1/factors/' + $Id
    $challenge = Invoke-TestApi 'POST' ($base + '/challenge') @{} $Token
    $verified = Invoke-TestApi 'POST' ($base + '/verify') @{ challenge_id=$challenge.id; code=$Code } $Token
    if (!$verified.access_token) { throw 'MFA recusado.' }
    $verified.access_token
}
function Login-WithMfa([string]$Address,[string]$Password,[string]$Label) {
    $login = Invoke-TestApi 'POST' '/auth/v1/token?grant_type=password' @{ email=$Address; password=$Password } ''
    if (!$login.access_token -or $login.user.email -ne $Address) { throw 'Conta divergente.' }
    $user = Invoke-TestApi 'GET' '/auth/v1/user' $null $login.access_token
    $factors = @($user.factors | Where-Object { $_.factor_type -eq 'totp' -and $_.status -eq 'verified' })
    if ($factors.Count -eq 0) { throw 'Ative e confirme o Google Authenticator da conta antes de provisionar.' }
    for ($i=0;$i -lt $factors.Count;$i++) {
        Write-Host ('[{0}] {1}' -f ($i+1),($factors[$i].friendly_name -replace '[\x00-\x1f]',''))
    }
    $choice = 0
    if (![int]::TryParse((Read-Host "Escolha o fator do Google Authenticator de $Label"),[ref]$choice) -or
        $choice -lt 1 -or $choice -gt $factors.Count) { throw 'Selecao invalida.' }
    Confirm-Factor $login.access_token $factors[$choice-1].id (Read-Hidden "Codigo MFA de $Label")
}
function New-Token {
    $bytes = [byte[]]::new(32)
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes); [BitConverter]::ToString($bytes).Replace('-','').ToLowerInvariant() }
    finally { $rng.Dispose(); [Array]::Clear($bytes,0,$bytes.Length) }
}
function Get-Digest([string]$Token) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($Token))).Replace('-','').ToLowerInvariant() }
    finally { $sha.Dispose() }
}
function Save-Private([string]$Name,[hashtable]$Value) {
    $destination = Join-Path $state $Name
    $plain = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json -InputObject $Value -Compress))
    try {
        $data = [Security.Cryptography.ProtectedData]::Protect($plain,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
        [IO.File]::WriteAllBytes($destination,$data)
    } finally { [Array]::Clear($plain,0,$plain.Length) }
}
$registrationAttempted = $false
$localFilesWritten = $false
$adminToken = $null
$botToken = $null
try {
    if ([Security.Principal.WindowsIdentity]::GetCurrent().Name.Split('\')[-1] -ne ('rm-media-' + $Bot)) {
        throw 'Use a conta Windows dedicada para o provisionamento.'
    }
    if ((Test-Path (Join-Path $state 'queue.dpapi')) -or (Test-Path (Join-Path $state 'game.dpapi'))) {
        throw 'Ja existe provisionamento. Revogue a configuracao anterior antes de substituir.'
    }
    Write-Host 'Teste. Os segredos ficam somente neste computador.'
    $password = Read-Hidden "Senha da conta de jogo de $Bot"
    $botToken = Login-WithMfa $email $password $Bot
    if ((Read-Host 'Cadastrar fator exclusivo do executor? Isso encerra outras sessoes desta conta de bot. [s/N]') -ne 's') {
        throw 'Cadastro do fator dedicado cancelado.'
    }
    $factor = Invoke-TestApi 'POST' '/auth/v1/factors' @{ factor_type='totp'; friendly_name=('Executor Windows ' + $Bot) } $botToken
    if ($factor.id -notmatch '^[0-9a-f-]{36}$' -or $factor.totp.secret -notmatch '^[A-Z2-7]{16,128}=*$') {
        throw 'O servico nao retornou um fator TOTP valido.'
    }
    $env:Path = "$env:ProgramFiles\nodejs;$env:Path"
    $node = Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
    $remaining = 30000 - ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() % 30000)
    if ($remaining -lt 7000) { Start-Sleep -Milliseconds ($remaining+250) }
    $factorCode = $factor.totp.secret | & $node.Source (Join-Path $PSScriptRoot 'Totp-FromStdin.mjs')
    if ($LASTEXITCODE -ne 0) { throw 'Nao foi possivel validar o fator dedicado.' }
    $botToken = Confirm-Factor $botToken $factor.id ([string]$factorCode)

    $adminEmail = (Read-Host 'E-mail administrativo do Messenger de teste').Trim().ToLowerInvariant()
    $adminToken = Login-WithMfa $adminEmail (Read-Hidden 'Senha administrativa do Messenger de teste') 'administrador'
    $queue = New-Token
    $game = New-Token
    $localFilesWritten = $true
    Save-Private 'queue.dpapi' @{ active=$queue }
    Save-Private 'game.dpapi' @{ password=$password; factorId=$factor.id; totp=$factor.totp.secret; serviceToken=$game }
    $registrationAttempted = $true
    $accepted = Invoke-TestApi 'POST' '/rest/v1/rpc/rm_automation_initial_provision' @{
        p_bot=$Bot;p_queue_digest=(Get-Digest $queue);p_game_digest=(Get-Digest $game)
    } $adminToken
    if ($accepted -ne $true) {
        $registrationAttempted = $false
        throw 'O bot deve estar desativado e sem credenciais vigentes.'
    }
    Write-Host 'Credenciais locais protegidas. O bot permanece no estado escolhido no servidor.'
} catch {
    if ($localFilesWritten -and !$registrationAttempted) {
        Remove-Item -LiteralPath (Join-Path $state 'queue.dpapi'),(Join-Path $state 'game.dpapi') -Force -ErrorAction SilentlyContinue
    }
    if ($registrationAttempted) {
        Write-Host 'Os arquivos locais foram preservados. Confira se o registro concluiu antes de repetir.'
    }
    Write-Host 'Provisionamento interrompido. Nenhum segredo foi exibido. Confira o acesso, MFA e as permissoes locais.'
    exit 1
} finally {
    foreach ($token in @($adminToken,$botToken)) {
        if ($token) {
            try { $null = Invoke-TestApi 'POST' '/auth/v1/logout?scope=local' @{} $token } catch {}
        }
    }
}
