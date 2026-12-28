#!/bin/bash
# All scenarios, side by side; exit code 1 if anything is not ok.
T=$(dirname "$(readlink -f "$0")")
R=$(for s in "$T"/scenarios/*.sh; do "$T/run.sh" "$s" & done; wait)
echo "$R"; ! grep -q "NOT OK\|SHELL" <<< "$R"
