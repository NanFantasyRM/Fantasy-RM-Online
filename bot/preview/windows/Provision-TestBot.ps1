param([Parameter(Mandatory)][ValidateSet('sentinel','tester')][string]$Bot)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$script:ProvisionStage = 'Verificacao local'
$script:SafeDetail = $null
Add-Type -AssemblyName System.Security
$project = 'https://syowzuezyhpowklpyntl.supabase.co'
$publicKey = 'sb_publishable_YeCYx50aTf2aDBhbY-56vA_hHU-nN3Z'
$state = Join-Path (Join-Path $env:ProgramData 'FantasyRM-TestBots') $Bot
$email = @{
    sentinel = 'sentinelfantasyrmteste@gmail.com'
    tester = 'testerfantasyrmteste@gmail.com'
}[$Bot]

function Stop-Provision([string]$SafeMessage) {
    $script:SafeDetail = $SafeMessage
    throw 'Provisionamento interrompido.'
}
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
    try { Invoke-RestMethod @parameters }
    catch {
        $status = $null
        try { if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode } } catch {}
        $knownCode = $null
        try {
            $code = ($_.ErrorDetails.Message | ConvertFrom-Json -ErrorAction Stop).error_code
            if ($code -in @('invalid_credentials','mfa_verification_failed','mfa_challenge_expired','mfa_factor_not_found','over_request_rate_limit','insufficient_aal','factor_name_conflict')) {
                $knownCode = $code
            }
        } catch {}
        $safe = if ($status) { "Supabase respondeu HTTP $status." } else { 'A chamada nao recebeu uma resposta HTTP. Confira a conexao do Windows.' }
        if ($knownCode) { $safe += " Codigo: $knownCode." }
        Stop-Provision $safe
    }
}
function Confirm-Factor([string]$Token,[string]$Id,[string]$Code) {
    $phase = $script:ProvisionStage
    $script:ProvisionStage = $phase + ' - formato do codigo'
    $Code = $Code.Trim()
    if ($Id -notmatch '^[0-9a-f-]{36}$' -or $Code -notmatch '^\d{6}$') { Stop-Provision 'Fator ou codigo invalido.' }
    $base = '/auth/v1/factors/' + $Id
    $script:ProvisionStage = $phase + ' - desafio'
    $challenge = Invoke-TestApi 'POST' ($base + '/challenge') @{} $Token
    if (!$challenge.id) { Stop-Provision 'O desafio MFA nao retornou um identificador.' }
    $script:ProvisionStage = $phase + ' - verificacao'
    $verified = Invoke-TestApi 'POST' ($base + '/verify') @{ challenge_id=$challenge.id; code=$Code } $Token
    if (!$verified.access_token) { Stop-Provision 'MFA recusado.' }
    $verified.access_token
}
function Login-WithMfa([string]$Address,[string]$Password,[string]$Label) {
    $script:ProvisionStage = "Login de $Label"
    $login = Invoke-TestApi 'POST' '/auth/v1/token?grant_type=password' @{ email=$Address; password=$Password } ''
    if (!$login.access_token -or $login.user.email -ne $Address) { Stop-Provision 'Conta divergente.' }
    $script:ProvisionStage = "Listagem de fatores de $Label"
    $user = Invoke-TestApi 'GET' '/auth/v1/user' $null $login.access_token
    $factors = @($user.factors | Where-Object { $_.factor_type -eq 'totp' -and $_.status -eq 'verified' -and ($Label -ne $Bot -or $_.friendly_name -cne ('Executor Windows ' + $Bot)) })
    if ($factors.Count -eq 0) { Stop-Provision 'Ative e confirme o Google Authenticator da conta antes de provisionar.' }
    for ($i=0;$i -lt $factors.Count;$i++) {
        Write-Host ('[{0}] {1}' -f ($i+1),($factors[$i].friendly_name -replace '[\x00-\x1f]',''))
    }
    $choice = 0
    if (![int]::TryParse((Read-Host "Escolha o fator do Google Authenticator de $Label"),[ref]$choice) -or
        $choice -lt 1 -or $choice -gt $factors.Count) { Stop-Provision 'Selecao invalida.' }
    $script:ProvisionStage = "MFA de $Label"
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
$failed = $false
$registrationAttempted = $false
$localFilesWritten = $false
$adminToken = $null
$botToken = $null
$factor = $null
try {
    if ([Security.Principal.WindowsIdentity]::GetCurrent().Name.Split('\')[-1] -ne ('rm-media-' + $Bot)) {
        Stop-Provision 'Use a conta Windows dedicada para o provisionamento.'
    }
    if ((Test-Path (Join-Path $state 'queue.dpapi')) -or (Test-Path (Join-Path $state 'game.dpapi'))) {
        Stop-Provision 'Ja existe provisionamento. Revogue a configuracao anterior antes de substituir.'
    }
    Write-Host 'Teste. Os segredos ficam somente neste computador.'
    $adminEmail = (Read-Host 'E-mail administrativo do Messenger de teste').Trim().ToLowerInvariant()
    $adminToken = Login-WithMfa $adminEmail (Read-Hidden 'Senha administrativa do Messenger de teste') 'administrador'
    $password = Read-Hidden "Senha da conta de jogo de $Bot"
    $botToken = Login-WithMfa $email $password $Bot
    $script:ProvisionStage = 'Verificacao do fator dedicado'
    $dedicatedName = 'Executor Windows ' + $Bot
    $user = Invoke-TestApi 'GET' '/auth/v1/user' $null $botToken
    $dedicated = @($user.factors | Where-Object { $_.factor_type -eq 'totp' -and $_.friendly_name -ceq $dedicatedName })
    if ($dedicated.Count -gt 1) { Stop-Provision 'Mais de um fator dedicado encontrado. Nenhum fator foi removido.' }
    $checkpoint = Join-Path $state 'provision-pending.dpapi'
    if (Test-Path -LiteralPath $checkpoint) {
        $protected = [IO.File]::ReadAllBytes($checkpoint)
        $plain = [Security.Cryptography.ProtectedData]::Unprotect($protected,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
        try { $pending = [Text.Encoding]::UTF8.GetString($plain) | ConvertFrom-Json -ErrorAction Stop }
        finally { [Array]::Clear($plain,0,$plain.Length) }
        if ($dedicated.Count -ne 1 -or $pending.factorId -ne $dedicated[0].id -or $pending.totp -notmatch '^[A-Z2-7]{16,128}=*$') {
            Stop-Provision 'O fator salvo localmente nao corresponde ao fator da conta. Nenhum fator foi removido.'
        }
        $factor = @{ id=$pending.factorId;totp=@{secret=$pending.totp} }
    } else {
        if($dedicated.Count -eq 1) {
            $orphan = $dedicated[0]
            if ($orphan.id -notmatch '^[0-9a-f-]{36}$') { Stop-Provision 'Identificador do fator dedicado invalido.' }
            $allowed = Invoke-TestApi 'POST' '/rest/v1/rpc/rm_automation_orphan_factor_removable' @{p_bot=$Bot;p_factor=$orphan.id} $adminToken
            if ($allowed -ne $true) { Stop-Provision 'O fator dedicado existente nao pode ser substituido com seguranca.' }
            if ((Read-Host "Substituir somente o fator dedicado '$dedicatedName' sem semente local? [s/N]") -ne 's') {
                Stop-Provision 'Recuperacao cancelada. Nenhum fator foi removido.'
            }
            $allowed = Invoke-TestApi 'POST' '/rest/v1/rpc/rm_automation_orphan_factor_removable' @{p_bot=$Bot;p_factor=$orphan.id} $adminToken
            if ($allowed -ne $true) { Stop-Provision 'O estado do fator mudou. Nenhum fator foi removido.' }
            $script:ProvisionStage = 'Remocao do fator dedicado anterior'
            $null = Invoke-TestApi 'DELETE' ('/auth/v1/factors/' + $orphan.id) $null $botToken
        }
    }
    if ($null -eq $factor) {
    if ((Read-Host 'Cadastrar fator exclusivo do executor? Isso encerra outras sessoes desta conta de bot. [s/N]') -ne 's') {
        Stop-Provision 'Cadastro do fator dedicado cancelado.'
    }
    $script:ProvisionStage = 'Cadastro do fator dedicado'
    $factor = Invoke-TestApi 'POST' '/auth/v1/factors' @{ factor_type='totp'; friendly_name=('Executor Windows ' + $Bot) } $botToken
    if ($factor.id -notmatch '^[0-9a-f-]{36}$' -or $factor.totp.secret -notmatch '^[A-Z2-7]{16,128}=*$') {
        Stop-Provision 'O servico nao retornou um fator TOTP valido.'
    }
    Save-Private 'provision-pending.dpapi' @{factorId=$factor.id;totp=$factor.totp.secret}
    }
    $script:ProvisionStage = 'Geracao local do codigo do fator dedicado'
    $env:Path = "$env:ProgramFiles\nodejs;$env:Path"
    $node = Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
    $remaining = 30000 - ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() % 30000)
    if ($remaining -lt 7000) { Start-Sleep -Milliseconds ($remaining+250) }
    $factorCode = $factor.totp.secret | & $node.Source (Join-Path $PSScriptRoot 'Totp-FromStdin.mjs')
    if ($LASTEXITCODE -ne 0) { Stop-Provision 'Nao foi possivel validar o fator dedicado.' }
    $script:ProvisionStage = 'MFA do fator dedicado'
    $botToken = Confirm-Factor $botToken $factor.id ([string]$factorCode)


    $script:ProvisionStage = 'Gravacao local com DPAPI'
    $queue = New-Token
    $game = New-Token
    $localFilesWritten = $true
    Save-Private 'queue.dpapi' @{ active=$queue }
    Save-Private 'game.dpapi' @{ password=$password; factorId=$factor.id; totp=$factor.totp.secret; serviceToken=$game }
    $script:ProvisionStage = 'Registro das credenciais de servico'
    $registrationAttempted = $true
    $accepted = Invoke-TestApi 'POST' '/rest/v1/rpc/rm_automation_initial_provision' @{
        p_bot=$Bot;p_queue_digest=(Get-Digest $queue);p_game_digest=(Get-Digest $game)
    } $adminToken
    if ($accepted -ne $true) {
        $registrationAttempted = $false
        Stop-Provision 'O bot deve estar desativado e sem credenciais vigentes.'
    }
    Remove-Item -LiteralPath $checkpoint -Force -ErrorAction SilentlyContinue
    Write-Host 'Credenciais locais protegidas. O bot permanece no estado escolhido no servidor.'
} catch {
    if ($localFilesWritten -and !$registrationAttempted) {
        Remove-Item -LiteralPath (Join-Path $state 'queue.dpapi'),(Join-Path $state 'game.dpapi') -Force -ErrorAction SilentlyContinue
    }
    if ($registrationAttempted) {
        Write-Host 'Os arquivos locais foram preservados. Confira se o registro concluiu antes de repetir.'
    }
    Write-Host ("Etapa que falhou: " + $script:ProvisionStage)
    if ($script:SafeDetail) { Write-Host $script:SafeDetail }
    else { Write-Host 'Falha local inesperada. Nenhuma mensagem bruta foi exibida.' }
    $failed = $true
} finally {
    foreach ($token in @($adminToken,$botToken)) {
        if ($token) {
            try { $null = Invoke-TestApi 'POST' '/auth/v1/logout?scope=local' @{} $token } catch {}
        }
    }
}

if ($failed) {
    $null = Read-Host 'Pressione Enter para fechar esta janela'
    exit 1
}
