<template>
  <FlotoFormItem :label="displayLabel">
    <div class="flex flex-col flex-1">
      <MultipleFormItems
        v-model="companyWisePrefixMapping"
        button-size="small"
        :show-icon="false"
        :disabled="disabled"
        :add-btn-text="`${displayLabel}`"
        :max-items="allowedCompanyIds.length ? allowedCompanyIds.length : companyOptions.length"
      >
        <template v-slot:add-item="{ add }">
          <div class="mt-2">
            <MButton variant="primary" class="flex items-center" rounded @click="add">
              <MIcon name="plus-circle" class="mx-1" />
              {{ `${displayLabel}` }}
            </MButton>
          </div>
        </template>
        <template v-slot="{ item, remove, update }">
          <CompanyWiseCategoryMappingItem
            :item="item"
            :remove="remove"
            :update="update"
            :available-keywords="availableCompanyCategoryKeywords"
            :module-name="moduleName"
            :available-company-options="getUpdatedCompanyOptions"
            v-bind="$attrs"
          />
        </template>
      </MultipleFormItems>
    </div>
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import MultipleFormItems from '@/components/multiple-form-item.vue'
import CompanyWiseCategoryMappingItem from './company-wise-category-item.vue'
import { getCompaniesApi } from '@/modules/organization/company-api'
import constants from '@/constants'

defineOptions({
  name: 'CompanyWiseCategoryMapping',
  inheritAttrs: false,
})

const props = defineProps({
  moduleName: {
    type: String,
    default: undefined,
  },
  value: {
    type: Array,
    default: () => [],
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  availableCompanyCategoryKeywords: {
    type: Object,
    default: undefined,
  },
  allowedCompanyIds: {
    type: Array,
    default: () => [],
  },
  label: {
    type: String,
    default: undefined,
  },
})

const { tc } = useI18n()

const emit = defineEmits(['change'])

const displayLabel = computed(() => props.label || tc('add_prefix'))

const companyOptions = ref([])

const companyWisePrefixMapping = computed({
  get: () => props.value || [],
  set: (value) => emit('change', value || []),
})

const getUpdatedCompanyOptions = computed(() => {
  const keys = props.value.filter((v) => v.companyId).map((v) => v.companyId)

  if (props.allowedCompanyIds?.length > 0 && props.moduleName === constants.SERVICE_CATALOG) {
    const allowedCompanyIds = companyOptions.value.filter(
      (f) => props.allowedCompanyIds.indexOf(f.key) >= 0
    )
    return allowedCompanyIds.map((f) => ({
      ...f,
      disabled: keys.includes(f.key),
    }))
  } else if (props.moduleName === constants.REQUEST) {
    return companyOptions.value.map((f) => ({
      ...f,
      disabled: keys.includes(f.key),
    }))
  }
  return companyOptions.value
})

const getCompanyOptions = async () => {
  const { items } = await getCompaniesApi({}, undefined, undefined, {
    archived: true,
  })
  companyOptions.value = items.map((i) => ({
    ...i,
    key: i.id,
    text: i.displayName,
  }))
}

// created() equivalent — top-level runs before first render
getCompanyOptions()
</script>
