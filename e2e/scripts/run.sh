#!/usr/bin/env bash
set -euo pipefail

# Run Playwright E2E tests for a specific module or all modules.
#
# Usage:
#   ./run.sh accounts              # accounts module, 1 worker
#   ./run.sh transactions --workers 2
#   ./run.sh all --headed
#   ./run.sh planning              # goals + wishlist + projects
#   ./run.sh advanced-finance      # loans + debts + subscriptions + schedules
#   ./run.sh finance               # accounts + categories + transactions + budgets + schedules + dashboard
#   ./run.sh sw                    # offline SW tests (separate config)

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG_FILE="$SCRIPT_DIR/../playwright.config.ts"
SW_CONFIG="$SCRIPT_DIR/../playwright.sw.config.ts"

MODULE="${1:-all}"
WORKERS="${PW_WORKERS:-1}"
HEADED=""

shift || true
while [[ $# -gt 0 ]]; do
  case "$1" in
    --workers) WORKERS="$2"; shift 2 ;;
    --headed) HEADED="--headed"; shift ;;
    *) shift ;;
  esac
done

# Service-worker offline tests use a separate config with production build
if [ "$MODULE" = "sw" ]; then
  CMD="playwright test --config=\"$SW_CONFIG\" $HEADED"
  echo "> $CMD"
  eval "$CMD"
  exit $?
fi

declare -A PROJECT_MAP
PROJECT_MAP["all"]=""
PROJECT_MAP["auth"]="auth"
PROJECT_MAP["navigation"]="navigation"
PROJECT_MAP["accounts"]="accounts"
PROJECT_MAP["categories"]="categories"
PROJECT_MAP["transactions"]="transactions"
PROJECT_MAP["budgets"]="budgets"
PROJECT_MAP["scheduler"]="scheduler"
PROJECT_MAP["dashboard"]="dashboard"
PROJECT_MAP["goals"]="goals"
PROJECT_MAP["loans"]="loans"
PROJECT_MAP["debts"]="debts"
PROJECT_MAP["projects"]="projects"
PROJECT_MAP["subscriptions"]="subscriptions"
PROJECT_MAP["wishlist"]="wishlist"
PROJECT_MAP["insights"]="insights"
PROJECT_MAP["settings"]="settings"
PROJECT_MAP["pwa"]="pwa"
PROJECT_MAP["cross-feature"]="cross-feature"
PROJECT_MAP["mobile"]="mobile"
PROJECT_MAP["planning"]="goals wishlist projects"
PROJECT_MAP["advanced-finance"]="loans debts subscriptions scheduler"
PROJECT_MAP["finance"]="accounts categories transactions budgets scheduler dashboard"

PROJECTS="${PROJECT_MAP[$MODULE]:-}"
if [ -z "$PROJECTS" ] && [ "$MODULE" != "all" ]; then
  PROJECTS="$MODULE"
fi

PROJECT_ARGS=""
if [ "$MODULE" != "all" ]; then
  for p in $PROJECTS; do
    PROJECT_ARGS="$PROJECT_ARGS --project=$p"
  done
fi

CMD="playwright test --config=\"$CONFIG_FILE\" $PROJECT_ARGS --workers $WORKERS $HEADED"
echo "> $CMD"
eval "$CMD"
