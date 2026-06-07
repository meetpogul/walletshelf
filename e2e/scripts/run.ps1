#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Run Playwright E2E tests for a specific module or all modules.
.DESCRIPTION
  Usage:
    .\run.ps1 [-module <name>] [-workers <int>] [-headed] [-sw]
    .\run.ps1 accounts              # accounts module, 1 worker
    .\run.ps1 transactions --workers 2
    .\run.ps1 all --headed
    .\run.ps1 planning              # goals + wishlist + projects
    .\run.ps1 advanced-finance      # loans + debts + subscriptions + schedules
    .\run.ps1 finance               # accounts + categories + transactions + budgets + schedules + dashboard
    .\run.ps1 sw                    # offline SW tests (separate config)
.PARAMETER module
  Module to test (default: "all")
.PARAMETER workers
  Worker count (default: 1)
.PARAMETER headed
  Run in headed browser mode
.PARAMETER sw
  Run service-worker offline tests (uses playwright.sw.config.ts)
#>

param(
  [string]$module = "all",
  [int]$workers = 1,
  [switch]$headed,
  [switch]$sw
)

$ErrorActionPreference = "Stop"
$configFile = Join-Path $PSScriptRoot "..\playwright.config.ts"

# Service-worker offline tests use a separate config with production build
if ($sw) {
  $swConfig = Join-Path $PSScriptRoot "..\playwright.sw.config.ts"
  $cmd = "pnpm playwright test --config=`"$swConfig`""
  if ($headed) { $cmd += " --headed" }
  Write-Host "> $cmd" -ForegroundColor Cyan
  Invoke-Expression $cmd
  exit $LASTEXITCODE
}

$projectMap = @{
  "all"              = @()
  "auth"             = @("auth")
  "navigation"       = @("navigation")
  "accounts"         = @("accounts")
  "categories"       = @("categories")
  "transactions"     = @("transactions")
  "budgets"          = @("budgets")
  "scheduler"        = @("scheduler")
  "dashboard"        = @("dashboard")
  "goals"            = @("goals")
  "loans"            = @("loans")
  "debts"            = @("debts")
  "projects"         = @("projects")
  "subscriptions"    = @("subscriptions")
  "wishlist"         = @("wishlist")
  "insights"         = @("insights")
  "settings"         = @("settings")
  "pwa"              = @("pwa")
  "cross-feature"    = @("cross-feature")
  "mobile"           = @("mobile")
  "planning"         = @("goals", "wishlist", "projects")
  "advanced-finance" = @("loans", "debts", "subscriptions", "scheduler")
  "finance"          = @("accounts", "categories", "transactions", "budgets", "scheduler", "dashboard")
}

$projects = $projectMap[$module]
if (-not $projects) {
  # Treat unknown module name as a direct project name
  $projects = @($module)
}

$projectArgs = ""
if ($projects.Count -gt 0) {
  $projectArgs = ($projects | ForEach-Object { "--project=$_" }) -join " "
}

$cmd = "pnpm playwright test --config=`"$configFile`" $projectArgs --workers $workers"
if ($headed) { $cmd += " --headed" }

Write-Host "> $cmd" -ForegroundColor Cyan
Invoke-Expression $cmd
exit $LASTEXITCODE
