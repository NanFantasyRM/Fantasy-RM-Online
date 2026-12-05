$ErrorActionPreference = 'Stop'
$principal = [Security.Principal.WindowsPrincipal]::new([Security.Principal.WindowsIdentity]::GetCurrent())
if (!$principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell.exe -Verb RunAs -ArgumentList ('-NoLogo -NoProfile -ExecutionPolicy Bypass -File "' + $PSCommandPath + '"')
    exit
}
$messenger = 'https://fantasy-rm-online-git-guardian-rm-fantasy-rm-online.vercel.app/messenger/'
function Stop-Bot([string]$Bot) {
    foreach ($name in @("Fantasy RM Teste - $Bot","Fantasy RM Teste - $Bot - Uma vez")) {
        $task=Get-ScheduledTask -TaskName $name
        if($task.State -eq 'Running'){Stop-ScheduledTask -InputObject $task}
    }
}
while ($true) {
    Get-ScheduledTask -TaskName 'Fantasy RM Teste - *' -ErrorAction SilentlyContinue | Format-Table -Property @('TaskName','State')
    Write-Host '1 Testar Sentinel | 2 Testar Tester | 3 Encerrar Sentinel | 4 Encerrar Tester'
    Write-Host '5 Abrir Messenger (pausar, retomar, desativar e revogar) | 0 Sair'
    switch (Read-Host 'Opcao') {
        '1' { Start-ScheduledTask -TaskName 'Fantasy RM Teste - sentinel - Uma vez' }
        '2' { Start-ScheduledTask -TaskName 'Fantasy RM Teste - tester - Uma vez' }
        '3' { Stop-Bot 'sentinel' }
        '4' { Stop-Bot 'tester' }
        '5' { Start-Process $messenger }
        '0' { exit }
    }
}
