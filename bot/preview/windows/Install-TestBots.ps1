param([switch]$SkipDependencies)
$ErrorActionPreference = 'Stop'
$principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    $argsString = '-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"'
    if ($SkipDependencies) { $argsString += ' -SkipDependencies' }
    Start-Process powershell.exe -Verb RunAs -ArgumentList $argsString
    exit
}
function Update-ExecutablePath {
    $machine = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').Path
    $env:Path = "$machine;$env:ProgramFiles\nodejs;$env:ProgramFiles\WinGet\Links;$env:Path"
}
function Require-App([string]$Name) {
    Get-Command $Name -CommandType Application -ErrorAction Stop | Select-Object -First 1
}
function Install-Package([string]$Id) {
    if ($SkipDependencies) { throw "Dependencia ausente: $Id." }
    $winget = Require-App 'winget.exe'
    & $winget.Source install --id $Id --exact --source winget --scope machine --silent --accept-package-agreements --accept-source-agreements --disable-interactivity
    if ($LASTEXITCODE -ne 0) { throw "Falha na instalacao de $Id. Consulte o instalador do Windows." }
    Update-ExecutablePath
}
function Set-PrivateDirectory([string]$Path,[string]$Sid) {
    [void](New-Item -ItemType Directory -Force -Path $Path)
    if ((Get-Item -LiteralPath $Path -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Diretorio privado invalido.' }
    $security = [System.Security.AccessControl.DirectorySecurity]::new()
    $security.SetAccessRuleProtection($true,$false)
    foreach ($identifier in @('S-1-5-18','S-1-5-32-544',$Sid)) {
        $identity = [Security.Principal.SecurityIdentifier]::new($identifier)
        $rule = [Security.AccessControl.FileSystemAccessRule]::new($identity,'FullControl','ContainerInherit,ObjectInherit','None','Allow')
        $security.AddAccessRule($rule)
    }
    Set-Acl -LiteralPath $Path -AclObject $security
}
function Protect-StateRoot([string]$Path) {
    $security = [System.Security.AccessControl.DirectorySecurity]::new()
    $security.SetAccessRuleProtection($true,$false)
    foreach ($entry in @(@('S-1-5-18','FullControl'),@('S-1-5-32-544','FullControl'),@('S-1-5-32-545','ReadAndExecute'))) {
        $identity = [Security.Principal.SecurityIdentifier]::new($entry[0])
        $rule = [Security.AccessControl.FileSystemAccessRule]::new($identity,$entry[1],
            'ContainerInherit,ObjectInherit','None','Allow')
        $security.AddAccessRule($rule)
    }
    Set-Acl -LiteralPath $Path -AclObject $security
}
function Register-Bot([string]$Bot,[string]$InstallRoot,[string]$StateRoot) {
    $username = 'rm-media-' + $Bot
    $account = Get-LocalUser -Name $username -ErrorAction SilentlyContinue
    $password = Read-Host "Senha Windows da conta local $username (nova, se ainda nao existir)" -AsSecureString
    if ($password.Length -lt 12) { throw 'Use uma senha local com pelo menos 12 caracteres.' }
    if (!$account) { $account = New-LocalUser -Name $username -Password $password -Description 'Executor restrito Fantasy RM teste' }
    if (!$account.Enabled) { throw "A conta $username esta desativada." }
    $admins = Get-LocalGroupMember -SID 'S-1-5-32-544'
    if ($admins.SID.Value -contains $account.SID.Value) { throw 'O executor nao deve ser administrador.' }
    $users = Get-LocalGroupMember -SID 'S-1-5-32-545'
    if ($users.SID.Value -notcontains $account.SID.Value) {
        Add-LocalGroupMember -SID 'S-1-5-32-545' -Member $account
    }
    Set-PrivateDirectory (Join-Path $StateRoot $Bot) $account.SID.Value
    $powershell = Join-Path $PSHOME 'powershell.exe'
    $worker = Join-Path $InstallRoot 'bot\preview\windows\Run-Worker.ps1'
    $arguments = '-NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' + $worker + '" -Bot ' + $Bot
    $autoSettings = New-ScheduledTaskSettingsSet -Disable -StartWhenAvailable -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -RestartCount 20 -RestartInterval (New-TimeSpan -Minutes 1) -ExecutionTimeLimit (New-TimeSpan -Seconds 0)
    $onceSettings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 5)
    $fullName = $env:COMPUTERNAME + '\' + $username
    $credential = [pscredential]::new($fullName,$password)
    try {
        $plain = $credential.GetNetworkCredential().Password
        Register-ScheduledTask -TaskName "Fantasy RM Teste - $Bot" -User $fullName -Password $plain -Action (New-ScheduledTaskAction -Execute $powershell -Argument $arguments) -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $autoSettings -RunLevel Limited -Force | Out-Null
        Register-ScheduledTask -TaskName "Fantasy RM Teste - $Bot - Uma vez" -User $fullName -Password $plain -Action (New-ScheduledTaskAction -Execute $powershell -Argument ($arguments + ' -Once')) -Settings $onceSettings -RunLevel Limited -Force | Out-Null
    } finally { $plain = $null }
    $provision = Join-Path $InstallRoot 'bot\preview\windows\Provision-TestBot.ps1'
    if ((Read-Host "Provisionar localmente as credenciais de jogo e fila do $Bot agora? [s/N]") -eq 's') {
        $result = Start-Process $powershell -Credential $credential -LoadUserProfile -Wait -PassThru -ArgumentList ('-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + $provision + '" -Bot ' + $Bot)
        if ($result.ExitCode -ne 0) { throw "Provisionamento do $Bot nao concluido." }
    }
}
try {
    $source = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
    $html = Get-Content -LiteralPath (Join-Path $source 'index.html') -Raw
    $projects = [regex]::Matches($html,'https://([a-z0-9]+)\.supabase\.co') | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique
    if (@($projects).Count -ne 1 -or $projects -ne 'syowzuezyhpowklpyntl') { throw 'Use somente a branch guardian-rm de teste.' }
    foreach ($bot in @('sentinel','tester')) {
        foreach ($name in @("Fantasy RM Teste - $bot","Fantasy RM Teste - $bot - Uma vez")) {
            $task = Get-ScheduledTask -TaskName $name -ErrorAction SilentlyContinue
            if ($task.State -eq 'Running') { throw "Encerre a tarefa $name antes de atualizar." }
        }
    }
    $installRoot = Join-Path $env:ProgramFiles 'FantasyRM-TestBots'
    $stateRoot = Join-Path $env:ProgramData 'FantasyRM-TestBots'
    [void](New-Item -ItemType Directory -Force -Path $installRoot,$stateRoot)
    foreach ($target in @($installRoot,$stateRoot)) {
        if ((Get-Item -LiteralPath $target -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Diretorio de instalacao invalido.' }
    }
    Protect-StateRoot $stateRoot
    if ($source -ne $installRoot) {
        & robocopy.exe $source $installRoot /E /XJ /R:2 /W:1 /NFL /NDL /NJH /NJS /XD .git .github .vercel node_modules chromium /XF '.env*' '*.local' '*.dpapi' | Out-Null
        if ($LASTEXITCODE -ge 8) { throw 'Falha ao copiar os arquivos do ambiente de teste.' }
    }
    Update-ExecutablePath
    if (!(Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue)) { Install-Package 'OpenJS.NodeJS.LTS' }
    $node = Require-App 'node.exe'
    $nodeVersion = & $node.Source --version
    $nodeVersionExit = $LASTEXITCODE
    $versionMatch = [regex]::Match(([string]$nodeVersion).Trim(), '^v(?<major>[0-9]+)\.[0-9]+\.[0-9]+(?:[-+][0-9A-Za-z.+-]+)?$')
    if ($nodeVersionExit -ne 0 -or !$versionMatch.Success -or [int]$versionMatch.Groups['major'].Value -lt 22) {
        throw 'Atualize o Node.js para a versao 22 ou superior.'
    }
    Write-Host "Node.js selecionado: $nodeVersion"
    if (!(Get-Command ffmpeg.exe -CommandType Application -ErrorAction SilentlyContinue) -or !(Get-Command ffprobe.exe -CommandType Application -ErrorAction SilentlyContinue)) { Install-Package 'Gyan.FFmpeg' }
    [void](Require-App 'ffmpeg.exe')
    [void](Require-App 'ffprobe.exe')
    $npm = Require-App 'npm.cmd'
    Push-Location -LiteralPath $installRoot
    try {
        $playwright = 'node_modules\playwright\package.json'
        $installed = if (Test-Path -LiteralPath $playwright) { Get-Content -LiteralPath $playwright -Raw | ConvertFrom-Json }
        if ($installed.version -ne '1.56.1') {
            $env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = '1'
            & $npm.Source install --no-save --ignore-scripts --no-audit --no-fund playwright@1.56.1
            if ($LASTEXITCODE -ne 0) { throw 'Falha ao instalar Playwright.' }
        }
        & $node.Source (Join-Path $installRoot 'bot\preview\windows\Check-Chromium.mjs')
        if ($LASTEXITCODE -ne 0) { throw 'Chrome indisponivel. Use o Google Chrome instalado para todos os usuarios do Windows.' }
    } finally { Pop-Location }
    foreach ($bot in @('sentinel','tester')) { Register-Bot $bot $installRoot $stateRoot }
    Write-Host 'Instalacao preparada. As tarefas de inicializacao continuam desativadas.'
    Write-Host "Gerenciador: $installRoot\Gerenciar-Bots-Teste.cmd"
} catch {
    Write-Host $_.Exception.Message
    exit 1
}
