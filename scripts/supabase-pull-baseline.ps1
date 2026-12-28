#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Pulls a reviewed baseline migration from the linked/live Supabase project.
.DESCRIPTION
  Uses pnpm dlx so the repo does not need a committed Supabase CLI dependency.
  Run from the repository root after authenticating with `pnpm dlx supabase@latest login`.
#>

param(
  [string]$ProjectRef = $env:SUPABASE_PROJECT_REF,
  [string]$MigrationName = "phase_10_remote_baseline"
)

$ErrorActionPreference = "Stop"

pnpm dlx supabase@latest link --project-ref $ProjectRef
pnpm dlx supabase@latest db pull $MigrationName
