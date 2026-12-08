<template>
  <div class="w-full p-4">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow>
          <MCol v-for="r in cardCount" :key="'c-' + r" :size="colSize">
            <div class="flex items-center p-4 rounded bordered mb-2 mx-1" style="min-height: 80px">
              <!-- Icon placeholder -->
              <div class="skeleton-bone rounded shrink-0" style="width: 48px; height: 48px" />
              <!-- Text content -->
              <div class="flex-1 ml-3 min-w-0">
                <div class="skeleton-bone h-4 rounded mb-2" :style="{ width: titleWidth(r) }" />
                <div class="skeleton-bone h-3 rounded mb-2" :style="{ width: subtitleWidth(r) }" />
                <div class="skeleton-bone h-2.5 rounded" style="width: 40%" />
              </div>
            </div>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoCardSkeleton' })

defineProps({
  cardCount: { type: Number, default: 9 },
  colSize: { type: Number, default: 4 },
})

const titleWidth = (index) => {
  const widths = ['70%', '55%', '80%', '60%', '75%', '50%', '65%', '72%', '58%']
  return widths[(index - 1) % widths.length]
}

const subtitleWidth = (index) => {
  const widths = ['30px', '24px', '28px', '32px', '26px', '30px', '28px', '24px', '32px']
  return widths[(index - 1) % widths.length]
}
</script>
