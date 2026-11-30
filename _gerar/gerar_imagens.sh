#!/usr/bin/env bash
# Demo images for the empty placeholders of the transport site (Nano Banana Pro). Truck = official Renault T livery.
# Replace with real photos before publishing.
set -u; cd "$(dirname "$0")"; OUT=../assets/img/gerado; R=/d/Jacunha/kling/refs
TRUCK="a white Renault T tractor unit with the JAC TRANSPORTES CUNHA livery exactly as in the reference photo (big red JAC TRANSPORTES CUNHA logo, yellow-orange-red-purple gradient swoosh, www.jacunha.com on the trailer)"
PHOTO="Realistic professional corporate photograph, natural light, sharp, natural colours, no added text or watermark, no other company names anywhere."
gen(){ local name=$1 ar=$2 prompt=$3; shift 3
  higgsfield generate create nano_banana_pro --prompt "$prompt $PHOTO" "$@" --aspect_ratio $ar --resolution 2k --wait --wait-timeout 15m --json > $name.json 2>&1
  local url; url=$(python -c "import json;d=json.load(open('$name.json'));d=d[0] if isinstance(d,list) else d;print(d.get('result_url') or '')" 2>/dev/null)
  [ -n "$url" ] && curl -sL -o $name.png "$url" && python -c "
from PIL import Image; im=Image.open('$name.png').convert('RGB'); w=1400; im=im.resize((w,round(im.height*w/im.width))); im.save('$OUT/$name.jpg',quality=82)" && rm -f $name.png $name.json && echo "OK $name" || echo "FAIL $name"; }
gen carga-geral-cais 4:3 "$TRUCK pulling a curtainsider semi-trailer with that livery, reversed against the loading dock of a modern warehouse; the side curtain is open and a forklift is loading wrapped euro pallets; overcast day in northern Portugal." --image-references $R/camiao_oficial_renault.jpg &
gen frigorifico 4:3 "$TRUCK pulling the white refrigerated box semi-trailer with that livery, three-quarter front view parked at a cold-storage logistics centre, the refrigeration unit on the front of the trailer clearly visible, early morning light." --image-references $R/camiao_oficial_renault.jpg &
gen porta-maquinas 4:3 "$TRUCK pulling a red low-loader semi-trailer carrying a yellow crawler excavator secured with chains, three-quarter view on a quiet road in the green hills of Minho, Portugal." --image-references $R/camiao_oficial_renault.jpg &
gen parque-maquinas 16:9 "Wide view of a used construction equipment yard of a Portuguese company: a neat row of yellow and orange machines (mini excavator, backhoe loader, crawler bulldozer, telehandler, articulating boom lift, road roller, mobile generator) on a concrete yard, eucalyptus and pine forest behind, overcast daylight, no people." &
gen mapa-rotas 5:4 "Minimal dark map illustration of western Europe (Portugal, Spain, France, Belgium, Netherlands, Luxembourg, Germany, Switzerland, Italy) on a near-black background, countries in dark grey with thin lighter borders, no text and no labels at all. A glowing red dot in the north-west corner of Portugal, and thin red curved route lines from it to Bordeaux, Paris, Brittany, Lyon, Brussels, Amsterdam, Luxembourg, Frankfurt and Milan, each ending in a small red dot. Clean vector style, not a photograph." &
gen frota-frigorifico 4:3 "Clean side view of $TRUCK pulling the white refrigerated box semi-trailer with that livery, parked on clean asphalt in front of a plain light grey wall, the whole truck in frame, soft daylight." --image-references $R/camiao_oficial_renault.jpg &
gen frota-porta-maquinas 4:3 "Clean side view of $TRUCK pulling an empty red low-loader semi-trailer with ramps raised at the rear, parked on clean asphalt in front of a plain light grey wall, the whole truck in frame, soft daylight." --image-references $R/camiao_oficial_renault.jpg &
gen recrutamento 4:5 "Three professional truck drivers, two men and one woman in their 30s to 50s, in dark work clothes with high-visibility vests, standing and smiling in front of $TRUCK parked in a truck yard at golden hour, more JAC trucks parked in a row behind them, authentic and natural, not posed like stock photography." --image-references $R/camiao_oficial_renault.jpg &
wait
