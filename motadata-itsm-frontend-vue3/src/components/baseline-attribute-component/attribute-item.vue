<template>
  <tr>
    <td class="text-ellipsis">
      <div>{{ column.text }}</div>
      <div class="text-neutral md-text-xs font-thin">
        {{ t(column.groupName) }}
      </div>
    </td>
    <td class="text-ellipsis">
      <AttributeFieldElement :item="item" :column="column" :disabled="disabled" />
    </td>
    <td v-if="!disabled" class="text-left">
      <FlotoDeleteBtn
        :message="t('confirm_delete_item', { item: tc('attribute') })"
        @confirm="handleRemove"
      />
    </td>
  </tr>
</template>

<script setup>
import { inject } from 'vue'
import AttributeFieldElement from './baseline-attribute-field-element.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  column: {
    type: [Array, Object],
    default() {
      return {}
    },
  },
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  update: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
  itemIndex: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
})

const propertyComponentContext = inject('propertyComponentContext')
const { t, tc } = useI18n()

const handleRemove = () => {
  if (props.remove) {
    props.remove()
  }
}
</script>

<style scoped>
:deep(.ant-form-vertical .ant-form-item) {
  padding-bottom: 0;
  margin-bottom: 0;
}
</style>
