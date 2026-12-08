<template>
  <div class="des flex flex-col items-center mx-auto text-center" :class="variant.root">
    <div
      class="flex items-center justify-center rounded-full bg-[var(--neutral-lightest)] text-[var(--neutral-regular)]"
      :class="variant.badge"
    >
      <MIcon :name="icon" :size="variant.iconSize" />
    </div>
    <div class="flex flex-col items-center" :class="variant.text">
      <h3 class="des__title">{{ title || t('no_data_message') }}</h3>
      <p v-if="subtitle" class="des__subtitle" :class="variant.subtitle">{{ subtitle }}</p>
    </div>
    <div v-if="$slots.actions" class="flex items-center gap-3" :class="variant.actions">
      <slot name="actions" />
    </div>
  </div>
</template>

<script>
// `small` is for cards, rail panels and sub-sections, where the full block
// would dwarf the content around it.
const VARIANTS = {
  default: {
    root: 'py-6',
    badge: 'size-16 mb-4',
    iconSize: '2x',
    text: 'gap-2',
    subtitle: 'max-w-75',
    actions: 'mt-6',
  },
  small: {
    root: 'des--small py-3',
    badge: 'size-10 mb-2',
    iconSize: 'lg',
    text: 'gap-0.5',
    subtitle: 'max-w-60',
    actions: 'mt-3',
  },
}
</script>
<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'DetailEmptyState',
})

const props = defineProps({
  icon: { type: String, default: 'info-circle' },
  title: { type: String, default: undefined },
  subtitle: { type: String, default: undefined },
  size: { type: String, default: 'default', validator: (v) => v in VARIANTS },
})

const { t } = useI18n()

const variant = computed(() => VARIANTS[props.size] || VARIANTS.default)
</script>

<style scoped>
/* Hosts are flex columns, so claiming the free space is what centres the
   block; in a plain block parent both declarations are ignored. */
.des {
  flex: 1 0 auto;
  justify-content: center;
}

/* Scoped, not Tailwind: un-layered h3/p rules beat layered size and colour utilities. */
.des__title {
  margin-bottom: 0;
  color: var(--detail-text);
  font-size: var(--text-base);
  font-weight: 600;
  line-height: 1.5;
}

.des__subtitle {
  margin-bottom: 0;
  color: var(--detail-text-muted);
  font-size: var(--text-body);
  font-weight: 400;
  line-height: 1.5;
}

.des--small .des__title {
  font-size: var(--text-body);
}

.des--small .des__subtitle {
  font-size: var(--text-sm);
}
</style>
