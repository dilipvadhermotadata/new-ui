<template>
  <!-- Default support-portal hero: "Dark Network" animated node graph.
       Decorative only; sits behind the welcome message + search.
       Light mode → monochrome (near-black); dark mode → navy blend. -->
  <div class="default-banner" aria-hidden="true">
    <!-- Shared icon symbols (referenced by both light + dark graphs) -->
    <svg class="default-banner__symbols" width="0" height="0" focusable="false">
      <defs>
        <symbol id="dbPerson" viewBox="0 0 20 20">
          <circle cx="10" cy="7.2" r="3.6" fill="currentColor" />
          <path d="M2.5 18.5c0-4.142 3.358-7.5 7.5-7.5s7.5 3.358 7.5 7.5" fill="currentColor" />
        </symbol>
        <symbol id="dbIncident" viewBox="0 0 20 20">
          <polygon
            points="11,1.5 3.5,11.5 9.8,11.5 9,18.5 16.5,8.5 10.2,8.5"
            fill="currentColor"
            stroke-linejoin="round"
          />
        </symbol>
        <symbol id="dbCheck" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="8.2" stroke="currentColor" stroke-width="1.4" fill="none" />
          <polyline
            points="6,10 9,13 14,7"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
            fill="none"
          />
        </symbol>
        <symbol id="dbChat" viewBox="0 0 20 20">
          <path
            d="M17.5 3H2.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1h2v3.2l3.2-3.2H17.5a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1z"
            stroke="currentColor"
            stroke-width="1.35"
            fill="none"
            stroke-linejoin="round"
          />
          <line x1="5.5" y1="8" x2="14.5" y2="8" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          <line x1="5.5" y1="11" x2="11" y2="11" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
        </symbol>
        <symbol id="dbGear" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="2.8" stroke="currentColor" stroke-width="1.35" fill="none" />
          <path
            d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.8 4.8l1.27 1.27M13.93 13.93l1.27 1.27M4.8 15.2l1.27-1.27M13.93 6.07l1.27-1.27"
            stroke="currentColor"
            stroke-width="1.35"
            stroke-linecap="round"
          />
        </symbol>
        <symbol id="dbTicket" viewBox="0 0 20 20">
          <rect x="1.5" y="5.5" width="17" height="9" rx="1.5" stroke="currentColor" stroke-width="1.35" fill="none" />
          <path d="M1.5 10h3M15.5 10h3" stroke="currentColor" stroke-width="1.35" />
          <line x1="7.5" y1="8.5" x2="12.5" y2="8.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
          <line x1="7.5" y1="11.5" x2="11" y2="11.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" />
        </symbol>
        <symbol id="dbService" viewBox="0 0 20 20">
          <rect x="2.5" y="5" width="15" height="12" rx="1.5" stroke="currentColor" stroke-width="1.35" fill="none" />
          <path d="M6.5 5V4a3.5 3.5 0 0 1 7 0v1" stroke="currentColor" stroke-width="1.35" fill="none" />
          <line x1="7" y1="11" x2="13" y2="11" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" />
        </symbol>
      </defs>
    </svg>

    <!-- ── LIGHT MODE · monochrome (near-black) ── -->
    <svg
      v-if="!isDark"
      class="default-banner__svg"
      viewBox="0 0 1440 300"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="Lbg" x1="0" y1="0" x2="1440" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0c0c0c" />
          <stop offset="50%" stop-color="#121212" />
          <stop offset="100%" stop-color="#090909" />
        </linearGradient>
        <pattern id="Ldots" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <circle cx="0" cy="0" r="0.85" fill="white" />
          <circle cx="60" cy="0" r="0.85" fill="white" />
          <circle cx="0" cy="60" r="0.85" fill="white" />
          <circle cx="60" cy="60" r="0.85" fill="white" />
          <circle cx="30" cy="30" r="0.85" fill="white" />
        </pattern>
        <radialGradient id="Lcg" cx="720" cy="135" r="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="white" stop-opacity="0.055" />
          <stop offset="100%" stop-color="white" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="Lvig" cx="50%" cy="50%" r="65%">
          <stop offset="40%" stop-color="black" stop-opacity="0" />
          <stop offset="100%" stop-color="black" stop-opacity="0.72" />
        </radialGradient>
        <linearGradient id="Lbf" x1="0" y1="255" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#080808" stop-opacity="0" />
          <stop offset="100%" stop-color="#080808" stop-opacity="0.55" />
        </linearGradient>
        <radialGradient id="Lnf" cx="38%" cy="32%" r="62%">
          <stop offset="0%" stop-color="#272727" />
          <stop offset="100%" stop-color="#101010" />
        </radialGradient>
        <radialGradient id="Lcf" cx="38%" cy="32%" r="62%">
          <stop offset="0%" stop-color="#313131" />
          <stop offset="100%" stop-color="#141414" />
        </radialGradient>
        <filter id="Lgf" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="1440" height="300" fill="url(#Lbg)" />
      <!-- artwork layer (dots, lines, nodes, glow) — dimmed for headline legibility -->
      <g class="default-banner__art">
      <rect width="1440" height="300" fill="url(#Ldots)" opacity="0.065" />
      <rect width="1440" height="300" fill="url(#Lcg)" />
      <g stroke="white" fill="none">
        <line x1="160" y1="86.25" x2="295" y2="161.25" stroke-opacity="0.13" stroke-width="1" />
        <line x1="160" y1="86.25" x2="465" y2="66" stroke-opacity="0.11" stroke-width="1" />
        <line x1="295" y1="161.25" x2="465" y2="66" stroke-opacity="0.10" stroke-width="1" />
        <line x1="295" y1="161.25" x2="395" y2="238.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="295" y1="161.25" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="395" y1="238.5" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="465" y1="66" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="465" y1="66" x2="720" y2="116.25" stroke-opacity="0.14" stroke-width="1.1" />
        <line x1="582" y1="189" x2="720" y2="116.25" stroke-opacity="0.14" stroke-width="1.1" />
        <line x1="395" y1="238.5" x2="720" y2="116.25" stroke-opacity="0.07" stroke-width="1" />
        <line x1="720" y1="116.25" x2="845" y2="219" stroke-opacity="0.14" stroke-width="1.1" />
        <line x1="720" y1="116.25" x2="878" y2="57" stroke-opacity="0.14" stroke-width="1.1" />
        <line x1="720" y1="116.25" x2="988" y2="99" stroke-opacity="0.16" stroke-width="1.2" />
        <line x1="845" y1="219" x2="988" y2="99" stroke-opacity="0.10" stroke-width="1" />
        <line x1="845" y1="219" x2="1108" y2="163.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="845" y1="219" x2="1172" y2="250.5" stroke-opacity="0.09" stroke-width="1" />
        <line x1="878" y1="57" x2="988" y2="99" stroke-opacity="0.12" stroke-width="1" />
        <line x1="988" y1="99" x2="1108" y2="163.5" stroke-opacity="0.13" stroke-width="1" />
        <line x1="988" y1="99" x2="1285" y2="79.5" stroke-opacity="0.11" stroke-width="1" />
        <line x1="1108" y1="163.5" x2="1285" y2="79.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="1108" y1="163.5" x2="1172" y2="250.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="1285" y1="79.5" x2="1360" y2="180" stroke-opacity="0.09" stroke-width="1" />
        <line x1="1172" y1="250.5" x2="1360" y2="180" stroke-opacity="0.08" stroke-width="1" />
      </g>
      <g stroke="white" stroke-dasharray="1.5 4" stroke-linecap="round">
        <line x1="160" y1="107.25" x2="160" y2="300" stroke-opacity="0.10" />
        <line x1="465" y1="87" x2="465" y2="300" stroke-opacity="0.10" />
        <line x1="720" y1="141" x2="720" y2="300" stroke-opacity="0.14" />
        <line x1="988" y1="120" x2="988" y2="300" stroke-opacity="0.10" />
        <line x1="1285" y1="100.5" x2="1285" y2="300" stroke-opacity="0.08" />
      </g>
      <circle cx="720" cy="116.25" r="68" fill="white" class="glow-pulse" />
      <g class="n1"><circle cx="160" cy="86.25" r="34" stroke="white" stroke-opacity="0.09" /><circle cx="160" cy="86.25" r="25" fill="url(#Lnf)" stroke="white" stroke-opacity="0.27" /><use href="#dbPerson" x="149" y="75.25" width="22" height="22" color="rgba(255,255,255,0.42)" /></g>
      <g class="n2"><circle cx="295" cy="161.25" r="36" stroke="white" stroke-opacity="0.08" /><circle cx="295" cy="161.25" r="27" fill="url(#Lnf)" stroke="white" stroke-opacity="0.24" /><use href="#dbPerson" x="284" y="150.25" width="22" height="22" color="rgba(255,255,255,0.40)" /></g>
      <g class="n3"><circle cx="465" cy="66" r="37" stroke="white" stroke-opacity="0.10" /><circle cx="465" cy="66" r="28" fill="url(#Lnf)" stroke="white" stroke-opacity="0.29" /><use href="#dbPerson" x="454" y="55" width="22" height="22" color="rgba(255,255,255,0.44)" /></g>
      <g class="n4"><circle cx="582" cy="189" r="31" stroke="white" stroke-opacity="0.09" /><circle cx="582" cy="189" r="23" fill="url(#Lnf)" stroke="white" stroke-opacity="0.27" /><use href="#dbIncident" x="572" y="179" width="20" height="20" color="rgba(255,255,255,0.46)" /></g>
      <g class="n5"><circle cx="395" cy="238.5" r="28" stroke="white" stroke-opacity="0.07" /><circle cx="395" cy="238.5" r="21" fill="url(#Lnf)" stroke="white" stroke-opacity="0.22" /><use href="#dbCheck" x="385" y="228.5" width="20" height="20" color="rgba(255,255,255,0.40)" /></g>
      <g class="n6" filter="url(#Lgf)"><circle cx="720" cy="116.25" r="56" stroke="white" stroke-opacity="0.06" /><circle cx="720" cy="116.25" r="45" stroke="white" stroke-opacity="0.11" /><circle cx="720" cy="116.25" r="34" fill="url(#Lcf)" stroke="white" stroke-opacity="0.52" stroke-width="1.5" /><use href="#dbPerson" x="706" y="102.25" width="28" height="28" color="rgba(255,255,255,0.60)" /></g>
      <g class="n7"><circle cx="845" cy="219" r="31" stroke="white" stroke-opacity="0.08" /><circle cx="845" cy="219" r="23" fill="url(#Lnf)" stroke="white" stroke-opacity="0.26" /><use href="#dbGear" x="835" y="209" width="20" height="20" color="rgba(255,255,255,0.42)" /></g>
      <g class="n8"><circle cx="878" cy="57" r="30" stroke="white" stroke-opacity="0.09" /><circle cx="878" cy="57" r="22" fill="url(#Lnf)" stroke="white" stroke-opacity="0.27" /><use href="#dbChat" x="868" y="47" width="20" height="20" color="rgba(255,255,255,0.44)" /></g>
      <g class="n9"><circle cx="988" cy="99" r="38" stroke="white" stroke-opacity="0.11" /><circle cx="988" cy="99" r="28" fill="url(#Lnf)" stroke="white" stroke-opacity="0.32" /><use href="#dbPerson" x="977" y="88" width="22" height="22" color="rgba(255,255,255,0.46)" /></g>
      <g class="n10"><circle cx="1108" cy="163.5" r="34" stroke="white" stroke-opacity="0.09" /><circle cx="1108" cy="163.5" r="25" fill="url(#Lnf)" stroke="white" stroke-opacity="0.25" /><use href="#dbPerson" x="1097" y="152.5" width="22" height="22" color="rgba(255,255,255,0.40)" /></g>
      <g class="n11"><circle cx="1285" cy="79.5" r="32" stroke="white" stroke-opacity="0.09" /><circle cx="1285" cy="79.5" r="24" fill="url(#Lnf)" stroke="white" stroke-opacity="0.25" /><use href="#dbPerson" x="1274" y="68.5" width="22" height="22" color="rgba(255,255,255,0.40)" /></g>
      <g class="n12"><circle cx="1172" cy="250.5" r="27" stroke="white" stroke-opacity="0.07" /><circle cx="1172" cy="250.5" r="20" fill="url(#Lnf)" stroke="white" stroke-opacity="0.22" /><use href="#dbTicket" x="1162" y="240.5" width="20" height="20" color="rgba(255,255,255,0.36)" /></g>
      <g class="n4"><circle cx="1360" cy="180" r="26" stroke="white" stroke-opacity="0.07" /><circle cx="1360" cy="180" r="19" fill="url(#Lnf)" stroke="white" stroke-opacity="0.20" /><use href="#dbService" x="1350" y="170" width="20" height="20" color="rgba(255,255,255,0.34)" /></g>
      </g>
      <rect width="1440" height="300" fill="url(#Lvig)" />
      <rect y="255" width="1440" height="45" fill="url(#Lbf)" />
    </svg>

    <!-- ── DARK MODE · navy (blends with dark theme) ── -->
    <svg
      v-else
      class="default-banner__svg"
      viewBox="0 0 1440 300"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="Dbg" x1="0" y1="0" x2="1440" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0c1b2f" />
          <stop offset="50%" stop-color="#112844" />
          <stop offset="100%" stop-color="#0a1525" />
        </linearGradient>
        <pattern id="Ddots" x="0" y="0" width="60" height="60" patternUnits="userSpaceOnUse">
          <circle cx="0" cy="0" r="0.85" fill="#cfe0f5" />
          <circle cx="60" cy="0" r="0.85" fill="#cfe0f5" />
          <circle cx="0" cy="60" r="0.85" fill="#cfe0f5" />
          <circle cx="60" cy="60" r="0.85" fill="#cfe0f5" />
          <circle cx="30" cy="30" r="0.85" fill="#cfe0f5" />
        </pattern>
        <radialGradient id="Dcg" cx="720" cy="135" r="500" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#bcd4f5" stop-opacity="0.10" />
          <stop offset="100%" stop-color="#bcd4f5" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="Dvig" cx="50%" cy="50%" r="68%">
          <stop offset="42%" stop-color="#050d18" stop-opacity="0" />
          <stop offset="100%" stop-color="#050d18" stop-opacity="0.55" />
        </radialGradient>
        <linearGradient id="Dbf" x1="0" y1="255" x2="0" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0a1525" stop-opacity="0" />
          <stop offset="100%" stop-color="#0a1525" stop-opacity="0.7" />
        </linearGradient>
        <radialGradient id="Dnf" cx="38%" cy="32%" r="62%">
          <stop offset="0%" stop-color="#21344f" />
          <stop offset="100%" stop-color="#0e1d31" />
        </radialGradient>
        <radialGradient id="Dcf" cx="38%" cy="32%" r="62%">
          <stop offset="0%" stop-color="#2d456a" />
          <stop offset="100%" stop-color="#13243d" />
        </radialGradient>
        <filter id="Dgf" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="7" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect width="1440" height="300" fill="url(#Dbg)" />
      <!-- artwork layer (dots, lines, nodes, glow) — dimmed for headline legibility -->
      <g class="default-banner__art">
      <rect width="1440" height="300" fill="url(#Ddots)" opacity="0.05" />
      <rect width="1440" height="300" fill="url(#Dcg)" />
      <g stroke="#cfe0f5" fill="none">
        <line x1="160" y1="86.25" x2="295" y2="161.25" stroke-opacity="0.13" stroke-width="1" />
        <line x1="160" y1="86.25" x2="465" y2="66" stroke-opacity="0.11" stroke-width="1" />
        <line x1="295" y1="161.25" x2="465" y2="66" stroke-opacity="0.10" stroke-width="1" />
        <line x1="295" y1="161.25" x2="395" y2="238.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="295" y1="161.25" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="395" y1="238.5" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="465" y1="66" x2="582" y2="189" stroke-opacity="0.09" stroke-width="1" />
        <line x1="465" y1="66" x2="720" y2="116.25" stroke-opacity="0.16" stroke-width="1.1" />
        <line x1="582" y1="189" x2="720" y2="116.25" stroke-opacity="0.16" stroke-width="1.1" />
        <line x1="395" y1="238.5" x2="720" y2="116.25" stroke-opacity="0.08" stroke-width="1" />
        <line x1="720" y1="116.25" x2="845" y2="219" stroke-opacity="0.16" stroke-width="1.1" />
        <line x1="720" y1="116.25" x2="878" y2="57" stroke-opacity="0.16" stroke-width="1.1" />
        <line x1="720" y1="116.25" x2="988" y2="99" stroke-opacity="0.18" stroke-width="1.2" />
        <line x1="845" y1="219" x2="988" y2="99" stroke-opacity="0.11" stroke-width="1" />
        <line x1="845" y1="219" x2="1108" y2="163.5" stroke-opacity="0.11" stroke-width="1" />
        <line x1="845" y1="219" x2="1172" y2="250.5" stroke-opacity="0.10" stroke-width="1" />
        <line x1="878" y1="57" x2="988" y2="99" stroke-opacity="0.13" stroke-width="1" />
        <line x1="988" y1="99" x2="1108" y2="163.5" stroke-opacity="0.14" stroke-width="1" />
        <line x1="988" y1="99" x2="1285" y2="79.5" stroke-opacity="0.12" stroke-width="1" />
        <line x1="1108" y1="163.5" x2="1285" y2="79.5" stroke-opacity="0.11" stroke-width="1" />
        <line x1="1108" y1="163.5" x2="1172" y2="250.5" stroke-opacity="0.11" stroke-width="1" />
        <line x1="1285" y1="79.5" x2="1360" y2="180" stroke-opacity="0.10" stroke-width="1" />
        <line x1="1172" y1="250.5" x2="1360" y2="180" stroke-opacity="0.09" stroke-width="1" />
      </g>
      <g stroke="#cfe0f5" stroke-dasharray="1.5 4" stroke-linecap="round">
        <line x1="160" y1="107.25" x2="160" y2="300" stroke-opacity="0.10" />
        <line x1="465" y1="87" x2="465" y2="300" stroke-opacity="0.10" />
        <line x1="720" y1="141" x2="720" y2="300" stroke-opacity="0.14" />
        <line x1="988" y1="120" x2="988" y2="300" stroke-opacity="0.10" />
        <line x1="1285" y1="100.5" x2="1285" y2="300" stroke-opacity="0.08" />
      </g>
      <circle cx="720" cy="116.25" r="68" fill="#aaccf2" class="glow-pulse" />
      <g class="n1"><circle cx="160" cy="86.25" r="34" stroke="#cfe0f5" stroke-opacity="0.10" /><circle cx="160" cy="86.25" r="25" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.30" /><use href="#dbPerson" x="149" y="75.25" width="22" height="22" color="rgba(207,224,245,0.46)" /></g>
      <g class="n2"><circle cx="295" cy="161.25" r="36" stroke="#cfe0f5" stroke-opacity="0.09" /><circle cx="295" cy="161.25" r="27" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.26" /><use href="#dbPerson" x="284" y="150.25" width="22" height="22" color="rgba(207,224,245,0.44)" /></g>
      <g class="n3"><circle cx="465" cy="66" r="37" stroke="#cfe0f5" stroke-opacity="0.11" /><circle cx="465" cy="66" r="28" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.32" /><use href="#dbPerson" x="454" y="55" width="22" height="22" color="rgba(207,224,245,0.48)" /></g>
      <g class="n4"><circle cx="582" cy="189" r="31" stroke="#cfe0f5" stroke-opacity="0.10" /><circle cx="582" cy="189" r="23" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.30" /><use href="#dbIncident" x="572" y="179" width="20" height="20" color="rgba(207,224,245,0.50)" /></g>
      <g class="n5"><circle cx="395" cy="238.5" r="28" stroke="#cfe0f5" stroke-opacity="0.08" /><circle cx="395" cy="238.5" r="21" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.24" /><use href="#dbCheck" x="385" y="228.5" width="20" height="20" color="rgba(207,224,245,0.44)" /></g>
      <g class="n6" filter="url(#Dgf)"><circle cx="720" cy="116.25" r="56" stroke="#cfe0f5" stroke-opacity="0.07" /><circle cx="720" cy="116.25" r="45" stroke="#cfe0f5" stroke-opacity="0.12" /><circle cx="720" cy="116.25" r="34" fill="url(#Dcf)" stroke="#cfe0f5" stroke-opacity="0.55" stroke-width="1.5" /><use href="#dbPerson" x="706" y="102.25" width="28" height="28" color="rgba(225,236,250,0.66)" /></g>
      <g class="n7"><circle cx="845" cy="219" r="31" stroke="#cfe0f5" stroke-opacity="0.09" /><circle cx="845" cy="219" r="23" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.28" /><use href="#dbGear" x="835" y="209" width="20" height="20" color="rgba(207,224,245,0.46)" /></g>
      <g class="n8"><circle cx="878" cy="57" r="30" stroke="#cfe0f5" stroke-opacity="0.10" /><circle cx="878" cy="57" r="22" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.30" /><use href="#dbChat" x="868" y="47" width="20" height="20" color="rgba(207,224,245,0.48)" /></g>
      <g class="n9"><circle cx="988" cy="99" r="38" stroke="#cfe0f5" stroke-opacity="0.12" /><circle cx="988" cy="99" r="28" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.34" /><use href="#dbPerson" x="977" y="88" width="22" height="22" color="rgba(207,224,245,0.50)" /></g>
      <g class="n10"><circle cx="1108" cy="163.5" r="34" stroke="#cfe0f5" stroke-opacity="0.10" /><circle cx="1108" cy="163.5" r="25" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.27" /><use href="#dbPerson" x="1097" y="152.5" width="22" height="22" color="rgba(207,224,245,0.44)" /></g>
      <g class="n11"><circle cx="1285" cy="79.5" r="32" stroke="#cfe0f5" stroke-opacity="0.10" /><circle cx="1285" cy="79.5" r="24" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.27" /><use href="#dbPerson" x="1274" y="68.5" width="22" height="22" color="rgba(207,224,245,0.44)" /></g>
      <g class="n12"><circle cx="1172" cy="250.5" r="27" stroke="#cfe0f5" stroke-opacity="0.08" /><circle cx="1172" cy="250.5" r="20" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.24" /><use href="#dbTicket" x="1162" y="240.5" width="20" height="20" color="rgba(207,224,245,0.40)" /></g>
      <g class="n4"><circle cx="1360" cy="180" r="26" stroke="#cfe0f5" stroke-opacity="0.08" /><circle cx="1360" cy="180" r="19" fill="url(#Dnf)" stroke="#cfe0f5" stroke-opacity="0.22" /><use href="#dbService" x="1350" y="170" width="20" height="20" color="rgba(207,224,245,0.38)" /></g>
      </g>
      <rect width="1440" height="300" fill="url(#Dvig)" />
      <rect y="255" width="1440" height="45" fill="url(#Dbf)" />
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import { usePreferenceComputed } from '@/state/preference/helpers'

