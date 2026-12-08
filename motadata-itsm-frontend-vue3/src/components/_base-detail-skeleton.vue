<template>
  <div class="w-full h-full flex flex-col">
    <!-- Page Header -->
    <div class="p-3">
      <!-- Row 1: back btn + resource pill + title + edit/settings icons ... action buttons -->
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <!-- Back arrow -->
          <div class="skeleton-bone w-5 h-5 rounded-sm" />
          <!-- Resource name pill (e.g. "INC-3") -->
          <div class="skeleton-bone w-16 h-6 rounded-sm" />
          <!-- Title -->
          <div class="skeleton-bone w-32 h-5 rounded-sm" />
          <!-- Edit + settings icons -->
          <div class="skeleton-bone w-7 h-7 rounded-sm-full" />
          <div class="skeleton-bone w-7 h-7 rounded-sm-full" />
        </div>
        <div class="flex items-center gap-2">
          <!-- Nav arrows -->
          <div class="skeleton-bone w-6 h-6 rounded-sm" />
          <div class="skeleton-bone w-6 h-6 rounded-sm" />
          <!-- Refresh icon -->
          <div class="skeleton-bone w-6 h-6 rounded-sm-full" />
          <!-- Close Request button -->
          <div class="skeleton-bone w-28 h-8 rounded-sm" />
          <!-- Three-dot menu -->
          <div class="skeleton-bone w-6 h-6 rounded-sm" />
        </div>
      </div>
      <!-- Row 2: avatar + name · clock + timestamp (time ago) -->
      <div class="flex items-center gap-1.5 mt-2 ml-7">
        <div class="skeleton-bone w-5 h-5 rounded-xl" />
        <div class="skeleton-bone w-16 h-3 rounded-sm" />
        <div class="skeleton-bone w-1 h-1 rounded-xl" />
        <div class="skeleton-bone w-4 h-4 rounded-xl" />
        <div class="skeleton-bone w-52 h-3 rounded-sm" />
      </div>
    </div>
    <!-- Divider -->
    <div class="px-3">
      <div class="border-b border-solid border-[var(--border-color)]" />
    </div>

    <!-- Body -->
    <div class="flex flex-1 min-h-0">
      <!-- Main Content -->
      <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div class="px-3 pt-3" style="min-height: 0">
          <!-- Primary Row: 6 fields evenly spaced + expand chevron -->
          <div class="flex items-start mt-1">
            <div class="flex flex-1">
              <div v-for="i in fieldCount" :key="'f-' + i" class="flex-1 min-w-0 px-1">
                <div
                  class="skeleton-bone h-2.5 rounded-sm mb-2"
                  :style="{ width: fieldLabelWidth(i) }"
                />
                <div class="flex items-center gap-1.5">
                  <!-- Colored dot for status/priority/urgency/impact -->
                  <div class="skeleton-bone w-2.5 h-2.5 rounded-sm-full shrink-0" />
                  <div
                    class="skeleton-bone h-4 rounded-sm"
                    :style="{ width: fieldValueWidth(i) }"
                  />
                </div>
              </div>
            </div>
            <!-- Expand chevron -->
            <div class="skeleton-bone w-5 h-5 rounded-sm shrink-0 mt-2 ml-1" />
          </div>

          <!-- Tags Row: tag icon + add button -->
          <div class="flex items-center gap-2 mt-4 mb-2">
            <div class="skeleton-bone w-5 h-5 rounded-sm" />
            <div class="skeleton-bone w-6 h-6 rounded-sm-full" />
          </div>

          <!-- Request Details bar: label left + attachments right -->
          <div
            class="flex items-center justify-between py-2 border-b border-solid border-[var(--border-color)] mb-1"
          >
            <div class="skeleton-bone w-28 h-4 rounded-sm" />
            <div class="flex items-center gap-1.5">
              <div class="skeleton-bone w-4 h-4 rounded-sm" />
              <div class="skeleton-bone w-24 h-3.5 rounded-sm" />
              <div class="skeleton-bone w-4 h-4 rounded-sm" />
            </div>
          </div>

          <!-- Tabs: 7 tabs with icons -->
          <div class="flex items-end gap-5 border-b border-solid border-[var(--border-color)] mt-1">
            <div v-for="i in tabs" :key="'t-' + i" class="pb-2.5 flex items-center gap-1.5">
              <div class="skeleton-bone w-4 h-4 rounded" />
              <div class="skeleton-bone h-3 rounded" :class="tabWidth(i)" />
            </div>
          </div>

          <!-- Tab Content: conversation input bar -->
          <div class="flex items-center gap-2 mt-4 mb-4">
            <div class="skeleton-bone w-5 h-5 rounded shrink-0" />
            <div class="skeleton-bone flex-1 h-8 rounded" />
            <div class="skeleton-bone w-7 h-7 rounded shrink-0" />
            <div class="skeleton-bone w-7 h-7 rounded shrink-0" />
          </div>

          <!-- Tab Content: conversation / activity items -->
          <div class="flex flex-col gap-4">
            <div v-for="i in tabContentItems" :key="'tc-' + i" class="flex gap-3">
              <!-- Avatar -->
              <div class="skeleton-bone w-8 h-8 rounded-full shrink-0" />
              <div class="flex-1 min-w-0">
                <!-- Name + timestamp -->
                <div class="flex items-center gap-2 mb-1.5">
                  <div
                    class="skeleton-bone h-3 rounded-sm"
                    :style="{ width: activityNameWidth(i) }"
                  />
                  <div class="skeleton-bone w-1 h-1 rounded-full" />
                  <div class="skeleton-bone w-20 h-2.5 rounded-sm" />
                </div>
                <!-- Message lines -->
                <div
                  class="skeleton-bone h-2.5 rounded-sm mb-1.5"
                  :style="{ width: activityLineWidth(i, 1) }"
                />
                <div
                  v-if="i % 3 !== 0"
                  class="skeleton-bone h-2.5 rounded-sm"
                  :style="{ width: activityLineWidth(i, 2) }"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div
        v-if="showSidebar"
        class="admin-side-panel border-l border-solid border-[var(--border-color)] shrink-0"
        style="width: 260px"
      >
        <!-- SLA Status section -->
        <div class="px-3 pt-3">
          <div class="skeleton-bone w-20 h-4 rounded mb-3" />
          <!-- Response SLA -->
          <div class="mb-3">
            <div class="skeleton-bone w-16 h-2.5 rounded mb-1.5" />
            <div class="skeleton-bone w-48 h-3 rounded mb-1" />
            <div class="skeleton-bone w-40 h-2.5 rounded" />
          </div>
          <!-- Resolution SLA -->
          <div class="mb-2">
            <div class="skeleton-bone w-18 h-2.5 rounded mb-1.5" style="width: 72px" />
            <div class="skeleton-bone w-44 h-3 rounded mb-1" />
            <div class="skeleton-bone w-40 h-2.5 rounded" />
          </div>
        </div>

        <!-- Other Info section -->
        <div class="px-3 pt-2">
          <div class="skeleton-bone w-20 h-4 rounded" />
        </div>
        <div class="border-b border-solid border-[var(--border-color)] mx-3 mt-1 mb-1" />

        <!-- Sidebar fields (label + value pairs) -->
        <div class="px-3">
          <div v-for="i in sidebarFields" :key="'s-' + i" class="mt-2.5">
            <div
              class="skeleton-bone h-2.5 rounded mb-1"
              :style="{ width: sidebarLabelWidth(i) }"
            />
            <div class="skeleton-bone h-3.5 rounded" :style="{ width: sidebarValueWidth(i) }" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoDetailSkeleton' })

