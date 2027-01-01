import math
from pathlib import Path
out=Path('public/ui/realm-table.svg')
parts=['''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 680" preserveAspectRatio="none">
<defs>
 <linearGradient id="edge" x2="0" y2="1"><stop stop-color="#8f7a53"/><stop offset=".18" stop-color="#a59667"/><stop offset=".5" stop-color="#293729"/><stop offset="1" stop-color="#49362b"/></linearGradient>
 <linearGradient id="stone" x2="0" y2="1"><stop stop-color="#29463b"/><stop offset=".45" stop-color="#1b3832"/><stop offset=".53" stop-color="#112d2c"/><stop offset="1" stop-color="#284a3e"/></linearGradient>
 <linearGradient id="path" x2="0" y2="1"><stop stop-color="#b4b47f" stop-opacity=".1"/><stop offset=".5" stop-color="#c6bf83" stop-opacity=".23"/><stop offset="1" stop-color="#919c70" stop-opacity=".1"/></linearGradient>
 <linearGradient id="canal" x2="0" y2="1"><stop stop-color="#122c2b"/><stop offset=".47" stop-color="#3b6155"/><stop offset="1" stop-color="#18342e"/></linearGradient>
 <pattern id="grain" width="26" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
  <path d="M0 3h20M5 9h20M-2 15h19M7 21h17M2 27h19" stroke="#c6ce9c" stroke-width=".55" opacity=".12"/>
  <path d="M1 0v4m10 8v4m11 7v3" stroke="#0b2b25" stroke-width=".7" opacity=".6"/>
 </pattern>
 <pattern id="waves" width="32" height="12" patternUnits="userSpaceOnUse"><path d="M0 8q8-8 16 0t16 0" fill="none" stroke="#a7c4a0" stroke-width=".8" opacity=".18"/></pattern>
</defs>
<!-- Two-level stone quay, not a rectangular digital UI. -->
<path d="M62 16H938L978 57V135L995 155V525L978 545V623L938 665H62L22 624V545L5 525V155L22 135V57Z" fill="#142723" stroke="#0d2722" stroke-width="12"/>
<path d="M62 7H938L977 48V135L992 152V519L977 536V611L938 650H62L23 611V536L8 519V152L23 135V48Z" fill="url(#edge)" stroke="#51432f" stroke-width="4"/>
<path d="M66 18H934L964 49V138L977 158V514L964 533V607L934 638H66L36 607V533L23 514V158L36 138V49Z" fill="url(#stone)" stroke="#b69d64" stroke-width="2"/>
<path d="M66 18H934L964 49V138L977 158V514L964 533V607L934 638H66L36 607V533L23 514V158L36 138V49Z" fill="url(#grain)"/>
<path d="M71 27H929L954 54V144L967 164V508L954 528V602L929 629H71L46 602V528L33 508V164L46 144V54Z" fill="none" stroke="#192d26" stroke-width="2"/>
<!-- edge bridge masonry, stacked slabs and 4 gates -->
<path d="M36 285 100 285 125 305V375L100 395H36M964 285H900L875 305V375L900 395H964" fill="#263c32" stroke="#a69766" stroke-width="2"/>
<rect x="57" y="302" width="45" height="76" rx="5" fill="#172e2a" stroke="#897c54" stroke-width="1.4"/>
<rect x="898" y="302" width="45" height="76" rx="5" fill="#172e2a" stroke="#897c54" stroke-width="1.4"/>
''']
# five causeways and lane sigils, symmetrically engraved from both shores.
for i,x in enumerate([165,332.5,500,667.5,835]):
    parts.append(f'''<path d="M{x-67} 35 H{x+67} V272 Q{x+67} 301 {x+44} 310 V370 Q{x+67} 379 {x+67} 408 V615 H{x-67} V408 Q{x-67} 379 {x-44} 370 V310 Q{x-67} 301 {x-67} 272Z" fill="url(#path)" stroke="#9ea978" stroke-opacity=".32" stroke-width="1.25"/>
<path d="M{x-75} 55V256L{x-57} 285 M{x+75} 55V256L{x+57} 285 M{x-75} 625V428L{x-57} 395 M{x+75} 625V428L{x+57} 395" stroke="#b9b383" opacity=".33" fill="none"/>
<path d="M{x-62} 37H{x+62}l-12 10H{x-50}Z M{x-62} 613H{x+62}l-12-10H{x-50}Z" fill="#9f9463" opacity=".7"/>
<path d="M{x} 306l12 23-12 24-12-24Z" stroke="#b3b37c" fill="#1b443a" stroke-width="1" opacity=".8"/>''')
# storm canal
parts += ['''<path d="M34 311H103l23-8h748l23 8H966V365H897l-23 8H126l-23-8H34Z" fill="#131f20" opacity=".92" stroke="#9d8c5b" stroke-width="2"/>
<path d="M48 320H120l19-7h722l19 7h72v36h-72l-19 7H139l-19-7H48Z" fill="url(#canal)" stroke="#667f68" stroke-width="1.4"/>
<path d="M42 327H958V353H42Z" fill="url(#waves)"/>
<path d="M50 318H950M50 358H950" stroke="#a39565" stroke-width=".8" opacity=".55"/>
''']
for x in [165,332.5,500,667.5,835]:
    parts.append(f'<path d="M{x-23} 340l11-14h24l11 14-11 14h-24Z" fill="#203b32" stroke="#d3b985" stroke-opacity=".45"/><path d="M{x} 332l6 8-6 8-6-8Z" fill="#baaa73" opacity=".75"/>')
