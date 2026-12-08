<template>
  <div>
    <FlotoFormItem
      id="create-custom-rules"
      class="switch-form-item"
      :label="tc('create_custom_rule')"
    >
      <MSwitch
        :checked="customRuleEnable"
        class="mr-2"
        size="small"
        @change="emit('change', $event)"
      />
    </FlotoFormItem>
    <CustomRules
      v-if="customRuleEnable"
      :parent-id="parentResourceId"
      :parent-module="parentModule"
    />
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import CustomRules from '@modules/custom-rules/views/list.vue'

defineOptions({ name: 'ServiceCatalogCutomRules' })

const props = defineProps({
  parentResourceId: { type: [Number, String], required: true },
  parentModule: { type: String, required: true },
  customRuleEnable: { type: Boolean, required: true },
})

const emit = defineEmits(['change'])

const { tc } = useI18n()
</script>
