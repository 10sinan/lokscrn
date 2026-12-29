#!/bin/bash
# Builds the package people install: dist/lokscrn@10sinan.github.io.shell-extension.zip
set -e
P=$(readlink -f "$(dirname "$(readlink -f "$0")")/.."); Z=$P/dist/lokscrn@10sinan.github.io.shell-extension.zip
mkdir -p "$P/dist"; rm -f "$Z"
gnome-extensions pack "$P/extension" --extra-source=lib --extra-source="$P/LICENSE" --podir="$P/po" --out-dir="$P/dist" --force

# exactly these files: gnome-extensions leaves out what it cannot find without a word
want=$( (echo LICENSE; cd "$P/extension" && git ls-files) | cat - <(cd "$P/po" && for f in *.po; do echo "locale/${f%.po}/LC_MESSAGES/lokscrn.mo"; done) | sort)
have=$(unzip -Z1 "$Z" | grep -v '/$' | sort)
diff <(echo "$want") <(echo "$have") || { echo "wrong files in the package (< missing, > not expected)" >&2; rm -f "$Z"; exit 1; }
echo "${Z#"$P/"}"
