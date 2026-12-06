$ErrorActionPreference = 'Stop'
$principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    try {
        Start-Process powershell.exe -Verb RunAs -ArgumentList ('-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"') -Wait
    } catch { Write-Host 'Nao foi possivel abrir a janela administrativa.' }
    exit
}
try {
    $root = Join-Path $env:ProgramFiles 'FantasyRM-TestBots'
    $folder = Join-Path $root 'bot\preview\windows'
    $target = Join-Path $folder 'Provision-TestBot.ps1'
    $source = Join-Path $PSScriptRoot 'Provision-TestBot.ps1'
    $account = Get-LocalUser -Name 'rm-media-sentinel' -ErrorAction Stop
    $state = Join-Path $env:ProgramData 'FantasyRM-TestBots\sentinel'
    if (!$account.Enabled -or !(Test-Path -LiteralPath (Join-Path $folder 'Totp-FromStdin.mjs')) -or
        !(Test-Path -LiteralPath $state -PathType Container)) { throw 'Instalacao incompleta.' }
    foreach ($path in @($root,$folder,$state,$target)) {
        if ((Get-Item -LiteralPath $path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
            throw 'Caminho local invalido.'
        }
    }
    if ((Resolve-Path -LiteralPath $source).Path -ne (Resolve-Path -LiteralPath $target).Path) {
        Copy-Item -LiteralPath $source -Destination $target -Force
    }
    $password = Read-Host 'Senha da conta LOCAL do Windows rm-media-sentinel' -AsSecureString
    try {
        $credential = [pscredential]::new(($env:COMPUTERNAME + '\rm-media-sentinel'),$password)
        $worker = Start-Process (Join-Path $PSHOME 'powershell.exe') -Credential $credential -LoadUserProfile -Wait -PassThru -ArgumentList (
            '-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + $target + '" -Bot sentinel'
        )
        if ($worker.ExitCode -ne 0) { Write-Host 'Provisionamento nao confirmado. Confira a etapa informada na janela do Sentinel.' }
    } finally { $password.Dispose() }
} catch {
    Write-Host 'Nao foi possivel abrir o provisionamento local. Confira a instalacao e a senha Windows do Sentinel.'
    $null = Read-Host 'Pressione Enter para fechar'
    exit 1
}
