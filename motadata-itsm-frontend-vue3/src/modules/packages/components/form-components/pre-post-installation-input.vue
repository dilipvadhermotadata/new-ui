<template>
  <div>
    <MultipleFormItems
      v-model="installationAction"
      button-size="small"
      :show-icon="false"
      sortable
      :sortable-props="{ handle: '.drag-handle' }"
      sort-key="commandOrder"
      :default-data="{ deployAction: 'install' }"
      :max-items="10"
    >
      <template v-slot:add-item="{ add }">
        <FlotoAnchorLink
          :aria-label="`${tc('add')}`"
          class="inline-flex items-center mb-2"
          @click="add"
        >
          <MIcon name="plus-circle" class="mr-1" />
          <slot name="button-title"></slot>
        </FlotoAnchorLink>
      </template>
      <template v-slot="{ item, remove, index }">
        <div class="flex items-center">
          <div>
            <span class="counter-step bg-primary">
              {{ index + 1 }}
            </span>
          </div>
          <div class="flex-1 min-w-0">
            <PrePostInstallationItemRow
              :key="item.guid"
              class="rounded border border-solid border-neutral-lighter p-2 !my-2"
              :item="item"
              :remove="remove"
              v-bind="$attrs"
            />
          </div>
        </div>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import PrePostInstallationItemRow from './pre-post-installation-item-row.vue'

defineOptions({ name: 'PrePostInstallationInput', inheritAttrs: false })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()

const guid = generateId()

const installationAction = computed({
  get() {
    return props.modelValue || []
  },
  set(installationAction) {
    return emit('update:modelValue', installationAction || [])
  },
})
</script>

<style lang="less" scoped>
.counter-step {
  position: relative;
  z-index: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  min-height: 30px;
  margin: 8px;
  font-weight: bold;
  color: @white;
  border-radius: 100%;

  &.bg-primary::after {
    background: color-mix(in srgb, var(--color-primary) 35%, transparent);
  }
}
</style>
