// Flat decorative drawings on a 200 x 200 box. No logos, brands or real faces.
// Classes: "paper" is the second fill, "line" draws without fill, "solid" is ink.
const ART: Record<string, React.ReactNode> = {
  generic: (
    <>
      <circle cx="100" cy="100" r="62" />
      <circle cx="100" cy="100" r="26" className="paper" />
      <path d="M100 12v26M100 162v26M12 100h26M162 100h26" />
    </>
  ),
  network: (
    <>
      <path className="line" d="M45 55L155 45L110 150ZM45 55L50 150L110 150M155 45L170 125L110 150" />
      <circle cx="45" cy="55" r="24" />
      <circle cx="155" cy="45" r="20" className="paper" />
      <circle cx="110" cy="150" r="30" />
      <circle cx="50" cy="150" r="14" className="paper" />
      <circle cx="170" cy="125" r="16" />
    </>
  ),
  phone: (
    <>
      <rect x="55" y="12" width="90" height="176" rx="18" />
      <rect x="67" y="34" width="66" height="122" rx="6" className="paper" />
      <path d="M88 23h24" />
      <circle cx="100" cy="172" r="7" className="solid" />
    </>
  ),
  coin: (
    <>
      <circle cx="100" cy="100" r="82" className="paper" />
      <circle cx="100" cy="100" r="60" />
      <path className="line" d="M82 65v70M82 65h28a17 17 0 010 35H82h32a17 17 0 010 35H82M94 50v15M94 135v15" />
    </>
  ),
  id: (
    <>
      <rect x="16" y="44" width="168" height="112" rx="14" />
      <circle cx="62" cy="86" r="18" className="paper" />
      <path className="paper" d="M34 138c4-34 52-34 56 0z" />
      <path d="M108 76h56M108 100h56M108 124h34" />
    </>
  ),
  cell: (
    <>
      <rect x="18" y="52" width="164" height="96" rx="48" />
      <path className="line" d="M52 100c14-28 28 28 44 0s30 28 44 0" />
      <circle cx="152" cy="82" r="8" className="paper" />
      <circle cx="60" cy="128" r="6" className="paper" />
      <path d="M40 40l12 18M160 160l-12-18M100 24v24" />
    </>
  ),
  voice: (
    <>
      <rect x="72" y="22" width="56" height="102" rx="28" />
      <path className="line" d="M48 96a52 52 0 00104 0M100 148v28M70 178h60" />
      <path d="M86 52h28M86 72h28M86 92h28" />
    </>
  ),
  dna: (
    <>
      <path className="line" d="M62 14c0 55 76 50 76 86s-76 31-76 86M138 14c0 55-76 50-76 86s76 31 76 86" />
      <path d="M70 40h60M82 72h36M82 128h36M70 160h60" />
    </>
  ),
  burger: (
    <>
      <path className="paper" d="M28 86c0-70 144-70 144 0z" />
      <rect x="22" y="98" width="156" height="28" rx="14" />
      <path className="paper" d="M30 140h140v8c0 36-140 36-140 0z" />
      <path d="M70 55h2M102 45h2M132 60h2" />
    </>
  ),
  faces: (
    <>
      <rect x="20" y="30" width="110" height="130" rx="12" />
      <rect x="70" y="50" width="110" height="130" rx="12" className="paper" />
      <path d="M104 96h2M146 96h2" />
      <path className="line" d="M104 132q22 20 44 0" />
    </>
  ),
  rocket: (
    <>
      <path d="M100 12c40 36 40 96 24 134H76C60 108 60 48 100 12z" />
      <circle cx="100" cy="74" r="17" className="paper" />
      <path className="paper" d="M76 110l-30 46 32-8zM124 110l30 46-32-8z" />
      <path className="line" d="M86 162v18M100 162v28M114 162v18" />
    </>
  ),
  board: (
    <>
      <rect x="20" y="20" width="160" height="160" rx="10" />
      <path d="M60 22v156M100 22v156M140 22v156M22 60h156M22 100h156M22 140h156" />
      <circle cx="60" cy="60" r="16" className="solid" />
      <circle cx="100" cy="100" r="16" className="paper" />
      <circle cx="140" cy="100" r="16" className="solid" />
      <circle cx="100" cy="140" r="16" className="paper" />
    </>
  ),
  words: (
    <>
      <path d="M22 34h120v80H70l-30 26v-26H22z" />
      <path className="paper" d="M92 92h88v62h-18v22l-24-22H92z" />
      <path d="M42 60h76M42 86h40M108 112h54M108 134h36" />
    </>
  ),
  car: (
    <>
      <path d="M22 132v-28l22-6 22-38h66l28 38 20 8v26z" />
      <path className="paper" d="M74 72h22v28H56zM108 72h20l20 28h-40z" />
      <circle cx="62" cy="136" r="20" className="solid" />
      <circle cx="142" cy="136" r="20" className="solid" />
      <path className="line" d="M82 36a26 26 0 0136 0M66 20a48 48 0 0168 0" />
    </>
  ),
  qubit: (
    <>
      <circle cx="100" cy="100" r="76" />
      <ellipse className="line" cx="100" cy="100" rx="76" ry="26" />
      <path d="M100 100l40-48" />
      <circle cx="140" cy="52" r="14" className="paper" />
      <circle cx="100" cy="100" r="9" className="solid" />
    </>
  ),
  shot: (
    <g transform="rotate(45 100 100)">
      <rect x="78" y="48" width="44" height="100" rx="8" />
      <path d="M100 148v42M100 48V20M80 18h40M66 48h68M122 76h-18M122 100h-18M122 124h-18" />
    </g>
  ),
  protein: (
    <>
      <path className="line" d="M30 150C10 90 80 120 70 70S110 10 130 55s-60 55-20 90 80-5 60-55" />
      <circle cx="30" cy="150" r="17" />
      <circle cx="70" cy="70" r="15" className="paper" />
      <circle cx="130" cy="55" r="19" />
      <circle cx="110" cy="145" r="15" className="paper" />
      <circle cx="170" cy="90" r="17" />
    </>
  ),
  atom: (
    <>
      <ellipse className="line" cx="100" cy="100" rx="86" ry="32" />
      <ellipse className="line" cx="100" cy="100" rx="86" ry="32" transform="rotate(60 100 100)" />
      <ellipse className="line" cx="100" cy="100" rx="86" ry="32" transform="rotate(120 100 100)" />
      <circle cx="100" cy="100" r="22" className="paper" />
    </>
  ),
  blood: (
    <>
      <path d="M100 16c34 46 60 80 60 108a60 60 0 01-120 0c0-28 26-62 60-108z" />
      <path className="paper" d="M88 96h24v18h18v24h-18v18H88v-18H70v-24h18z" />
    </>
  ),
  battery: (
    <>
      <rect x="45" y="44" width="110" height="144" rx="16" />
      <rect x="78" y="22" width="44" height="22" rx="6" />
      <path className="paper" d="M108 62l-36 56h26l-8 48 40-62h-28z" />
    </>
  ),
  robot: (
    <>
      <rect x="40" y="52" width="120" height="94" rx="26" />
      <circle cx="76" cy="94" r="13" className="paper" />
      <circle cx="124" cy="94" r="13" className="paper" />
      <path className="line" d="M76 122q24 18 48 0M100 52V28M62 146v36M138 146v36" />
      <circle cx="100" cy="24" r="11" className="solid" />
    </>
  ),
  drop: (
    <>
      <path d="M100 18c36 48 62 82 62 110a62 62 0 01-124 0c0-28 26-62 62-110z" />
      <path className="line" d="M72 132q4 28 30 32" />
      <circle cx="36" cy="52" r="10" className="paper" />
      <circle cx="166" cy="60" r="14" className="paper" />
    </>
  ),
  wave: (
    <>
      <path className="line" d="M100 150V60M100 110L66 78M100 96l34-32M66 78V48M134 64V36" />
      <circle cx="100" cy="52" r="14" className="paper" />
      <circle cx="66" cy="42" r="12" />
      <circle cx="134" cy="32" r="12" />
      <path className="line" d="M14 160q22-22 43 0t43 0 43 0 43 0M30 186q18-16 35 0t35 0 35 0 35 0" />
    </>
  ),
  clock: (
    <>
      <circle cx="100" cy="106" r="76" />
      <path className="line" d="M100 62v46l32 20M40 40L64 22M160 40l-24-18" />
      <circle cx="100" cy="106" r="9" className="solid" />
    </>
  ),
  watch: (
    <>
      <path className="paper" d="M70 54l8-40h44l8 40zM70 146l8 40h44l8-40z" />
      <rect x="48" y="52" width="104" height="96" rx="28" />
      <path className="line" d="M60 102h22l10-24 18 46 10-22h20" />
    </>
  ),
  sun: (
    <>
      <circle cx="100" cy="84" r="38" className="paper" />
      <path d="M100 14v20M100 134v14M30 84h20M150 84h20M50 34l14 14M150 34l-14 14M50 134l14-14M150 134l-14-14" />
      <path className="line" d="M20 170q40-20 80 0t80 0" />
    </>
  ),
  tower: (
    <>
      <path d="M58 186V40l42-26 42 26v146z" />
      <path className="paper" d="M74 58h52v22H74zM74 100h52v22H74zM74 142h52v22H74z" />
      <path className="line" d="M22 186h156M34 70c14-8 14 8 24 0M142 108c14-8 14 8 24 0" />
    </>
  ),
  whale: (
    <>
      <path d="M22 112c0-62 112-62 138 0l26-32v62l-26-14c-34 52-138 46-138-16z" />
      <circle cx="58" cy="100" r="7" className="solid" />
      <path className="line" d="M28 128q30 18 62 2M70 58c-2-20-18-22-26-12M70 58c2-24 22-28 32-14" />
    </>
  ),
  city: (
    <>
      <path d="M20 176V92h44v84M64 176V40h60v136M124 176V76h56v100" />
      <path className="paper" d="M78 58h32v20H78zM78 96h32v20H78zM138 94h28v18h-28zM32 108h20v18H32z" />
      <path className="line" d="M12 178h176" />
    </>
  ),
  hourglass: (
    <>
      <path d="M52 24h96c0 44-34 54-34 76s34 32 34 76H52c0-44 34-54 34-76S52 68 52 24z" />
      <path className="paper" d="M70 164c4-24 56-24 60 0z" />
      <path d="M40 24h120M40 176h120" />
    </>
  ),
  pod: (
    <>
      <ellipse cx="100" cy="96" rx="62" ry="76" />
      <circle cx="106" cy="76" r="24" className="paper" />
      <path className="paper" d="M82 106c-22 30 16 60 46 28 8-22-14-40-46-28z" />
      <path className="line" d="M100 172v18M70 190h60" />
    </>
  ),
  cloud: (
    <>
      <path d="M52 130a34 34 0 010-68c8-44 82-44 90-4a36 36 0 012 72z" />
      <path className="line" d="M66 148l-10 26M102 148l-10 26M138 148l-10 26" />
    </>
  ),
  goggles: (
    <>
      <rect x="18" y="62" width="164" height="76" rx="34" />
      <circle cx="64" cy="100" r="20" className="paper" />
      <circle cx="136" cy="100" r="20" className="paper" />
      <path className="line" d="M18 100H6M182 100h12M60 40q40-24 80 0M72 168q28 16 56 0" />
    </>
  ),
  ballot: (
    <>
      <path d="M30 96h140v86H30z" />
      <path className="paper" d="M68 22h64v78H68z" />
      <path className="line" d="M82 60l14 14 24-30M56 100h88" />
    </>
  ),
  raft: (
    <>
      <path d="M44 118V72l30-26 30 26v46M114 118V86l22-20 22 20v32" />
      <rect x="22" y="118" width="156" height="30" rx="15" className="paper" />
      <path className="line" d="M12 170q22-18 44 0t44 0 44 0 44 0" />
    </>
  ),
  globe: (
    <>
      <circle cx="100" cy="100" r="72" />
      <path className="line" d="M28 100h144M100 28c36 36 36 108 0 144M100 28c-36 36-36 108 0 144" />
      <circle cx="62" cy="62" r="13" className="paper" />
      <circle cx="144" cy="124" r="17" className="paper" />
    </>
  ),
  pill: (
    <>
      <g transform="rotate(-40 100 100)">
        <rect x="22" y="68" width="156" height="64" rx="32" />
        <path className="paper" d="M100 68h46a32 32 0 010 64h-46z" />
      </g>
      <circle cx="48" cy="46" r="14" className="paper" />
      <circle cx="156" cy="160" r="18" />
    </>
  ),
  brain: (
    <>
      <path d="M100 40c-20-26-60-10-52 18-30 6-32 48-6 56-12 32 30 56 58 32 28 24 70 0 58-32 26-8 24-50-6-56 8-28-32-44-52-18z" />
      <path className="line" d="M100 40v106M68 80q16-6 24 8M132 80q-16-6-24 8M66 118q18 8 28-6" />
      <rect x="88" y="150" width="24" height="24" rx="5" className="paper" />
      <path d="M100 174v18" />
    </>
  ),
  kidney: (
    <>
      <path d="M118 22c42 0 62 36 62 78s-24 78-62 78c-34 0-44-26-30-46 10-16 10-46 0-62-14-22-4-48 30-48z" />
      <path className="line" d="M90 92c-30 0-48 20-52 92M92 112c-18 4-26 20-28 72" />
      <circle cx="136" cy="70" r="14" className="paper" />
    </>
  ),
  moon: (
    <>
      <circle cx="94" cy="108" r="68" className="paper" />
      <circle cx="72" cy="88" r="14" />
      <circle cx="112" cy="128" r="21" />
      <circle cx="116" cy="76" r="8" />
      <path className="line" d="M14 150C40 40 130 0 184 44" />
      <circle cx="184" cy="44" r="12" className="solid" />
    </>
  ),
}

export const ARTWORK_KEYS = Object.keys(ART)

export function Artwork({ art }: { art: string }) {
  const key = Object.hasOwn(ART, art) ? art : 'generic'
  return (
    <svg className="art" data-art={key} viewBox="0 0 200 200" aria-hidden="true">
      {ART[key]}
    </svg>
  )
}
