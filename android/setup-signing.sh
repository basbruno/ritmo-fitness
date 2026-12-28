#!/usr/bin/env bash
# Run once with the repository owner's authenticated GitHub CLI.
set -euo pipefail
repo=basbruno/ritmo-fitness
gh auth status
command -v keytool >/dev/null
if gh secret list --repo "$repo" | grep -q '^RITMO_KEYSTORE_'; then
  echo "Signing secrets already exist. Refusing to replace a permanent key."
  exit 1
fi
umask 077
dir="${1:-$HOME/.ritmo-signing}"
mkdir -p "$dir"
chmod 700 "$dir"
keystore="$dir/ritmo-signing.p12"
password="$dir/ritmo-signing.password"
if [[ -e "$keystore" || -e "$password" ]]; then
  echo "Existing signing material found. Verify and restore it manually; refusing to overwrite."
  exit 1
fi
openssl rand -hex 32 > "$password"
export RITMO_KEYSTORE_PASSWORD="$(cat "$password")"
keytool -genkeypair -keystore "$keystore" -storetype PKCS12 -alias ritmo -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Ritmo Fitness' -storepass:env RITMO_KEYSTORE_PASSWORD
base64 < "$keystore" | tr -d '\n' | gh secret set RITMO_KEYSTORE_B64 --repo "$repo"
gh secret set RITMO_KEYSTORE_PASSWORD --repo "$repo" < "$password"
unset RITMO_KEYSTORE_PASSWORD
echo "Signing secrets installed. Preserve the keystore and password separately in secure offline storage: $dir"
