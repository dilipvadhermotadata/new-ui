<template>
  <div class="w-full h-full flex flex-col">
    <!-- Divider -->
    <div class="px-3">
      <div class="border-b border-solid border-[var(--border-color)]" />
    </div>

    <!-- Body: form fields (8/12) + optional right panel (4/12) -->
    <div class="flex flex-1 min-h-0">
      <!-- Form Fields (left side, ~66% width) -->
      <div class="flex-1 min-w-0 px-4 pt-4" style="max-width: 66.66%">
        <!-- Mixed field layout: full-width, half-width, and textarea fields -->
        <div class="flex flex-wrap">
          <template v-for="(field, idx) in fields" :key="'f-' + idx">
            <!-- Full-width field -->
            <div v-if="field.type === 'full'" class="w-full pr-4 mb-5">
              <div class="skeleton-bone h-3 rounded mb-2" :style="{ width: field.labelWidth }" />
              <div class="skeleton-bone rounded" :style="{ width: field.width, height: '32px' }" />
            </div>
            <!-- Half-width field -->
            <div v-else-if="field.type === 'half'" class="w-1/2 pr-4 mb-5">
              <div class="skeleton-bone h-3 rounded mb-2" :style="{ width: field.labelWidth }" />
              <div class="skeleton-bone rounded" :style="{ width: field.width, height: '32px' }" />
            </div>
            <!-- Textarea field -->
            <div v-else-if="field.type === 'textarea'" class="w-full pr-4 mb-5">
              <div class="skeleton-bone h-3 rounded mb-2" :style="{ width: field.labelWidth }" />
              <div class="skeleton-bone w-full rounded" :style="{ height: field.height }" />
            </div>
          </template>
        </div>

        <!-- Additional link fields (e.g. Link Asset, Link CI) -->
        <div v-if="showLinkFields" class="flex gap-4 mb-4">
          <div class="skeleton-bone w-32 h-8 rounded" />
          <div class="skeleton-bone w-32 h-8 rounded" />
        </div>
      </div>

      <!-- Right Panel (optional suggestions/similar items, ~33% width) -->
      <div
        v-if="showRightPanel"
        class="border-l border-solid border-[var(--border-color)] px-4 pt-4 shrink-0"
        style="width: 33.33%"
      >
        <!-- Section header -->
        <div class="skeleton-bone w-28 h-4 rounded mb-2" />
        <div class="border-b border-solid border-[var(--border-color)] mb-3" />

        <!-- Suggestion cards -->
        <div v-for="i in 3" :key="'s-' + i" class="mb-4">
          <div class="skeleton-bone w-full h-3 rounded mb-1.5" />
          <div class="skeleton-bone h-2.5 rounded" :style="{ width: suggestionWidth(i) }" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoFormSkeleton' })

defineProps({
  showLinkFields: { type: Boolean, default: false },
  showRightPanel: { type: Boolean, default: false },
})

// Realistic form field layout mimicking actual ticket/purchase forms
// Mix of full-width, half-width inputs, and textareas
const fields = [
  // Row 1: Subject (full width)
  { type: 'full', labelWidth: '60px', width: '100%' },
  // Row 2: two dropdowns side by side
  { type: 'half', labelWidth: '70px', width: '100%' },
  { type: 'half', labelWidth: '50px', width: '85%' },
  // Row 3: two more fields
  { type: 'half', labelWidth: '80px', width: '90%' },
  { type: 'half', labelWidth: '55px', width: '100%' },
  // Row 4: full-width field
  { type: 'full', labelWidth: '65px', width: '70%' },
  // Row 5: two fields
  { type: 'half', labelWidth: '75px', width: '100%' },
  { type: 'half', labelWidth: '60px', width: '80%' },
  // Textarea: Description (rich text)
  { type: 'textarea', labelWidth: '85px', height: '120px' },
  // Row 6: two more fields after description
  { type: 'half', labelWidth: '55px', width: '100%' },
  { type: 'half', labelWidth: '70px', width: '90%' },
  // Textarea: smaller notes field
  { type: 'textarea', labelWidth: '45px', height: '64px' },
]

const suggestionWidth = (i) => {
  const widths = ['70%', '85%', '60%']
  return widths[(i - 1) % widths.length]
}
</script>
