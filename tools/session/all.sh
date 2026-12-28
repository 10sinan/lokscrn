#!/bin/bash
# All scenarios, four at a time; exit code 1 if anything is not ok.
T=$(dirname "$(readlink -f "$0")")
R=$(ls "$T"/scenarios/*.sh | xargs -P 4 -n 1 "$T/run.sh")
echo "$R"; ! grep -q "NOT OK\|SHELL" <<< "$R"
