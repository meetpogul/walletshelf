# Phase 11 Part 5 Pre-Research: CI/CD Pipelines & Local Workflow Mocking

This document outlines the architecture of the **GitHub Actions Continuous Integration (CI)** pipeline and details the procedure for mocking, troubleshooting, and testing this workflow locally.

---

## 1. GitHub Actions CI Pipeline Architecture

Our Continuous Integration workflow is defined in **[`.github/workflows/ci.yml`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/.github/workflows/ci.yml)**. It enforces code quality gates, runs checks concurrently, and uploads diagnostic test reports to Pull Requests (PRs).

### Pipeline Workflow Chart

```
                  ┌───────────────────────┐
                  │   Git Push / PR Open  │
                  └───────────┬───────────┘
                              │
         ┌────────────┬───────┴─────┬────────────┐
         ▼            ▼             ▼            ▼
     [ESLint]    [Prettier]    [TypeScript]   [Vitest]
      (Lint)      (Format)     (Typecheck)     (Unit)
         │            │             │            │
         └────────────┼─────────────┼────────────┘
                      ▼             ▼
                 [Coverage]    [Playwright]
                 (Coverage)       (E2E)
                      │             │
                      ▼             ▼
                ┌────────────────────────┐
                │   PR Status Comments   │
                └────────────────────────┘
```

### Detailed CI Jobs Description

- **`lint`**: Runs `pnpm lint` to check for code violations and generates reports.
- **`format`**: Verifies file formatting against `.prettierrc` rules using `pnpm format:check`.
- **`typecheck`**: Compiles code using the TypeScript compiler `tsc --noEmit`.
- **`unit`**: Executes all Vitest unit tests in parallel.
- **`coverage`**: Asserts code coverage meets the configured 98% threshold.
- **`e2e`**: Sets up a local web server (`pnpm start`), installs Playwright headless browsers, and runs the mock-isolated E2E suite.
- **`pr-comments`**: Creates interactive status tables on the Pull Request showing check marks (✅) or error logs (❌) for linting, typing, unit tests, and coverage summaries.

---

## 2. Local Workflow Simulation using `act`

To test changes to build scripts or CI configurations without pushing testing branches to GitHub, developers execute the pipeline locally using **`act`** (by `nektos/act`), which runs workflow actions inside local Docker containers.

### A. Act Configurations and Platform Mappings

Standard GitHub Actions environments (`ubuntu-latest`) are massive. By default, `act` uses a micro-image that lacks essential command dependencies (like Node, Git, or curl).

- **Mapping Custom Images**: Force `act` to run in a medium-sized, Node-compatible container.
  Add a configuration file named **`.actrc`** in the project root:
  ```ini
  -P ubuntu-latest=catthehacker/ubuntu:act-latest
  ```

### B. Configuring Local Secrets

Since the CI pipeline requires Supabase URL parameters and test credentials, we create a file named `.secrets` in the root of the project (ensure this is in `.gitignore` to prevent leakage).

Create a local **`.secrets`** file:

```env
NEXT_PUBLIC_SUPABASE_URL="https://your-project-id.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="your-pub-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
E2E_TEST_USER_EMAIL="test@example.com"
E2E_TEST_USER_PASSWORD="SecureTestPassword123"
```

### C. Execution Commands

- **Simulate a Pull Request Event**:
  ```bash
  act pull_request --secret-file .secrets
  ```
- **Execute a Specific Job (e.g. Unit Tests)**:
  ```bash
  act -j unit --secret-file .secrets
  ```
- **Verbose Debug Runs**:
  If a step fails, append the verbose flag to inspect inner container execution details:
  ```bash
  act -j unit --secret-file .secrets -v
  ```

### D. Troubleshooting Local `act` Errors

- **"Docker socket not found"**: Ensure Docker Desktop is active and the system environment path maps to `docker`. On Windows, execute shell sessions as Administrator if permissions errors arise.
- **"Resource starvation / Container timeout"**: Docker may restrict CPU and memory allocations. Open Docker Desktop Settings → Resources, and increase CPU limits to at least 4 cores and RAM limits to 8GB.

