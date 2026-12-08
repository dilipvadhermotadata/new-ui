<template>
  <FlotoFormItem :label="`${t('header', 2)}`">
    <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="headers"
        button-size="small"
        :show-icon="false"
        :add-btn-text="t('add_header')"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink :aria-label="t('add_header')" class="flex items-center" @click="add">
              <MIcon name="plus-circle" class="mx-1" />
              {{ t('add_header') }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template v-slot="{ item, remove }">
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItem
                v-model="item.key"
                :label="`${t('key')}`"
                :placeholder="`${t('key')}`"
                rules="required|nonzero"
                :vid="`${item.guid}-key`"
              />
            </MCol>
            <MCol :size="6">
              <div class="flex items-center">
                <FlotoFormItem
                  v-model="item.value"
                  class="flex-1 ml-2"
                  :disabled="disabled"
                  :label="`${t('value')}`"
                  :vid="`${item.guid}-value`"
                  :placeholder="`${t('value')}`"
                  rules="required"
                />
                <div class="ml-2 mt-2">
                  <FlotoAnchorLink v-if="!disabled" :aria-label="t('delete')" @click="remove">
                    <MTooltip>
                      <template v-slot:trigger>
                        <MIcon name="trash-alt" class="text-secondary-red" />
                      </template>
                      {{ t('delete') }}
                    </MTooltip>
                  </FlotoAnchorLink>
                </div>
              </div>
            </MCol>
          </MRow>
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@components/multiple-form-item.vue'

defineOptions({
  name: 'ApiHeaders',
})

// Props
const props = defineProps({
  moduleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Composables
const { t } = useI18n()

// Reactive data
const disabled = ref(false)

// Computed properties
const headers = computed({
  get() {
    return props.modelValue || []
  },
  set(headers) {
    return emit('update:modelValue', headers || [])
  },
})
</script>