defineOptions({
  name: 'DefaultBanner',
})

const { theme } = usePreferenceComputed()

// Navy variant blends with the app's dark theme; monochrome otherwise.
const isDark = computed(() => theme?.value === 'dark_theme')
</script>

<style lang="less" scoped>
.default-banner {
  position: absolute;
  inset: 0;
  overflow: hidden;

  &__symbols {
    position: absolute;
    width: 0;
    height: 0;
    overflow: hidden;
  }

  &__svg {
    display: block;
    width: 100%;
    height: 100%;
  }

  // Dim the interconnected node graph so the welcome headline stays legible.
  &__art {
    opacity: 0.4;
  }
}

@keyframes floatA {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-7px);
  }
}
@keyframes floatB {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}
@keyframes floatC {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-8px);
  }
}
@keyframes floatD {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-5px);
  }
}
@keyframes gPulse {
  0%,
  100% {
    opacity: 0.07;
  }
  50% {
    opacity: 0.18;
  }
}

.n1 {
  animation: floatA 6s ease-in-out infinite 0s;
}
.n2 {
  animation: floatB 7.2s ease-in-out infinite 0.8s;
}
.n3 {
  animation: floatC 5.8s ease-in-out infinite 1.6s;
}
.n4 {
  animation: floatD 6.5s ease-in-out infinite 0.4s;
}
.n5 {
  animation: floatA 7.8s ease-in-out infinite 2s;
}
.n6 {
  animation: floatB 5.2s ease-in-out infinite 1s;
}
.n7 {
  animation: floatC 6.8s ease-in-out infinite 2.4s;
}
.n8 {
  animation: floatD 7.5s ease-in-out infinite 0.2s;
}
.n9 {
  animation: floatA 6.3s ease-in-out infinite 1.8s;
}
.n10 {
  animation: floatB 5.9s ease-in-out infinite 3s;
}
.n11 {
  animation: floatC 7s ease-in-out infinite 0.6s;
}
.n12 {
  animation: floatD 6.1s ease-in-out infinite 2.8s;
}
.glow-pulse {
  animation: gPulse 4s ease-in-out infinite;
}

@media (prefers-reduced-motion: reduce) {
  .n1,
  .n2,
  .n3,
  .n4,
  .n5,
  .n6,
  .n7,
  .n8,
  .n9,
  .n10,
  .n11,
  .n12,
  .glow-pulse {
    animation: none;
  }
}
</style>
