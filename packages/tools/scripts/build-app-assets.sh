#!/bin/sh
# Resizes the source art in visuals/ into app-sized files under packages/app.
# macOS only (uses sips). The outputs are committed, so CI never runs this.
# Run again after changing anything in visuals/brand or visuals/buildings:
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

# Chapter cards, one per act (CAMPAIGN.md section 2).
story="$src/story"
jpeg "$story/part_a/A13_chapter_one.png" "$app/src/assets/story/chapter_1.jpg" 2843 72
jpeg "$story/part_a/A20_chapter_two.png" "$app/src/assets/story/chapter_2.jpg" 2843 72
jpeg "$story/part_b_sealed/B01_chapter_three.png" "$app/src/assets/story/chapter_3.jpg" 1672 72
jpeg "$story/part_b_sealed/B02_chapter_four.png" "$app/src/assets/story/chapter_4.jpg" 1672 72
jpeg "$story/part_b_sealed/B03_chapter_five.png" "$app/src/assets/story/chapter_5.jpg" 1672 72
jpeg "$story/part_b_sealed/B04_chapter_six.png" "$app/src/assets/story/chapter_6.jpg" 1672 72
jpeg "$story/part_b_sealed/B05_after_the_books.png" "$app/src/assets/story/chapter_7.jpg" 1672 72

# metal_mine -> metalMine, matching the ids in content.
camel() {
  printf '%s' "$1" | awk -F_ '{ out = $1; for (i = 2; i <= NF; i++) out = out toupper(substr($i, 1, 1)) substr($i, 2); print out }'
}
for file in "$src"/buildings/*.png; do
  jpeg "$file" "$app/src/assets/buildings/$(camel "$(basename "$file" .png)").jpg" 384 70
done
for file in "$src"/ships/*.png "$src"/defences/*.png; do
  jpeg "$file" "$app/src/assets/units/$(camel "$(basename "$file" .png)").jpg" 480 70
done
for file in "$src"/planets/*.png; do
  jpeg "$file" "$app/src/assets/planets/$(camel "$(basename "$file" .png)").jpg" 160 75
done
echo "App assets written to $app"
