#!/bin/sh
# Flags typography/colour that drifts from the dashboard scale (see the .t-* classes in src/app/globals.css).
# Allowed exceptions: stat numbers (text-3xl), the login hero (text-5xl), avatar/button size maps.
cd "$(dirname "$0")/.." || exit 1
hits=$(grep -rnE 'text-\[[0-9]+px\]|\bfont-bold\b|\btext-gray-|text-\[#[0-9a-fA-F]+\]|\btext-(red-(400|500|600)|amber-900)\b|\btext-brown/(30|40|70|80)\b|\b(sm:|md:|lg:)?text-(2xl|4xl)\b' src --include='*.js' --include='*.jsx' --include='*.css' | grep -v 'Avatar.jsx')
if [ -n "$hits" ]; then echo "$hits"; echo "Type scale violations above."; exit 1; fi
echo "Type scale OK"
