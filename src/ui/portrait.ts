// The field journal's ink-and-wash study of the traveller in player.ts.
// Separate washes keep a clean silhouette even at phone sizes.
export function portrait(){
  return `<svg xmlns="http://www.w3.org/2000/svg" class="traveller-plate" viewBox="0 0 200 300" role="img" aria-label="The woodsman in his rust waistcoat, with satchel and axe">
  <defs>
    <pattern id="tr-engrave" width="3.2" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
      <path d="M.7 0v5" stroke="#38271e" stroke-width=".85" opacity=".62"/>
    </pattern>
    <pattern id="tr-light" width="3" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
      <path d="M1 0v5" stroke="#ffe7ac" stroke-width=".68" opacity=".44"/>
    </pattern>
    <linearGradient id="tr-wool" x2=".88" y2=".58">
      <stop stop-color="#d8924c"/><stop offset=".48" stop-color="#c26435"/><stop offset="1" stop-color="#92442a"/>
    </linearGradient>
    <linearGradient id="tr-trouser" x2="1" y2=".15">
      <stop stop-color="#6c7062"/><stop offset=".32" stop-color="#51544d"/><stop offset=".83" stop-color="#353c3b"/><stop offset="1" stop-color="#54483a"/>
    </linearGradient>
    <linearGradient id="tr-linen" x2=".77" y2=".67">
      <stop stop-color="#fff1cb"/><stop offset=".73" stop-color="#efdbb3"/><stop offset="1" stop-color="#cfad82"/>
    </linearGradient>
  </defs>
  <g fill="none" stroke="#37241c" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    <g stroke-width=".81" opacity=".72">
      <path fill="#8b724d" stroke="none" opacity=".49" d="m8 275 18-5 37 2 35-7 32 1 41-5-13 6 28 3-13 2 11 4-71 1-14 5-74 1 10-6Z"/>
      <path fill="url(#tr-engrave)" stroke="none" d="m9 274 35-6 37 1 67-6 36 2-42 7 45 5-87 1-12 5-37-4-26 2 8-5Z"/>
      <path d="m9 276 27-1m-16 4 32-1m3 5 46-1m-9-4 12-1 47-1m-20-5 30-1m6 1 21-2m-32 9h9m-54 2 17-1m-51 7h-9M32 272l-3-8-4-3m4 10-8-6-4-1m148 2 5-14m-2 14q6-12 14-13m-10 12 8-5m-75 10-3-12m1 7-5-5m8 6 4-10m55 5-3-8"/>
    </g>
    <!-- Breeches and high boots -->
    <path fill="url(#tr-trouser)" d="M72 135q-4 14-3 31l-4 24-3 5 2 6-2 5 3 11 23 4 6-18 2-14 8-24 4 24-1 5 4 11 4 16 25-5-3-19 1-7-2-8 1-24-10-26Z"/>
    <path fill="#30261f" stroke="none" opacity=".58" d="m71 142-1 19 10-7-4 10 10-6 4 13-14 28 7 6-16-2 19 11-20-4 21 8 8-29 9-24 8 34 21-12-10 4 12-30-3 33-15 9 21-7-6-50Z"/>
    <path fill="url(#tr-light)" stroke="none" d="M70 156l7-6 5 24-10 16-4 18-4-10 4-7Zm38 10 15-12-6 35-8 4Z"/>
    <path stroke-width=".97" d="m69 193 5-19m-8 22 11 3m-8 3 8 1m6-46 12 3 4 6m6-2-3-6-7-4m33 22 1 9-11 5m-10 4 12 4 12-6m3 6-11 3m-23-30-7 23-1 9"/>
    <path fill="#533426" d="M65 213q4 19 3 34l-1 8c-6 6-18 8-19 16l1 6q17 5 33-1l1-3 8-2-1-13-2-7 1-34Zm49 1 11 33-2 5q-1 5-8 9c-4 3-4 9 0 10l21 1 13-4 1-7-2-10-4-5-5-35Z"/>
    <path fill="#30231f" stroke="none" d="M66 220q6 6 14 5l-2 19-6 4 7 1-2 6 4 9-3 6-30 2 2 5 31-1 2-3 8-2-2-20 1-29Zm51-3 13 10 6 16-7 5h9l4 7-8 6 4 2-7 4h-18l2 4 23 1 12-4-3-19-3-4-6-32Z"/>
    <path fill="#935635" d="M60 207q11 6 30 5l-1 12q-16 2-26-5Zm50 0q15 1 30-5l2 12q-13 6-28 5ZM66 249l22 2 1 5-23-3Zm57-1 21-5 2 5-22 5Z"/>
    <path fill="url(#tr-light)" stroke="none" d="M64 211l9 2 5 9-12-3Zm4 13 5 2 2 15-5 5Zm55-3h7l5 22-6 2Zm-71 44 14-7 5 7-10-2-11 7Zm63 1 12-11 5 6Z"/>
    <path d="M49 273q18 4 29-1l6-4 6-1m23 0q15 4 24 0l12-4m-83-8 8 4 7 1m43-6 7-1 8 4m-68-11 8-2m58-5-9 1" stroke-width="1.05"/>
    <path stroke="#e6b879" stroke-width="1.25" d="m61 211 13 4m40-5 10 1m-3 5 9-1m-61 35 4 1m52-1 5-1m-74 18 9-4m54 1 5-4"/>
    <path stroke-width=".72" stroke="#2e2119" opacity=".74" d="m82 173-8 19m13-20-6 15m3-5-6 12m1 3 5 2m-4 1 8 3m19-42 6 4m-5-1 6 4m-5-1 6 4m6 31 6-4m2 5 7-5m-4 5 4-2m-59 31 3 4m-4-2 4 5m-4-3 4 5m47-8 8 6m-8-3 6 5m-6-2 5 4M55 271l16 1m-13-3 12 1m-3-2 5 1m47-4 8-1m-6-1 5-1"/>
    <!-- Far arm and rolled linen -->
    <path fill="url(#tr-linen)" d="M77 73q-17 3-18 12l-4 17-6 8 1 4-4 6-1 9q5 9 16 10l6-9 1-6 4-6 4-12 9-12Z"/>
    <path fill="url(#tr-engrave)" stroke="none" d="m70 83-5 19-6 9-7 2 8 3-5 6 3 5 9-4 12-17-6 25-15 6-4-13-6-5 6-3Z"/>
    <path stroke-width=".95" d="m56 109 8 4m-11 1 5 4m-10 0 14 8m-17-3q7 9 18 10m5-39-6 10"/>
    <!-- Wool waistcoat, collar and baldric -->
    <path fill="url(#tr-wool)" d="M70 76q3-6 18-10l25-4 29 14-2 26-13 21 1 11 6 13-26 4-18-1-2-4-3 4-17-3 6-19-5-21-1-19Z"/>
    <path fill="#753321" stroke="none" d="m72 79 10 22 8 10-7-17 30-12 5-11-19-5Zm1 30 10 12 4 5-13 2Zm58-24-15 29-15 2 14 4-19 5 25 18 12 2-7-22Z"/>
    <path fill="url(#tr-engrave)" stroke="none" d="M68 90l12 7 6 9-6-3-9 2Zm54 13 9-17 4 23-11 24 5 14-32 2 8-11-13-10 26-6-10-3Z"/>
    <path stroke="#efac58" stroke-width="2.1" d="m70 145 13 2 5-9 1-33-12-33m35-4-23 37m2 37 1 5 21 1"/>
    <path fill="#f7ddab" d="m78 70 7 22 5 11 18-20 4-17-24-5Z"/>
    <path fill="url(#tr-linen)" d="m80 63-6 8 2 20 9-14Zm29-3 9 8-6 25-13-13Z"/>
    <path fill="#ac4124" d="m79 58 23-10 10 12-1 9-14 12 8 12-9 6-7-15-4-1-3-10Z"/>
    <path stroke="#f39144" stroke-width="2" d="M110 65 95 77m-2 6 6 10"/>
    <g fill="#edb05e" stroke-width=".9">
      <circle cx="94" cy="111" r="2.4"/><circle cx="94" cy="121" r="2.4"/><circle cx="95" cy="140" r="2.1"/>
    </g>
    <path fill="#5e3726" d="M72 124q26 7 56-3l3 11q-30 11-60 3Z"/>
    <path stroke="#f3c079" d="m75 133 9 1m13 1 7-1" stroke-width=".7" stroke-dasharray="1.3 2"/>
    <path stroke="#efb966" d="M82 128l12 1v7H82Zm7 4h6" stroke-width="2.4"/>
    <path fill="#583323" d="M67 76q2-6 10-7l60 64-1 12Z"/>
    <path stroke="#c48750" d="m71 76 59 60" stroke-width=".85"/>
    <path stroke="#efc180" stroke-width="1.2" stroke-dasharray=".7 2.8" d="m78 75 51 55"/>
    <path fill="#dfaa61" stroke-width="1.1" d="m83 91 8-8 5 5-9 8Z"/>
    <path stroke="#764428" d="m86 91 6-6" stroke-width="1.4"/>
    <path stroke-width=".65" stroke="#4d271e" opacity=".85" d="m81 120 6 4m-6-7 6 4m-4-6 4 3m15 1 9 4m-10-6 11 5m-14 16 6 4m-3-5 10 6m-6-6 9 5m-4-6 5 3m3-46 3-8m-5 11 4-13m-7 15 3-8m-3 5-1 4"/>
    <!-- Head, tied hair and beard -->
    <path fill="#48281d" d="M110 34q16-10 22 0l-1 11q11 4 12 15l6 10-7-2 2 4q-20-2-23-25Z"/>
    <path stroke="#925634" d="m126 50 4 10 8 7m-5-15 8 12"/>
    <path fill="#ba7942" d="m120 45 10-6 3 6-12 4Z"/>
    <path fill="#d69063" d="M73 30q-4 11-2 18l-2 5 3 4q1 14 13 15l18-6 9-11 6-21-24-14Z"/>
    <path fill="#f0b383" stroke="none" d="M76 31l21 5-12 5 1 5-8 3-2 4 7 1-3 8-8-7-1-10Z"/>
    <path fill="#a65b3b" stroke="none" d="m89 35 10 6-8 2 7 4-5 2 4 10 14-3-6-25Z"/>
    <path fill="#553024" d="M71 52q6 9 12 7 15 1 22-16l3 12q-1 10-6 11l-16 8-8-1-6-6Z"/>
    <path stroke="#2d1d17" d="m73 39 5-1 2 1m6-1 5-1 7 2" stroke-width="2.8"/>
    <path stroke-width="1" d="m80 44-3 7 4 1 3-1m2-5 5 1m-19-1 3 1m1 10 7 .3 4-1.2m-10 6 6 1"/>
    <path fill="#281f1a" stroke="none" d="M73 42q6-1 3 5-4 1-3-5Zm14 0q6-2 4 5-5 2-4-5Z"/>
    <path stroke="#a36942" stroke-width=".8" d="m74 61 2 5m3 0 2 4m2-5 1 5m4-5-1 5m6-9-1 7m7-10-2 6m7-9-2 5"/>
    <path fill="#49271d" d="M69 38q-8-12 2-18l-3-1q8-6 16-6l9-3 14 2 5-2-1 3q12 3 15 13l-2-1q6 11-1 20l1 5-7 4-5 6-4-9-5 5-3-21-19-6-6 4 1-3Z"/>
    <path fill="#83462c" stroke="none" d="m71 32 4-8 14-7 15-2-12 6 12-2-10 5 7 5-17-3-8 1Zm36 1 10-3 3 4-2 7-4-6Z"/>
    <path stroke="#ad6b41" stroke-width=".95" d="M68 29q8-11 27-14M79 28q9-7 20-7M84 26q9-5 20-3m-35 0 5-4m31-3 7 2m-5 11 8-1 6 5m-6 12 6-4"/>
    <path stroke-width="1.15" d="M72 36q7-14 25-15m-10 4 16 5m-5-7 10 4 6-3m-13 10 2-8m4 5 7-1 4 5m-41-11 16-6"/>
    <path fill="#da9263" d="M107 45q4-7 8-2t-3 11l-4 1"/>
    <path d="m109 47 3-2-1 5" stroke-width="1.1"/>
    <!-- Satchel, sleeve and hand resting by the flap -->
    <path fill="#5f3927" d="M128 129l22-3q9-1 12 5l5 33-4 5-33 6-9-3-5-31Z"/>
    <path fill="#874a2c" d="m120 136 33-6 8 38-35 6Z"/>
    <path fill="#aa6336" d="m116 133 36-6 5 15-2 7-11 5-22-2Z"/>
    <path stroke="#f1bb6c" stroke-dasharray="1 2.5" stroke-width=".92" d="m121 136 4 13 19 2 10-5-3-12m-24 23 2 13 27-5"/>
    <path fill="#56321f" d="m134 131 8-1 6 32-7 3Z"/>
    <path fill="#e7aa54" d="m136 149 12-3 1 8-11 3Z"/>
    <path stroke-width=".95" d="m139 151 7-1m-3-1 1 4m10-16 6-4 5 30-4 1"/>
    <path fill="url(#tr-linen)" d="M128 73q12-4 17 6l7 16 1 12 3 4-2 6 1 9-7 6-16-2-5-5 1-7-3-5 2-9-4-6 1-10-2 4q-2-11 6-19Z"/>
    <path fill="#c5a277" stroke="none" d="m145 86 5 13-2 8 5 5-4 8 5-2-2 7-5 4-14-2 7-6-9-6 14 1-9-4 11-4-13-2 12-9Z"/>
    <path fill="url(#tr-engrave)" stroke="none" d="M146 81l6 17 1 9 3 4-2 6 1 9-7 6-15-3 18-6-11-3 9-5-8-4 7-2-1-5Z"/>
    <path stroke-width="1.1" d="M127 88q-2 10 5 16m-5 0 13 1m11 2-12 5m-9-5 3 5m-6 5q13 5 27-1m-26 7 4 3 18-3m-15-42 5 7"/>
    <path fill="#d58d5e" d="M131 129q-4 7-5 18l-5 6-1 10q2 4 5-2l-1 7 5 5q9 0 11-7l1-11-1-6 8-17Z"/>
    <path fill="#a95f3e" stroke="none" d="M144 132l-9 19 3 4-5 12-6-6-2 6 5 5 8-2 3-13-2-7 9-17Z"/>
    <path fill="#5c3426" d="m126 144 15 4-1 6-16-4Z"/>
    <path stroke-width="1.05" d="m124 164 4-7m1 13 1-6m3 6 1-6m-2-27-2 5"/>
    <path stroke-width=".66" stroke="#5b3423" d="m125 94 4 6m-4-10 5 8m-1-5 4 5m0 24 5 1m-8-7 8 1m-9-4 7 2m-6-5 5 3m19 42 3 4m-4-1 4 4m-6-2 4 3m-5-1 4 3"/>
    <!-- Grounded axe and the hand at the end of the haft -->
    <path fill="#ae6a3a" d="m27 254 4-52 5-62-2-7 12-1-1 38q-6 18-7 37l-2 50Z"/>
    <path stroke="#efbd73" d="m38 161-3 36-4 45" stroke-width="2.1"/>
    <path stroke-width=".9" d="m42 156-3 26-5 43 1 25m-2-12-2 14"/>
    <path fill="#494e4a" d="m11 248 15-5 17 4 10-1 1 14-14 1q-12 2-21 14l-7-10Z"/>
    <path fill="#a6a590" d="m11 248 8-2q3 15 7 21l-7 8-7-10Z"/>
    <path fill="#272a28" stroke="none" d="m21 248 14 6 17 1 1 4-18 2-8 4Z"/>
    <path stroke="#e4d8b0" stroke-width="1" d="m13 250 2 13 5 9m2-23 12 1m10-1 7-1"/>
    <path stroke-width="1.2" d="m41 249 1 8m-4-7-1 10m-7-4-6 6"/>
    <path fill="#d4895a" d="m47 131 11 7-11 12-1 8-6 4-7-1-3-5 1-11q3-5 9-6Z"/>
    <path fill="#653a24" d="m44 132 11 10 6-6-13-10Z"/>
    <path fill="#985638" stroke="none" d="m46 142-5 5-2 7-7-1-1 4 5 4 9-2 1-9 7-6Z"/>
    <path stroke-width="1.1" d="m32 146 6 1m-7 3 8 1m-8 3 7 1m5-11-4 6q0 5 5 3"/>
    <path stroke="#efb174" stroke-width=".97" d="m45 130 5 5m-16 9 4-2"/>
    <!-- Broken ink silhouette -->
    <path opacity=".34" stroke-width=".63" d="m68 14-5 5-3 8m58-15q9 7 11 14m-1 5 5 2 2 6m-1 4 7 6 7 10m-90 24-7 20-6 10m-5 9 1 6m107-49 6 15m2 14 3 5-1 9m10 23 2 15m-5 13-15 3m-87-19-6 37m-1 12 4 14m-29-54-3 26m-4 38-1 8m123-22-1 7 5 20m3 11 1 10"/>
  </g></svg>`
}
