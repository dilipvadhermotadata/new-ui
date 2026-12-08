<template>
  <div
    data-field-type="section"
    class="section w-full"
    :class="{
      'sortable-chosen': currentEditingItem.guid === field.guid,
      builder: mode === 'builder',
    }"
  >
    <template v-if="$attrs['disabled']">
      <!-- Open on first render. Ant builds a panel's content only when it is
           first expanded, so a section that starts shut renders its title and
           nothing else — in a read-only form there is no reason to hide the
           values behind a click, and consumers that hide the chevron (the
           ticket detail sidebar) could never reveal them at all. Still
           collapsible wherever the chevron is shown. -->
      <MCollapse
        :accordion="true"
        :bordered="false"
        :default-active-key="field.title"
        class="flex-1 size-large collapsable"
      >
        <MCollapsePanel :key="field.title" ref="MCollapsePanelRef">
          <template #header>
            <div class="section-header">
              <div class="section-name-collapsable">
                <span>{{ field.title }}</span>
                <ActionButtons
                  v-if="mode === 'builder'"
                  :allow-split-field="false"
                  :blocked-btns="['duplicate']"
                  @edit="$emit('field-edit', field)"
                  @remove="$emit('field-remove', field)"
                />
              </div>
            </div>
          </template>
          <div class="section-body-collapsable">
            <slot />
          </div>
        </MCollapsePanel>
      </MCollapse>
    </template>
    <template v-else>
      <!-- Trailing rule only. A section used to be fenced above AND below, so
           two adjacent sections stacked one rule against the other, and the
           first drew one directly under the host's own header border. One rule
           below each section separates them on its own. -->
      <div class="section-header">
        <div class="section-name pl-2">
          <span>{{ field.title }}</span>
          <ActionButtons
            v-if="mode === 'builder'"
            :allow-split-field="false"
            :blocked-btns="['duplicate']"
            @edit="$emit('field-edit', field)"
            @remove="$emit('field-remove', field)"
          />
        </div>
      </div>
      <div class="section-body">
        <slot />
      </div>
      <MDivider />
    </template>
  </div>
</template>

<script setup>
import { computed, useAttrs } from 'vue'
import ActionButtons from '../action-buttons/buttons.vue'

defineOptions({
  name: 'Section',
  inheritAttrs: false,
})

const props = defineProps({
  field: { type: Object, required: true },
  mode: { type: String, default: 'builder' },
})

const emit = defineEmits(['field-edit', 'field-remove'])

const attrs = useAttrs()

// Computed properties
const currentEditingItem = computed(() => {
  return attrs['current-editing-item'] || {}
})
</script>

<style lang="less" scoped>
.section {
  &.builder {
    border: 1px dashed var(--neutral-lighter);
    border-radius: 8px;
    border-top: 0;
    border-bottom: 0;
  }

  .section-header {
    .section-name {
      font-size: var(--text-lg) !important;
      display: flex;
      justify-content: space-between;
      // margin-bottom: 8px;
      padding-left: 0.5rem;
      padding-right: 0.5rem;
      padding-top: 0.5rem;
      color: var(--primary);
    }

    .section-name-collapsable {
      font-size: var(--text-regular) !important;
      display: flex;
      justify-content: space-between;
      padding: 0;
      color: var(--primary);
    }
  }

  .section-body {
    min-height: 4rem;
    padding: 8px;
  }

  .section-body-collapsable {
    min-height: 4rem;
    padding: 8px;
  }

  .ant-collapse.size-large .ant-collapse-item > .ant-collapse-header {
    padding: 10px 0 10px 32px !important;
  }
}
</style>
