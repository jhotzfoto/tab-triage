#!/bin/bash
# Tab Triage: update to the latest code and reinstall. This is what the app's Update button opens
# (double-clicking it in Finder works too).
#   Repository copy with git: pulls the latest code from GitHub first.
#   Then runs the tests (when Node is installed) and Build_and_Install.command, which quits the old
#   app, installs the new one and reopens it. Failed tests or a failed build leave the installed app as is.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$HERE"
echo "Updating Tab Triage from: $HERE"
echo
if [ -d "$HERE/extension" ] && [ -d "$HERE/.git" ]; then
  echo "Getting the latest code from GitHub..."
  git -C "$HERE" pull --ff-only || { echo; echo "Couldn't get the latest code (see above). Nothing was changed."; exit 1; }
  echo
fi
if command -v npm >/dev/null 2>&1; then
  echo "Running the tests..."
  if ! bash "$HERE/Run_Tests.command"; then
    echo; echo "Tests failed, so nothing was rebuilt. The installed Tab Triage is unchanged."; exit 1
  fi
  echo
else
  echo "Node isn't installed, so the tests are skipped."; echo
fi
if bash "$HERE/Build_and_Install.command"; then
  echo; echo "Update finished. You can close this window."
else
  echo; echo "The update didn't finish (see above). If the build failed, the installed app wasn't replaced."; exit 1
fi
