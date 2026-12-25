#!/bin/sh
# Resizes the source art in visuals/ into app-sized files under packages/app.
# macOS only (uses sips). The outputs are committed, so CI never runs this.
# Run again after changing anything in visuals/brand, buildings, ships, defences, planets,
# headers, senders or endings:
#   pnpm --filter @slow-matter/tools assets
set -eu
root="$(cd "$(dirname "$0")/../../.." && pwd)"
src="$root/visuals"
app="$root/packages/app"
mkdir -p "$app/public" "$app/src/assets/buildings" "$app/src/assets/units" "$app/src/assets/planets"

jpeg() { # source, target, max size, quality
  sips -Z "$3" -s format jpeg -s formatOptions "$4" "$1" --out "$2" >/dev/null
}
png() { # source, target, size
  sips -z "$3" "$3" -s format png "$1" --out "$2" >/dev/null
}

png "$src/brand/app_icon.png" "$app/public/icon-192.png" 192
png "$src/brand/app_icon.png" "$app/public/icon-512.png" 512
png "$src/brand/app_icon.png" "$app/public/apple-touch-icon.png" 180
jpeg "$src/brand/hero_tall.png" "$app/src/assets/hero_tall.jpg" 1200 72
jpeg "$src/brand/hero_wide.png" "$app/src/assets/hero_wide.jpg" 1600 72

# Story art for 2.0 moments (docs/story/VISUALS.md): part A pictures that fit the new story.
story="$src/story/part_a"
mkdir -p "$app/src/assets/story"
for pair in \
  A03_assay_ticket:assayTicket A04_instruments:instruments A05_field_dispatch:fieldDispatch \
  A12_how_to_begin:landing A18_first_survey:oreFace \
  A22_breaker_yard:breakerYard A23_raid_warning:raidWarning \
  A25_struck_registration:registration A27_empty_depot:emptyDepot \
  A28_occupied_holding:occupied A31_conquest_notice:takeoverNotice; do
  jpeg "$story/${pair%%:*}.png" "$app/src/assets/story/${pair##*:}.jpg" 960 70
done

# metal_mine -> metalMine, matching the ids in content.
camel() {
  printf '%s' "$1" | awk -F_ '{ out = $1; for (i = 2; i <= NF; i++) out = out toupper(substr($i, 1, 1)) substr($i, 2); print out }'
}

# The 2.0 art (N5 to N24): scene headers and the ending cards, full screen. The square Kit
# portrait (senders/kit.png) waits for a view that shows portraits.
for file in "$src"/headers/*.png; do
  jpeg "$file" "$app/src/assets/story/$(camel "$(basename "$file" .png)").jpg" 960 70
done
for file in "$src"/endings/*.png; do
  jpeg "$file" "$app/src/assets/story/$(camel "$(basename "$file" .png)").jpg" 1280 72
done
for file in "$src"/buildings/*.png; do
  jpeg "$file" "$app/src/assets/buildings/$(camel "$(basename "$file" .png)").jpg" 384 70
done
for file in "$src"/ships/*.png "$src"/defences/*.png; do
  jpeg "$file" "$app/src/assets/units/$(camel "$(basename "$file" .png)").jpg" 480 70
done
for file in "$src"/planets/*.png; do
  jpeg "$file" "$app/src/assets/planets/$(camel "$(basename "$file" .png)").jpg" 160 75
done
# Delivered as app-ready jpg (visuals/app_ready, 2026-12-14): same folders and names as the app,
# endings into story/ beside the other ending cards; website art into packages/site/art. These
# replace older sources (ledger, outpost landing and convoy from part A; the planets and five
# headers now in visuals/archive/superseded).
for file in "$src"/app_ready/story/*.jpg; do
  case "$(basename "$file")" in
    *Tall.jpg|*Wide.jpg) jpeg "$file" "$app/src/assets/story/$(basename "$file")" 1280 72 ;;
    *) jpeg "$file" "$app/src/assets/story/$(basename "$file")" 960 70 ;;
  esac
done
for file in "$src"/app_ready/endings/*.jpg; do
  jpeg "$file" "$app/src/assets/story/$(basename "$file")" 1280 72
done
for file in "$src"/app_ready/buildings/*.jpg; do
  jpeg "$file" "$app/src/assets/buildings/$(basename "$file")" 384 70
done
for file in "$src"/app_ready/planets/*.jpg; do
  jpeg "$file" "$app/src/assets/planets/$(basename "$file")" 160 75
done
mkdir -p "$root/packages/site/art"
for file in "$src"/app_ready/website/*.jpg; do
  jpeg "$file" "$root/packages/site/art/$(basename "$file")" 1600 72
done
echo "App assets written to $app"
