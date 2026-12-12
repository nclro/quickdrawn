#!/bin/sh
# Tries tools/git-hooks/commit-msg on messages it must accept or refuse. Run it after any change to the hook:
# sh tools/git-hooks/test-commit-msg.sh

hook="$(dirname "$0")/commit-msg"
message=$(mktemp) || exit 1
trap 'rm -f "$message"' EXIT
failed=0

# expect accept|refuse MESSAGE: the hook, given MESSAGE as git commit -m would, must accept or refuse it.
expect() {
  printf '%s\n' "$2" > "$message"
  if GIT_EDITOR=: sh "$hook" "$message" 2>/dev/null; then result=accept; else result=refuse; fi
  [ "$result" = "$1" ] || { echo "FAILED: should $1 « $2 »"; failed=1; }
}

# 65 characters: with "docs: ", 71.
long=$(printf '%065d' 0)
expect accept "feat(lignes): commenter les points et les lignes"
expect accept "fix: corriger le zoom"
expect accept "feat(détection)!: changer le format des exemples"
expect accept "docs: ${long}é"
expect accept "Merge branch 'lignes'"
expect refuse "[moteur+ui] Lignes : les commentaires"
expect refuse "feature: ajouter"
expect refuse "docs : espace avant les deux-points"
expect refuse "docs(deux mots): partie avec une espace"
expect refuse "docs: ${long}éx"
expect refuse "$(printf 'docs: essai\n\nCo-Authored-By: X <x@example.org>')"

[ "$failed" -eq 0 ] && echo "commit-msg: all cases pass"
exit "$failed"
