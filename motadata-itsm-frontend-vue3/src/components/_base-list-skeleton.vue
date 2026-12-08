<template>
  <div class="w-full py-2 px-4">
    <MRow :gutter="0">
      <MCol :size="6">
        <div class="flex flex-col gap-2">
          <div
            v-for="r in rows"
            :key="'r-' + r"
            class="flex items-center min-h-[40px] px-3 py-2 rounded-md border border-solid border-[var(--border-color-light)]"
          >
            <div class="skeleton-shimmer h-3 rounded mx-3 w-full"  />
            <div class="flex-1" />
            <!-- Toggle switch -->
            <div
              class="skeleton-shimmer rounded-full shrink-0"
              style="width: 28px; height: 16px"
            />
          </div>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoListSkeleton' })

defineProps({
  rows: { type: Number, default: 4 },
})

</script>
