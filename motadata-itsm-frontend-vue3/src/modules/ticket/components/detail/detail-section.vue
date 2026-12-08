<template>
  <section class="dsec">
    <!-- Measured off the reference prototype: icon row `gap-2 mb-1` over a
         `mb-3` subtitle, i.e. 8px icon/title gap, 4px title→subtitle, 12px
         subtitle→content. -->
    <div class="flex items-start gap-2 mb-3">
      <MIcon :name="icon" size="md" class="dsec-icon shrink-0" />
      <div class="min-w-0">
        <h4 class="dsec-title">{{ title }}</h4>
        <p v-if="subtitle" class="dsec-subtitle">{{ subtitle }}</p>
      </div>
      <span v-if="$slots.actions" class="ml-auto shrink-0"><slot name="actions" /></span>
    </div>
    <slot />
  </section>
</template>

<script setup>
defineOptions({ name: 'DetailSection' })

defineProps({
  icon: { type: String, required: true },
  title: { type: String, required: true },
  subtitle: { type: String, default: undefined },
})
</script>

<style scoped>
.dsec + .dsec {
  margin-top: 4px;
}

/* Brand --primary, like the rest of the V2 detail. The 2px nudge optically
   centres the icon against the title's cap height. */
.dsec-icon {
  margin-top: 2px;
  color: var(--primary);
}

.dsec-title {
  margin: 0;
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 21px;
  color: var(--detail-text);
}

.dsec-subtitle {
  margin: 4px 0 0;
  font-size: var(--text-sm);
  line-height: 18px;
  color: var(--neutral-regular);
}
</style>
