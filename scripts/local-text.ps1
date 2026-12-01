# Wrapper: 用一段存在 Node 运行时的宿主可执行文件跑 local-text.mjs。
#
# 为什么要这层包装：
#   某些宿主（agent shell）直接调用原生 exe 时会拿不到它的 stdout —— 调用方的
#   stdout 本身是管道时输出会被吞掉。这里先收集再经 PowerShell 管道转发，稳一些。
#
# 用法：
#   powershell.exe -NoProfile -ExecutionPolicy Bypass -File local-text.ps1 --task "..." --file input.txt --out result.txt
#
# 运行时查找顺序：
#   1. PATH 上的 node
#   2. 宿主自带的 Electron 运行时（LOCALAPPDATA\Programs 下名字含 DSH 的可执行文件）

$ErrorActionPreference = 'Stop'

$exe = $null
$preArgs = @()

$node = Get-Command node -ErrorAction SilentlyContinue
if ($node) {
    $exe = $node.Source
} else {
    $candidates = @(
        (Join-Path $env:LOCALAPPDATA 'Programs\DSH NEXT\DSH NEXT.exe'),
        (Join-Path $env:LOCALAPPDATA 'Programs\DSH\DSH.exe')
    )
    foreach ($candidate in $candidates) {
        if (Test-Path $candidate) { $exe = $candidate; break }
    }
    if (-not $exe) {
        $found = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'Programs') -Recurse -Filter 'DSH*.exe' -ErrorAction SilentlyContinue |
            Where-Object { $_.Name -notmatch 'Uninstall' } |
            Select-Object -First 1
        if ($found) { $exe = $found.FullName }
    }
    if ($exe) { $env:ELECTRON_RUN_AS_NODE = '1' }
}

if (-not $exe) {
    Write-Error '找不到 Node 运行时：请安装 Node.js（https://nodejs.org）后重试。'
    exit 2
}

$OutputEncoding = New-Object System.Text.UTF8Encoding $false
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false

$script = Join-Path $PSScriptRoot 'local-text.mjs'

$output = & $exe $script @args
$code = $LASTEXITCODE

if ($null -ne $output) {
    $output | ForEach-Object { Write-Output $_ }
}

exit $code