---

## 3. Mocking CI Checks locally (PowerShell Runner)

As a lightweight alternative to running full Docker containers, developers can verify their branches using a PowerShell checking script.

### Local Runner Script: `scripts/run-checks.ps1`

Create **`scripts/run-checks.ps1`** to replicate the CI flow:

```powershell
Write-Host "Starting Local CI Sanity Verification..." -ForegroundColor Cyan

# Force consistent timezone
$env:TZ = "Asia/Kolkata"

# 1. Formatting Check
Write-Host "Running Prettier Check..." -ForegroundColor Yellow
pnpm format:check
if ($LASTEXITCODE -ne 0) {
    Write-Error "Prettier validation failed."
    exit $LASTEXITCODE
}

# 2. Linting
Write-Host "Running ESLint..." -ForegroundColor Yellow
pnpm lint
if ($LASTEXITCODE -ne 0) {
    Write-Error "ESLint checks failed."
    exit $LASTEXITCODE
}

# 3. TypeScript Compilation
Write-Host "Running TypeScript Compiler check..." -ForegroundColor Yellow
pnpm typecheck
if ($LASTEXITCODE -ne 0) {
    Write-Error "TypeScript compilation failed."
    exit $LASTEXITCODE
}

# 4. Unit Testing
Write-Host "Running Vitest Unit Tests..." -ForegroundColor Yellow
pnpm test:run
if ($LASTEXITCODE -ne 0) {
    Write-Error "Unit testing failed."
    exit $LASTEXITCODE
}

Write-Host "All local checks passed successfully!" -ForegroundColor Green
```

Developers execute `powershell -File scripts/run-checks.ps1` before push commits to ensure no failures trigger in the GitHub Actions runner.

---

## 4. Architectural Decisions & Open Questions

### Question 1: GitHub Actions CI Gate Policy

How strict should we configure CI checks on Pull Requests?

- **Option A (Strict Block Policy)**: PR merge is disabled if any check fails (Formatting, Linting, Typecheck, Unit Tests, or E2E).
  _Pros_: Assures 100% compliance; code is always formatted, typed, and fully functional in the `main` branch.
  _Cons_: Can slow down quick bugfix merges if a non-functional rule (like Prettier formatting) fails due to trailing carriage returns.
- **Option B (Soft Warning Policy)**: Formatting and Linting generate warnings on PR checks but do not block merges; only Typecheck, Unit, and E2E failures block merges.
  _Pros_: Increases developer velocity; allows quick merges of hotfixes.
  _Cons_: Code style diverges over time; requires manual cleaning sweeps.

### Question 2: Local Simulation Tool Selection

What should be the primary recommended tool for developers to run local checks?

- **Option A (Docker act CLI)**: Recommend running `act` to run identical jobs inside Ubuntu containers.
  _Pros_: Identical environment execution; catches host platform differences.
  _Cons_: Requires a working Docker Desktop; high resource consumption; slow to execute.
- **Option B (PowerShell / Shell Script Runner)**: Enforce running a fast local script (`scripts/run-checks.ps1` or `run-checks.sh`).
  _Pros_: Executes in seconds; zero setup (no Docker required); extremely fast feedback loop.
  _Cons_: Doesn't catch platform-specific bugs (e.g. running path conversions that work on Windows but fail on Linux runners).

### Question 3: CI/CD Caching Strategy

How should we partition cache storage to optimize execution speeds?

- **Option A (Combined Cache Key)**: Save both `node_modules` and Playwright browser binaries under a single cache key.
  _Pros_: Simpler pipeline configuration file.
  _Cons_: Any trivial dependency change invalidates the entire cache block, forcing a slow download of browser binaries (averaging 30+ seconds).
- **Option B (Decoupled Cache Keys)**: Maintain separate caches. Resolve `node_modules` cache against `pnpm-lock.yaml` hashes, and browser caches against the Playwright package version numbers.
  _Pros_: Minimizes download operations; ensures E2E runs execute rapidly even when packages change.
  _Cons_: Minor complexity in mapping path variables within `.github/workflows/ci.yml`.
