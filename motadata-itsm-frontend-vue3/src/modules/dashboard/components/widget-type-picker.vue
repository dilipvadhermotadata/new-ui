<template>
  <FlotoScrollView>
    <div v-for="group in groups" :key="group.key" class="mb-6">
      <div class="mb-2 text-sm font-semibold tracking-[0.06em] text-muted">
        {{ group.label }}
      </div>
      <div class="grid grid-cols-[repeat(auto-fill,114px)] gap-3">
        <!-- text-body is also the icon's scale: MIcon is em-sized, so 5x lands at ~64px -->
        <MCard
          v-for="type in group.types"
          :key="type.key"
          :shadow="false"
          :body-style="cardBodyStyle"
          class="wt-card h-27.5 rounded-[10px]! text-body text-(--page-text-color)! border-transparent!"
          :class="
            isSelectable(type)
              ? 'cursor-pointer hover:border-primary! hover:shadow-xs!'
              : 'wt-card--disabled cursor-not-allowed opacity-45 hover:border-transparent!'
          "
          role="button"
          :tabindex="isSelectable(type) ? 0 : -1"
          :aria-disabled="!isSelectable(type)"
          @click="select(type)"
          @keydown.enter="select(type)"
          @keydown.space.prevent="select(type)"
        >
          <MIcon :name="type.icon" size="5x" class="text-(--neutral-regular)!" />
          <span class="text-center font-medium">{{ type.text }}</span>
        </MCard>
      </div>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getWidgetTypeGroups } from '../helpers/widget-types'

defineOptions({ name: 'WidgetTypePicker' })

const props = defineProps({
  search: { type: String, default: '' },
  // only the board's add drawer can place a group; the customize flow has nowhere to put one
  allowGroup: { type: Boolean, default: false },
})

const emit = defineEmits(['select'])

const i18n = useI18n()

const cardBodyStyle = { height: '100%', padding: '10px 6px' }

const groups = computed(() => {
  const term = props.search.trim().toLowerCase()
  const all = getWidgetTypeGroups(i18n).filter((g) => props.allowGroup || g.key !== 'group')
  if (!term) return all
  return all
    .map((group) => ({
      ...group,
      types: group.types.filter((type) => type.text.toLowerCase().indexOf(term) >= 0),
    }))
    .filter((group) => group.types.length)
})

const isSelectable = (type) => type.supported !== false

const select = (type) => {
  if (!isSelectable(type)) return
  emit('select', { tab: type.tab, visulizationType: type.visulizationType })
}
</script>

<style lang="less" scoped>
// general.less paints every .ant-card with !important; the scoped attribute outranks it
.wt-card {
  background: var(--widget-header-bg) !important;
}
.wt-card :deep(.ant-card-body) {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: center;
  justify-content: center;
  height: 100%;
}
</style>
