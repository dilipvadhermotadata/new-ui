<template>
  <div class="rounded flex flex-col flex-1 p-2 mapping-box">
    <MultipleFormItems
      v-model="mapping"
      button-size="small"
      :show-icon="false"
      :add-btn-text="tc('add')"
    >
      <template v-slot:add-item="{ add }">
        <div class="mt-2">
          <FlotoAnchorLink :aria-label="tc('add')" class="flex items-center" @click="add">
            <MIcon name="plus-circle" class="mr-1" />
            {{ tc('add') }}
          </FlotoAnchorLink>
        </div>
      </template>
      <template v-slot="{ item, remove }">
        <MRow :gutter="0">
          <MCol :size="12">
            <div class="flex items-start">
              <div class="flex flex-1">
                <MCol :size="tackValue ? 6 : 12">
                  <FlotoFormItem
                    :label="tc('key')"
                    :model-value="item.objKey"
                    rules="required|nonzero"
                    :vid="`${item.guid}-key`"
                  >
                    <MInput
                      v-if="pluginOutputAction"
                      v-model="item.objKey"
                      :placeholder="tc('key')"
                    />
                    <FlotoDropdownPicker
                      v-else
                      v-model="item.objKey"
                      as-input
                      searchable
                      :placeholder="tc('select_type')"
                      :options="mappingKeyOptions"
                    />
                  </FlotoFormItem>
                </MCol>
                <MCol v-if="tackValue" :size="6">
                  <FlotoFormItem
                    class="flex-1 ml-2"
                    :disabled="disabled"
                    :label="tc('value')"
                    :model-value="item.objValue"
                    :vid="`${item.guid}-value`"
                    rules="required"
                  >
                    <FlotoDropdownPicker
                      v-model="item.objValue"
                      as-input
                      searchable
                      :placeholder="tc('select_value')"
                      :options="mappingValueOptions"
                    />
                  </FlotoFormItem>
                </MCol>
              </div>
              <div class="ml-2 mt-6">
                <MTooltip>
                  <template v-slot:trigger>
                    <FlotoAnchorLink v-if="!disabled" :aria-label="tc('delete')" @click="remove">
                      <MIcon name="trash-alt" class="text-secondary-red" />
                    </FlotoAnchorLink>
                  </template>
                  {{ tc('delete') }}
                </MTooltip>
              </div>
            </div>
          </MCol>
        </MRow>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UtilityActionMapping' })

const { tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, default: undefined },
  tackValue: { type: Boolean, default: true },
  pluginOutputAction: { type: Boolean, default: false },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  mappingKeyOptions: {
    type: Array,
    default() {
      return []
    },
  },
  mappingValueOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const disabled = ref(false)

const mapping = computed({
  get() {
    return props.modelValue || []
  },
  set(newMapping) {
    emit('update:modelValue', newMapping || [])
  },
})
</script>

<style scoped>
.mapping-box {
  border: 1px solid var(--border-color);
}
</style>
