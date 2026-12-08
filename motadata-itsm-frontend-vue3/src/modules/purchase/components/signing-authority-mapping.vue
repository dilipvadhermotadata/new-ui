<template>
  <FlotoFormItem :label="tc('signing_authority')">
    <div class="flex flex-col flex-1 p-2">
      <MultipleFormItems
        v-model="signingAuthorityMapping"
        button-size="small"
        :show-icon="false"
        as-table
        :max-items="5"
        :disabled="disabled"
        :add-btn-text="`${t('add_signing_authority')}`"
      >
        <template #add-item="{ add }">
          <div class="mt-2">
            <FlotoAnchorLink
              :aria-label="`${t('add_signing_authority')}`"
              class="flex items-center"
              @click="add"
            >
              <MIcon name="plus-circle" class="mx-1" />
              {{ `${t('add_signing_authority')}` }}
            </FlotoAnchorLink>
          </div>
        </template>
        <template #default="{ item, remove }">
          <MRow :gutter="0">
            <MCol :size="6">
              <FlotoFormItemReadOnly
                v-if="disabled"
                :value="item.signingPlace"
                :label="`${tc('place')}`"
              >
                {{ item.signingPlace || '---' }}
              </FlotoFormItemReadOnly>
              <FlotoFormItem
                v-else
                v-model="item.signingPlace"
                :label="tc('place')"
                :placeholder="tc('place')"
                :vid="`${item.guid}-key`"
                :disabled="disabled"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItemReadOnly
                v-if="disabled"
                :value="item.signingAuthority"
                :label="`${tc('signing_authority')}`"
              >
                {{ item.signingAuthority || '---' }}
              </FlotoFormItemReadOnly>
              <div v-else class="flex items-center">
                <FlotoFormItem
                  v-model="item.signingAuthority"
                  class="flex-1 ml-2"
                  :disabled="disabled"
                  :label="tc('signing_authority')"
                  :vid="`${item.guid}-value`"
                  :placeholder="tc('signing_authority')"
                />
                <div class="ml-2 mt-6">
                  <a v-if="!disabled && (modelValue || []).length > 1" @click.prevent="remove">
                    <MTooltip>
                      <template #trigger>
                        <MIcon name="trash-alt" class="text-secondary-red" />
                      </template>
                      {{ t('delete') }}
                    </MTooltip>
                  </a>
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
import { computed } from 'vue'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  moduleName: { type: String, default: undefined },
  modelValue: {
    type: Array,
    default: () => [],
  },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const signingAuthorityMapping = computed({
  get() {
    return props.modelValue || []
  },
  set(value) {
    emit('update:modelValue', value || [])
  },
})
</script>
