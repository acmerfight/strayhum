#!/usr/bin/env bash
set -euo pipefail

cli=(web/node_modules/.bin/wrangler)
config=(--config release/wrangler.json)

# Roll back only a full-traffic deployment owned by this run.
active_version() {
  "${cli[@]}" deployments list "${config[@]}" --json |
    jq -er 'max_by(.created_on).versions | select(length == 1 and .[0].percentage == 100) | .[0].version_id'
}

case "${1:?expected publish or rollback}" in
  publish)
    tag="gh-${GITHUB_RUN_ID}-${GITHUB_RUN_ATTEMPT}"
    "${cli[@]}" versions upload "${config[@]}" --tag "$tag" --message "$GITHUB_SHA"
    candidate=$("${cli[@]}" versions list "${config[@]}" --json |
      jq -er --arg tag "$tag" 'map(select(.annotations["workers/tag"] == $tag)) | select(length == 1) | .[0].id')
    previous=$(active_version)
    echo "previous=$previous" >> "$GITHUB_OUTPUT"
    echo "candidate=$candidate" >> "$GITHUB_OUTPUT"
    "${cli[@]}" versions deploy "${config[@]}" "${candidate}@100%" --yes --message "$GITHUB_SHA"
    ;;
  rollback)
    current=$(active_version)
    if [[ "$current" == "${PREVIOUS_VERSION:?}" ]]; then
      echo "Previous version is already active."
    elif [[ "$current" == "${CANDIDATE_VERSION:?}" ]]; then
      "${cli[@]}" versions deploy "${config[@]}" "${PREVIOUS_VERSION}@100%" --yes --message "Restore after failed release of $GITHUB_SHA"
      [[ "$(active_version)" == "$PREVIOUS_VERSION" ]]
    else
      echo "::error::Production changed outside this run. Leaving the active deployment in place."
      exit 1
    fi
    ;;
  *) exit 2 ;;
esac
