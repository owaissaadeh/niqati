#!/usr/bin/env bash
# بيجهّز شهادة محفظة أبل:
#   1) npm run apple-pass            بيعمل المفتاح وملف الطلب request.csr لترفعه على موقع أبل
#   2) npm run apple-pass pass.cer   بيحوّل شهادة أبل لقيم جاهزة للصق بمتغيرات الاستضافة
# كل الملفات بمجلد .apple وهو مستثنى من git. لا تشارك pass.key مع حدا.
set -euo pipefail
umask 077
mkdir -p .apple
if [ $# -eq 0 ]; then
  [ -f .apple/pass.key ] || openssl genrsa -out .apple/pass.key 2048 2>/dev/null
  openssl req -new -key .apple/pass.key -out .apple/request.csr -subj "/CN=GHLTAK Wallet/C=JO"
  echo "ارفع .apple/request.csr على صفحة Pass Type ID بحساب أبل، ونزّل الشهادة."
else
  openssl x509 -inform der -in "$1" -out .apple/pass.pem
  [ "$(openssl x509 -in .apple/pass.pem -noout -pubkey)" = "$(openssl pkey -in .apple/pass.key -pubout)" ] || { echo "هالشهادة مش لنفس المفتاح." >&2; exit 1; }
  subject=$(openssl x509 -in .apple/pass.pem -noout -subject -nameopt multiline)
  {
    echo "APPLE_PASS_TYPE_ID=$(sed -n 's/.*userId *= *//p' <<<"$subject")"
    echo "APPLE_TEAM_ID=$(sed -n 's/.*organizationalUnitName *= *//p' <<<"$subject")"
    echo "APPLE_PASS_CERT=$(base64 < .apple/pass.pem | tr -d '\n')"
    echo "APPLE_PASS_KEY=$(base64 < .apple/pass.key | tr -d '\n')"
  } > .apple/railway.env
  echo "القيم جاهزة بملف .apple/railway.env"
  openssl x509 -in .apple/pass.pem -noout -enddate
fi
