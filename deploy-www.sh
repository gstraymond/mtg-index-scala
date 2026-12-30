#!/usr/bin/env bash
# Push www/ to the OVH hosting via SFTP using lftp mirror (recursive upload).
# Connection settings (HOST/USER/PASSWORD) live in ftp.conf (gitignored).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONF_FILE="$SCRIPT_DIR/ftp.conf"
REMOTE_DIR="www"
LOCAL_DIR="$SCRIPT_DIR/www"

command -v lftp >/dev/null 2>&1 || { echo "lftp manquant (brew install lftp)"; exit 1; }
[[ -f "$CONF_FILE" ]] || { echo "Fichier config introuvable : $CONF_FILE"; exit 1; }

# shellcheck source=/dev/null
source "$CONF_FILE"   # defines HOST, USER, PASSWORD
[[ -n "${HOST:-}" && -n "${USER:-}" && -n "${PASSWORD:-}" ]] || { echo "HOST/USER/PASSWORD manquants dans $CONF_FILE"; exit 1; }
[[ -d "$LOCAL_DIR" ]] || { echo "Dossier local introuvable : $LOCAL_DIR"; exit 1; }

# mirror -R --delete: local -> remote, true mirror. Target "www" sans slash final => contenu de www/ dans www/ distant.
# Password via LFTP_PASSWORD env var (lftp --env-password), jamais sur la ligne de commande.
LFTP_PASSWORD="$PASSWORD" lftp --env-password -u "$USER" "sftp://$HOST" -e "mirror -R --delete --verbose \"$LOCAL_DIR\" \"$REMOTE_DIR\"; quit"
echo "Déployé : www/ poussé vers $HOST (dossier $REMOTE_DIR)."