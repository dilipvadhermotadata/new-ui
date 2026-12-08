<template>
  <div class="cvp-row">
    <div class="cvp-hairline h-px flex-1 rounded-[2px] opacity-40" />
    <MButton
      variant="transparent"
      :shadow="false"
      :loading="loading"
      class="cvp-pill"
      @click="emit('click')"
    >
      <div v-if="avatars.length" class="cvp-avatars flex">
        <FlotoUserAvatar
          v-for="(uid, i) in avatars"
          :key="i"
          size="20"
          :disabled="true"
          :user-id="uid"
        />
      </div>
      <span class="cvp-count">{{ label }}</span>
      <!-- ONE glyph, as the reference draws it. The two stacked MIcons this
           replaces never stacked: Ant injects an unlayered
           `.ant-btn > span { display: inline-block }`, which outranks any
           layered Tailwind `flex`, so they rendered side by side. -->
      <MIcon name="lucide-chevrons-up-down" size="sm" class="cvp-chevrons" />
    </MButton>
    <div class="cvp-hairline h-px flex-1 rounded-[2px] opacity-40" />
  </div>
</template>

<script setup>
defineOptions({ name: 'ConversationActivityPill' })

defineProps({
  label: { type: String, required: true },
  // Owners of the rows behind the pill. Empty for Load More, whose rows aren't
  // fetched yet — showing the loaded rows' avatars there would misrepresent it.
  avatars: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
})

const emit = defineEmits(['click'])
</script>

<style scoped>
.cvp-row {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
  padding: 8px 24px;
  background: var(--page-background-color);
}

/* The reference fades each rule out away from the pill rather than ruling the
   full width — at 40% of the border colour, which the opacity reproduces
   against the theme token instead of the reference's hardcoded #DFE5ED. */
.cvp-hairline:first-child {
  background: linear-gradient(90deg, transparent 0%, var(--detail-border) 100%);
}
.cvp-hairline:last-child {
  background: linear-gradient(90deg, var(--detail-border) 0%, transparent 100%);
}

/* MButton(variant=transparent) roots carry global `.button-transparent` +
   `.ant-btn` rules (forced background/height/radius and a resting shadow), so
   the pill chrome needs !important to win. */
.cvp-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: auto !important;
  min-width: 0;
  padding: 6px 12px !important;
  border: 1px solid var(--detail-border) !important;
  border-radius: 4px !important;
  background: var(--page-background-color) !important;
  /* The resting shadow is what made this read as permanently focused. */
  box-shadow: none !important;
  transition: background-color 0.15s ease;
}
.cvp-pill:hover {
  background: var(--detail-surface) !important;
  border-color: var(--detail-border) !important;
}
/* Dropping the shadow must not drop the keyboard affordance with it. */
.cvp-pill:focus-visible {
  outline: 2px solid var(--primary-button-hover-bg);
  outline-offset: -2px;
}

.cvp-avatars > :not(:first-child) {
  margin-left: -8px;
}
/* Ring against the row behind, so the stack reads as overlapping. */
.cvp-avatars :deep(.ant-avatar) {
  border: 2px solid var(--page-background-color);
}

.cvp-count {
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--page-text-color);
}

.cvp-chevrons {
  color: var(--detail-text-muted);
  margin: 0px !important;
}
</style>
