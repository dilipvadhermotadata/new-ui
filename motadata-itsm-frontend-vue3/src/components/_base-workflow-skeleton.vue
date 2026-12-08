<template>
  <div class="w-full">
    <!-- Header -->
    <div class="px-4 pt-3 pb-3">
      <div class="flex items-center gap-2 mb-3">
        <div class="skeleton-bone w-5 h-5 rounded" />
        <div class="skeleton-bone w-36 h-5 rounded" />
      </div>
      <div class="flex items-end gap-4 pt-3 border-t border-solid border-[var(--border-color)]">
        <div class="shrink-0 w-1/4">
          <div class="skeleton-bone w-12 h-3 rounded mb-2" />
          <div class="skeleton-bone w-full h-8 rounded" />
        </div>
        <div class="shrink-0" style="width: 15%">
          <div class="skeleton-bone w-16 h-3 rounded mb-2" />
          <div class="skeleton-bone w-full h-8 rounded" />
        </div>
        <div class="shrink-0">
          <div class="skeleton-bone w-24 h-3 rounded mb-2" />
          <div class="flex">
            <div class="skeleton-bone w-20 h-8 rounded-l" />
            <div class="skeleton-bone w-20 h-8 rounded-r opacity-50" />
          </div>
        </div>
        <div class="flex-1" />
        <div class="flex items-center gap-2">
          <div class="skeleton-bone w-20 h-8 rounded" />
          <div class="skeleton-bone w-32 h-8 rounded" />
          <div class="skeleton-bone w-20 h-8 rounded" />
          <div class="skeleton-bone w-7 h-7 rounded" />
        </div>
      </div>
    </div>

    <!-- Canvas -->
    <div
      class="relative overflow-hidden border-t border-solid border-[var(--border-color)]"
      :style="canvasStyle"
    >
      <!-- Centered flow -->
      <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center">
        <!-- Trigger -->
        <div class="wf-skel-node">
          <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 70px" />
            <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 140px" />
          </div>
          <div class="wf-skel-add-btn" />
        </div>

        <div class="wf-skel-connector" />

        <!-- If Else -->
        <div class="wf-skel-node min-w-[230px]">
          <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 56px" />
            <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 165px" />
          </div>
        </div>

        <!-- Branches -->
        <div class="relative flex flex-col gap-[44px]">
          <!-- Top branch -->
          <div class="flex items-center">
            <div class="wf-skel-connector" />
            <div class="wf-skel-node min-w-[230px]">
              <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
              <div class="flex-1 min-w-0">
                <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 120px" />
                <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 80px" />
              </div>
              <div class="wf-skel-add-btn" />
            </div>
            <div class="wf-skel-connector" />
            <div class="wf-skel-node min-w-[230px]">
              <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
              <div class="flex-1 min-w-0">
                <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 110px" />
                <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 60px" />
              </div>
              <div class="wf-skel-add-btn" />
            </div>
          </div>
          <!-- Bottom branch -->
          <div class="flex items-center">
            <div class="wf-skel-connector" />
            <div class="wf-skel-node min-w-[230px]">
              <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
              <div class="flex-1 min-w-0">
                <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 120px" />
                <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 80px" />
              </div>
              <div class="wf-skel-add-btn" />
            </div>
            <div class="wf-skel-connector" />
            <div class="wf-skel-node min-w-[230px]">
              <div class="skeleton-bone w-9 h-9 rounded-full shrink-0" />
              <div class="flex-1 min-w-0">
                <div class="skeleton-bone h-3.5 rounded mb-2.5" style="width: 100px" />
                <div class="skeleton-bone h-2.5 rounded opacity-60" style="width: 60px" />
              </div>
              <div class="wf-skel-add-btn" />
            </div>
          </div>
          <!-- Vertical fork -->
          <div
            class="absolute left-0 top-[40px] bottom-[40px] w-0 border-l-[1.5px] border-solid border-[var(--neutral-light)]"
          />
        </div>
      </div>

      <!-- Toolbar -->
      <div
        class="absolute bottom-4 left-4 flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 border border-solid border-[var(--border-color)] shadow"
        style="background: var(--page-background-color)"
      >
        <div class="skeleton-bone w-7 h-7 rounded" />
        <div class="skeleton-bone w-10 h-5 rounded" />
        <div class="skeleton-bone w-7 h-7 rounded" />
        <div class="skeleton-bone w-7 h-7 rounded" />
        <div class="w-px h-5 mx-0.5" style="background: var(--border-color)" />
        <div class="skeleton-bone w-7 h-7 rounded" />
        <div class="skeleton-bone w-7 h-7 rounded" />
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoWorkflowSkeleton' })

// Canvas needs inline style for radial-gradient with CSS vars (can't be expressed in Tailwind)
const canvasStyle = {
  height: 'calc(100vh - 170px)',
  backgroundColor: 'var(--neutral-lightest)',
  backgroundImage:
    'radial-gradient(circle at 1px 1px, var(--neutral-lighter) 1px, transparent 1px)',
  backgroundPosition: 'center center',
  backgroundSize: '10px 10px',
}
</script>

<style scoped>
/* Node card - kept as class since reused 6 times */
.wf-skel-node {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 18px;
  min-width: 210px;
  height: 80px;
  background: var(--page-background-color);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  flex-shrink: 0;
}

/* Horizontal connector - kept as class since reused 6 times */
.wf-skel-connector {
  width: 48px;
  height: 0;
  border-top: 1.5px solid var(--neutral-light);
  flex-shrink: 0;
}

/* Add-node button - kept as class since reused 5 times */
.wf-skel-add-btn {
  position: absolute;
  right: -8px;
  top: 50%;
  transform: translateY(-50%);
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--primary-alt);
  border: 1.5px solid var(--primary);
  opacity: 0.5;
}
</style>
