param([Parameter(Mandatory)][ValidateSet('sentinel','tester')][string]$Bot,[switch]$Once,[switch]$CheckChrome)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$state = Join-Path (Join-Path $env:ProgramData 'FantasyRM-TestBots') $Bot
$mutex = [System.Threading.Mutex]::new($false, "Global\FantasyRM-Test-$Bot")
$held = $false
try {
    try { $held = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $held = $true }
    if (-not $held) { exit 0 }

    $machine = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').Path
    $env:Path = "$machine;$env:ProgramFiles\nodejs;$env:ProgramFiles\WinGet\Links;$env:Path"
    $node = Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1
    $env:RM_BOT = $Bot
    $env:RM_AUTOMATION_CREDENTIAL_FILE = Join-Path $state 'queue.dpapi'
    $env:RM_GAME_CREDENTIAL_FILE = Join-Path $state 'game.dpapi'
    $env:DEBUG = ''
    $env:PWDEBUG = '0'
    $env:NODE_OPTIONS = ''
    if ($CheckChrome) {
        & $node.Source (Join-Path $PSScriptRoot 'Check-Chromium.mjs') --capture
        $result = $LASTEXITCODE
        Set-Content -LiteralPath (Join-Path $state 'chrome-diagnostic.txt') -Value $result -Encoding Ascii
        exit $result
    }
    if (!(Test-Path $env:RM_AUTOMATION_CREDENTIAL_FILE) -or !(Test-Path $env:RM_GAME_CREDENTIAL_FILE)) {
        throw 'Credenciais dedicadas ainda nao provisionadas.'
    }
    Remove-Item -LiteralPath ($env:RM_AUTOMATION_CREDENTIAL_FILE + '.lock') -Force -ErrorAction SilentlyContinue
    Set-Location -LiteralPath $root
    $arguments = @((Join-Path $PSScriptRoot 'serve-worker.mjs'))
    if ($Once) { $arguments += '--once' }
    & $node.Source @arguments
    exit $LASTEXITCODE
} catch {
    [Console]::Error.WriteLine('Executor de teste indisponivel. Confira a instalacao e o provisionamento local.')
    exit 1
} finally {
    if ($held) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
