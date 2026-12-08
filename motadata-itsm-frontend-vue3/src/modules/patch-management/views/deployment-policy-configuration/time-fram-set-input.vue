<template>
  <div class="rounded border border-solid border-neutral-lighter flex flex-col flex-2 p-2">
    <MultipleFormItems
      v-model="timeFramSet"
      button-size="small"
      :show-icon="false"
      :default-data="defaultData"
    >
      <template v-slot:add-item="{ add }">
        <FlotoAnchorLink :aria-label="`${tc('add')}`" class="flex items-center" @click="add">
          <MIcon name="plus-circle" class="mr-1" />
          {{ `${tc('add')}` }}
        </FlotoAnchorLink>
      </template>
      <template v-slot="{ item, remove }">
        <MRow :gutter="0">
          <MCol :size="6">
            <div>
              <FlotoFormItem
                v-model="item.time"
                type="number"
                :precision="0"
                :label="`${tc('time')}`"
                :vid="`${item.guid}-time`"
                rules="required|nonzero|max_value:99"
              />
            </div>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              v-model="item.unit"
              :label="`${tc('unit')}`"
              :vid="`${item.guid}-unit`"
              class="!ml-2"
              rules="required"
            >
              <!-- The delete control sits on the input's own row: centring it against the whole
                   form item would align it to the label + input block, not to the field. -->
              <div class="!flex items-center">
                <FlotoDropdownPicker
                  v-model="item.unit"
                  :options="unitOptions"
                  as-input
                  class="flex-1"
                />
                <div class="ml-2 flex-none !flex items-center justify-center">
                  <MTooltip v-if="timeFramSet.length <= minItems">
                    <template #trigger>
                      <FlotoAnchorLink
                        :aria-label="tc('delete')"
                        :disabled="true"
                        class="!flex items-center opacity-50 cursor-not-allowed"
                      >
                        <MIcon name="trash-alt" class="text-secondary-red" />
                      </FlotoAnchorLink>
                    </template>
                    {{ t('at_least_one_interval_is_required') }}
                  </MTooltip>
                  <FlotoAnchorLink
                    v-else
                    :aria-label="tc('delete')"
                    class="!flex items-center"
                    @click="remove"
                  >
                    <MIcon name="trash-alt" class="text-secondary-red" />
                  </FlotoAnchorLink>
                </div>
              </div>
            </FlotoFormItem>
          </MCol>
        </MRow>
      </template>
    </MultipleFormItems>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'TimeFramSetInput' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  minItems: { type: Number, default: 0 },
  defaultData: { type: Object, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const unitOptions = computed(() => [
  { key: 'minutes', text: tc('minutes') },
  { key: 'hours', text: tc('hours') },
  { key: 'days', text: tc('days') },
])

const timeFramSet = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', value || [])
  },
})
</script>
