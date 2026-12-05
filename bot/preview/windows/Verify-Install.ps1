$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Use apenas o executor Windows descartavel do CI.' }
if ($PSVersionTable.PSEdition -ne 'Desktop' -or $PSVersionTable.PSVersion.Major -ne 5 -or $PSVersionTable.PSVersion.Minor -ne 1) {
    throw 'Execute esta validacao no Windows PowerShell 5.1.'
}
Write-Host "Windows PowerShell $($PSVersionTable.PSVersion)"
if (!(Get-Command ffmpeg.exe -CommandType Application -ErrorAction SilentlyContinue) -or
    !(Get-Command ffprobe.exe -CommandType Application -ErrorAction SilentlyContinue)) {
    choco install ffmpeg --yes --no-progress
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar FFmpeg no executor descartavel.' }
    $env:Path = "$env:ChocolateyInstall\bin;$env:Path"
}
function Read-Host {
    param([string]$Prompt,[switch]$AsSecureString)
    if ($AsSecureString) {
        return ConvertTo-SecureString ('Az!9-' + [guid]::NewGuid().ToString('N')) -AsPlainText -Force
    }
    if ($Prompt -like 'Provisionar localmente*') { return 'n' }
    throw 'Prompt inesperado no teste de instalacao.'
}
$names = @(
    'Fantasy RM Teste - sentinel','Fantasy RM Teste - sentinel - Uma vez',
    'Fantasy RM Teste - tester','Fantasy RM Teste - tester - Uma vez'
)
foreach ($name in $names) {
    if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) { throw 'O executor de teste precisa estar limpo.' }
}
foreach ($bot in @('sentinel','tester')) {
    if (Get-LocalUser -Name ('rm-media-' + $bot) -ErrorAction SilentlyContinue) {
        throw 'O executor de teste nao deve ter contas de bot preexistentes.'
    }
}
try {
    & (Join-Path $PSScriptRoot 'Install-TestBots.ps1') -SkipDependencies
    foreach ($name in $names) {
        $task = Get-ScheduledTask -TaskName $name
        if ($task.State -eq 'Running') { throw "Tarefa iniciada indevidamente: $name" }
        if ($name -notlike '* - Uma vez') {
            if ($task.Settings.Enabled -or $task.Settings.RestartCount -ne 20 -or
                $task.Triggers[0].CimClass.CimClassName -ne 'MSFT_TaskBootTrigger') {
                throw "Configuracao de inicializacao inesperada: $name"
            }
        } elseif (!$task.Settings.Enabled -or @($task.Triggers | Where-Object { $null -ne $_ }).Count -ne 0) {
            throw "Configuracao de teste unico inesperada: $name"
        }
        Write-Host "Registrada: $name [$($task.State)] $($task.Principal.UserId)"
    }
    foreach ($bot in @('sentinel','tester')) {
        $root = Join-Path $env:ProgramData "FantasyRM-TestBots\$bot"
        if ((Test-Path (Join-Path $root 'queue.dpapi')) -or
            (Test-Path (Join-Path $root 'game.dpapi'))) { throw 'Foram emitidas credenciais indevidamente.' }
    }
} finally {
    foreach ($name in $names) {
        if (Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue) {
            Unregister-ScheduledTask -TaskName $name -Confirm:$false
        }
    }
    foreach ($bot in @('sentinel','tester')) {
        $user = 'rm-media-' + $bot
        if (Get-LocalUser -Name $user -ErrorAction SilentlyContinue) { Remove-LocalUser -Name $user }
    }
}
