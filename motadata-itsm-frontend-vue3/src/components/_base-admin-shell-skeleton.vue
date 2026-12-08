<template>
  <!-- Content-pane skeleton only — the real sidebar renders alongside this, outside the
       translation gate, so it needs no shimmer placeholder. -->
  <div class="flex flex-1 flex-col min-w-0 min-h-0 h-full overflow-hidden">
    <div class="flex-none px-6 pt-4 pb-3">
      <div class="skeleton-shimmer w-55 h-5.5 rounded-md mb-2.5" />
      <div class="skeleton-shimmer w-85 h-3.25 rounded-[5px]" />
    </div>
    <div
      class="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 px-6 pt-2 pb-6 overflow-hidden"
    >
      <div
        v-for="card in 9"
        :key="card"
        class="flex flex-col gap-3 p-5 border border-(--border-color) rounded-[10px] bg-(--page-background-color)"
      >
        <div class="skeleton-shimmer w-9 h-9 rounded-lg" />
        <div class="skeleton-shimmer w-3/4 h-3 rounded-[5px]" />
        <div class="skeleton-shimmer w-[45%] h-3 rounded-[5px]" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoAdminShellSkeleton' })
</script>
