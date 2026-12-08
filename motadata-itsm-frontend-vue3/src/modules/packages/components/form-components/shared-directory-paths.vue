<template>
  <div>
    <PatchEntryForm
      v-if="!maxRow"
      :disabled="disabled"
      placement="bottomLeft"
      @submit="handleAddPatch"
    >
      <template v-slot:heading> {{ t('add_path') }} </template>
      <template v-slot:trigger>
        <a class="inline-flex items-center !mb-3">
          <MIcon name="plus-circle" size="lg" class="mx-1"></MIcon>
          {{ t('add_path') }}
        </a>
      </template>
    </PatchEntryForm>
    <ResizableTable
      v-if="value.length"
      style="line-height: undet"
      sticky-headers
      :use-scroll="false"
      :min-height="0"
      @resize-done="columnWidths = $event"
    >
      <table class="w-full item-list-table">
        <thead>
          <tr>
            <td
              v-for="(column, index) in columns"
              :key="column.key"
              class="sticky"
              :class="column.class"
              :style="columnStyle(column, index)"
              :data-initial-width="column.width"
              :align="column.align"
            >
              <div class="flex items-center">
                <span class="min-w-0 flex-1 text-ellipsis">
                  {{ column.name }}
                </span>
              </div>
            </td>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in value" :key="item.id">
            <td class="text-ellipsis">
              {{ item }}
            </td>
            <td>
              <div class="flex items-center">
                <MTooltip>
                  <template v-slot:trigger>
                    <div
                      class="cursor-pointer inline-flex items-center mx-1"
                      @mouseleave="copied = false"
                      @click="() => copyAction(item)"
                    >
                      <MIcon name="copy" class="action-menu-icon" />
                    </div>
                  </template>
                  {{ copied ? tc('copied') : tc('click_to_copy') }}
                </MTooltip>
                <FlotoDeleteBtn
                  class="mx-1 inline-flex items-center"
                  only-icon
                  :message="
                    t('confirm_delete_item', {
                      item: tc('path'),
                    })
                  "
                  @confirm="handelRemove(index)"
                />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </ResizableTable>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Pick from 'lodash/pick'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import ResizableTable from '@/components/table/resizable-table.vue'
import PatchEntryForm from './path-entry-form.vue'

defineOptions({ name: 'SharedDirectoryPaths' })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  disabled: { type: Boolean, default: false },
  maxRow: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const value = computed(() => props.modelValue || [])

const columns = [
  {
    name: tc('path'),
    key: 'path',
  },
  {
    name: tc('action'),
    key: 'action',
    width: '100px',
  },
]

const copied = ref(false)
const columnWidths = ref([])

function handleAddPatch({ path }) {
  emit('update:modelValue', [...props.modelValue, path])
}

function handelRemove(index) {
  if (props.disabled) {
    return
  }
  emit('update:modelValue', [
    ...(props.modelValue || []).slice(0, index),
    ...(props.modelValue || []).slice(index + 1),
  ])
}

function columnStyle(column, index) {
  return {
    width: `${columnWidths.value[index]}px`,
    ...Pick(column, ['minWidth']),
  }
}

function copyAction(item) {
  if (props.disabled) {
    return
  }
  copyToClipboard(item)
  copied.value = true
}
</script>
