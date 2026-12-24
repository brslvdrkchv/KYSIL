#!/usr/bin/env bash
# Safe 1-command installer for KYSIL on Google Cloud VM alongside USSF, AYMS & NMUnion.
# Never touches existing sites or ports 80/443 directly — binds KYSIL to 127.0.0.1:8090.
set -euo pipefail

DOMAIN="kysil-snt.duckdns.org"
PORT="8090"

echo "=== 1. Checking .env ==="
if [[ ! -f ".env" ]]; then
  echo "ERROR: .env not found in $(pwd). Copy your local .env here first!"
  exit 1
fi

echo "=== 2. Checking port ${PORT} availability ==="
if sudo ss -tulpn | grep -q ":${PORT} "; then
  echo "Port ${PORT} is already listening (if this is an existing kysil-web container, continuing)."
fi

echo "=== 3. Starting KYSIL Docker stack (PostgreSQL + FastAPI + Telegram Bot + Web) ==="
docker compose up -d --build

echo "=== 4. Waiting for API health check ==="
for i in {1..20}; do
  if curl -fsS "http://127.0.0.1:${PORT}/api/health" >/dev/null 2>&1; then
    echo "API is UP:"
    curl -fsS "http://127.0.0.1:${PORT}/api/health"
    echo ""
    break
  fi
  sleep 2
done

echo "=== 5. Detecting host Reverse Proxy (Nginx or Caddy) ==="
if systemctl is-active --quiet nginx 2>/dev/null; then
  echo "Detected active Nginx — adding isolated site config for ${DOMAIN}..."
  sudo cp deploy/nginx-host-kysil.conf "/etc/nginx/sites-available/${DOMAIN}.conf"
  sudo ln -sf "/etc/nginx/sites-available/${DOMAIN}.conf" "/etc/nginx/sites-enabled/${DOMAIN}.conf"
  sudo nginx -t
  sudo systemctl reload nginx
  if command -v certbot >/dev/null 2>&1; then
    echo "Issuing free Let's Encrypt HTTPS certificate for ${DOMAIN}..."
    sudo certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email || \
      echo "Certbot needs interactive confirmation — run: sudo certbot --nginx -d ${DOMAIN}"
  else
    echo "Note: certbot not found. Install it or issue SSL with: sudo certbot --nginx -d ${DOMAIN}"
  fi
elif systemctl is-active --quiet caddy 2>/dev/null; then
  echo "Detected active Caddy — appending ${DOMAIN} block if not already present..."
  if ! sudo grep -q "${DOMAIN}" /etc/caddy/Caddyfile; then
    sudo tee -a /etc/caddy/Caddyfile < deploy/Caddyfile.kysil >/dev/null
  fi
  sudo caddy validate --config /etc/caddy/Caddyfile
  sudo systemctl reload caddy
else
  echo "Neither systemd nginx nor caddy was auto-detected."
  echo "KYSIL is running locally at http://127.0.0.1:${PORT} — proxy ${DOMAIN} -> 127.0.0.1:${PORT} in your existing proxy (e.g., Docker Nginx/Traefik/NPM)."
fi

echo "=== DONE! Test https://${DOMAIN} and https://${DOMAIN}/api/health ==="
