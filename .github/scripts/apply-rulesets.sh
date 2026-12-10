#!/usr/bin/env bash
# Creates or updates the branch rulesets in .github/rulesets with the GitHub CLI.
#   .github/scripts/apply-rulesets.sh v2        # now
#   .github/scripts/apply-rulesets.sh main      # at the cutover, once v2 is merged
# Needs `gh auth login` as the repository owner. Safe to run again.
set -euo pipefail
name="${1:?usage: apply-rulesets.sh v2|main}"
file=".github/rulesets/$name.json"
test -f "$file" || { echo "No $file" >&2; exit 2; }
repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
id="$(gh api "repos/$repo/rulesets" --jq ".[] | select(.name == \"$name\") | .id")"
if [ -n "$id" ]; then
  gh api -X PUT "repos/$repo/rulesets/$id" --input "$file" --silent
  echo "Updated ruleset '$name' on $repo (id $id)."
else
  gh api -X POST "repos/$repo/rulesets" --input "$file" --silent
  echo "Created ruleset '$name' on $repo."
fi
