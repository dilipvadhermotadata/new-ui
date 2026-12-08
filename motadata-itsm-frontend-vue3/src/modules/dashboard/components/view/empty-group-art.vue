<template>
  <!-- inline, not MIcon: the card and its shadow animate separately, which a glyph can't do -->
  <svg
    class="block flex-none overflow-visible"
    width="132"
    height="84"
    viewBox="0 0 132 84"
    fill="none"
    aria-hidden="true"
    focusable="false"
  >
    <rect
      x="8"
      y="36"
      width="116"
      height="44"
      rx="8"
      fill="currentColor"
      fill-opacity=".05"
      stroke="currentColor"
      stroke-opacity=".38"
      stroke-width="1.25"
      stroke-dasharray="4 3"
    />
    <rect x="16" y="44" width="46" height="28" rx="5" fill="currentColor" fill-opacity=".08" />
    <rect
      x="70"
      y="44"
      width="46"
      height="28"
      rx="5"
      fill="currentColor"
      fill-opacity=".12"
      stroke="currentColor"
      stroke-opacity=".5"
      stroke-dasharray="3 2.5"
    />
    <ellipse
      class="ega-shadow"
      cx="93"
      cy="58"
      rx="17"
      ry="3"
      fill="currentColor"
      fill-opacity=".14"
    />
    <path
      d="M30 18 C 44 6, 60 6, 70 14"
      stroke="currentColor"
      stroke-opacity=".35"
      stroke-width="1.25"
      stroke-dasharray="2.5 3"
      stroke-linecap="round"
    />
    <path
      d="M67 10.5 L 71 14.4 L 66 16"
      stroke="currentColor"
      stroke-opacity=".45"
      stroke-width="1.25"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <g class="ega-card">
      <g transform="translate(74 4) rotate(-8)">
        <rect
          width="42"
          height="32"
          rx="5"
          fill="var(--page-background-color)"
          stroke="currentColor"
          stroke-opacity=".7"
          stroke-width="1.25"
        />
        <path d="M0.6 9 H41.4" stroke="currentColor" stroke-opacity=".22" />
        <rect
          x="5"
          y="3.4"
          width="15"
          height="2.4"
          rx="1.2"
          fill="currentColor"
          fill-opacity=".5"
        />
        <rect x="7" y="19" width="5" height="9" rx="1" fill="currentColor" fill-opacity=".8" />
        <rect x="15" y="14" width="5" height="14" rx="1" fill="currentColor" fill-opacity=".55" />
        <rect x="23" y="17" width="5" height="11" rx="1" fill="currentColor" fill-opacity=".8" />
        <rect x="31" y="11" width="5" height="17" rx="1" fill="currentColor" fill-opacity=".4" />
      </g>
    </g>
  </svg>
</template>

<script setup>
defineOptions({ name: 'EmptyGroupArt' })
</script>

<style scoped>
/* keyframes are the one thing Tailwind can't carry here */
.ega-card,
.ega-shadow {
  transform-box: fill-box;
  animation: 2.8s ease-in-out infinite;
}
.ega-card {
  animation-name: ega-bob;
}
.ega-shadow {
  transform-origin: center;
  animation-name: ega-shadow;
}
@keyframes ega-bob {
  50% {
    transform: translateY(3px);
  }
}
@keyframes ega-shadow {
  50% {
    transform: scaleX(0.85);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ega-card,
  .ega-shadow {
    animation: none;
  }
}
</style>