defineProps({
  tabs: { type: Number, default: 7 },
  fieldCount: { type: Number, default: 6 },
  sidebarFields: { type: Number, default: 11 },
  showSidebar: { type: Boolean, default: true },
  tabContentItems: { type: Number, default: 4 },
})

const fieldLabelWidth = (i) => {
  const widths = ['40px', '44px', '90px', '52px', '48px', '40px']
  return widths[(i - 1) % widths.length]
}

const fieldValueWidth = (i) => {
  const widths = ['36px', '28px', '72px', '72px', '28px', '28px']
  return widths[(i - 1) % widths.length]
}

const tabWidth = (i) => {
  const widths = ['w-10', 'w-10', 'w-16', 'w-8', 'w-14', 'w-16', 'w-20']
  return widths[(i - 1) % widths.length]
}

const sidebarLabelWidth = (i) => {
  const widths = [
    '56px',
    '68px',
    '42px',
    '52px',
    '44px',
    '80px',
    '68px',
    '120px',
    '128px',
    '108px',
    '96px',
  ]
  return widths[(i - 1) % widths.length]
}

const sidebarValueWidth = (i) => {
  const widths = [
    '44px',
    '44px',
    '100px',
    '44px',
    '44px',
    '44px',
    '96px',
    '80px',
    '80px',
    '148px',
    '80px',
  ]
  return widths[(i - 1) % widths.length]
}

const activityNameWidth = (i) => {
  const widths = ['64px', '80px', '56px', '72px']
  return widths[(i - 1) % widths.length]
}

const activityLineWidth = (i, line) => {
  const widths = [
    ['90%', '60%'],
    ['75%', '45%'],
    ['85%', '50%'],
    ['70%', '55%'],
  ]
  return widths[(i - 1) % widths.length][line - 1]
}
</script>