# Four realm insignia on side quay anchors, hand-lettered style line art.
gates=[(64,190,'moon','#cba9cd'),(64,498,'wild','#b4cc87'),(936,190,'sun','#e3ad5f'),(936,498,'gear','#9ecbd0')]
for x,y,kind,c in gates:
    parts.append(f'<g transform="translate({x} {y})"><path d="M-25 24V-7Q-25-33 0-42Q25-33 25-7V24Z" fill="#182b28" stroke="#8e805a" stroke-width="2"/><path d="M-20 20V-6Q-20-26 0-34Q20-26 20-6V20Z" fill="#29443a" stroke="{c}" stroke-opacity=".72" stroke-width="1.4"/><path d="M-30 24H30v5h-60Z M-26 30H26v5h-52Z" fill="#a39665" stroke="#493e2e"/>')
    if kind=='moon':
      parts.append(f'<path d="M7-24A17 17 0 1 0 14 5 14 14 0 0 1 7-24Z" fill="{c}"/><path d="M-10 10q10-9 20 0M-5 15q5-4 10 0" fill="none" stroke="{c}"/>')
    elif kind=='wild':
      parts.append(f'<path d="M0 15V-20m0 7q-18-1-20-12 15-1 20 12m0 6q16-1 20-12-16-3-20 12m0 8q-15 1-15-9 13-2 15 9m0 3q16-2 16-9-13-2-16 9" fill="none" stroke="{c}" stroke-linecap="round" stroke-width="2.4"/>')
    elif kind=='sun':
      parts.append(f'<circle cy="-5" r="11" fill="{c}"/><path d="M0-32v10M0 12v10M-27-5h10M17-5h10M-19-24l7 7M19-24l-7 7M-19 14l7-7M19 14l-7-7" stroke="{c}" stroke-width="2.5" stroke-linecap="round"/>')
    else:
      rects=''.join(f'<rect x="-3.5" y="-25" width="7" height="11" rx="1" transform="rotate({deg})"/>' for deg in range(0,360,45))
      parts.append(f'<g transform="translate(0 -5)" fill="{c}">{rects}<circle r="17"/><circle r="8" fill="#1b4039"/></g>')
    parts.append('</g>')
# side rail diagonal decoration and inlaid steps
for x in (50,950):
  for y in (110,260,419,575):
    parts.append(f'<path d="M{x-10} {y}l10-8 10 8-10 8Z" fill="#1c302d" stroke="#a29466" stroke-width="1"/>')
parts.append('<path d="M107 28H893M107 627H893" stroke="#a59562" stroke-width="1.5" stroke-dasharray="2 6" opacity=".8"/>')
parts.append('</svg>')
out.write_text(''.join(parts))
