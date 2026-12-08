<template>
  <!-- Header (input) mapping. Exact match to the create/update action card:
       a numbered "Header N" pill above a tinted card; inside, the Key input and
       the Value (Direct/Reference) read as ONE bordered box with an internal
       divider; hover-revealed delete; outlined "+ Add Header" button. -->
  <FlotoFormItem :label="tc('header', 2)" :model-value="headers">
    <div class="wf-header-mapping flex flex-col">
      <MultipleFormItems
        v-model="headers"
        button-size="small"
        :show-icon="false"
        :add-btn-text="t('add_header')"
      >
        <template v-slot:add-item="{ add }">
          <div class="flex mt-1">
            <MButton
              id="wf-add-btn"
              variant="neutral-lighter"
              :shadow="false"
              shape="circle"
              class="!px-2 wf-add-btn"
              :aria-label="t('add_header')"
              @click="add"
            >
              <MIcon name="plus" size="sm" aria-hidden="true" />
              {{ t('add_header') }}
            </MButton>
          </div>
        </template>
        <template v-slot="{ item, remove, index }">
          <div class="wf-mapping-item flex flex-col">
            <!-- Title row: "Header N" pill + delete on the same line. -->
            <div class="wf-item-head">
              <span class="wf-item-pill">{{ tc('header') }} {{ index + 1 }}</span>
              <MTooltip placement="bottomRight">
                <template v-slot:trigger>
                  <MButton
                    variant="transparent"
                    class="wf-item-delete"
                    :aria-label="t('remove')"
                    @click="remove"
                  >
                    <MIcon
                      name="trash-alt"
                      size="md"
                      class="text-secondary-red"
                      aria-hidden="true"
                    />
                  </MButton>
                </template>
                {{ t('remove') }}
              </MTooltip>
            </div>
            <div class="wf-mapping-card">
              <!-- Connected box: Key (top) + Value (bottom) share one outline. -->
              <div class="wf-mapping-connected">
                <FlotoFormItem
                  v-model="item.key"
                  id="wf-mapping-connected__key"
                  class="wf-mapping-connected__key"
                  :placeholder="tc('key')"
                  rules="required|nonzero"
                  :vid="`${item.guid}-key`"
                />
                <FlotoFormItem
                  :model-value="item.value"
                  :vid="`${item.guid}-value`"
                  :validation-label="tc('value')"
                  rules="required"
                >
                  <SelectorCombo
                    :model-value="item.value"
                    :value-origin-type="item.valueOriginType || inferOriginType(item.value)"
                    :hidden-types="['expression']"
                    class="w-full"
                    @update:modelValue="(v) => (item.value = v)"
                    @update:valueOriginType="(v) => (item.valueOriginType = v)"
                  >
                    <template v-slot:direct>
                      <MInput
                        v-model="item.value"
                        :disabled="disabled"
                        :placeholder="tc('value')"
                      />
                    </template>
                    <template v-slot:reference>
                      <ReferenceFieldSelector
                        :model-value="item.value"
                        value-type="string"
                        :placeholder="__tc('select_reference')"
                        @change="(v) => (item.value = v)"
                      />
                    </template>
                  </SelectorCombo>
                </FlotoFormItem>
              </div>
            </div>
          </div>
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'
import SelectorCombo from '@components/workflow/nodes/selector-combo.vue'
import ReferenceFieldSelector from '@components/workflow/nodes/reference-field-selector.vue'

defineOptions({ name: 'ApiHeaders' })

const props = defineProps({
  moduleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc, __tc } = useI18n()

const disabled = ref(false)

const headers = computed({
  get() {
    return props.modelValue || []
  },
  set(val) {
    emit('update:modelValue', val || [])
  },
})

function inferOriginType(val) {
  if (typeof val === 'string' && val.indexOf('$.') >= 0) return 'reference'
  return 'direct'
}
</script>

<style lang="less" scoped src="./api-headers.less"></style>
