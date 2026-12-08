<template>
  <div>
    <MTab v-model:activeKey="currentTab">
      <MTabPane key="configuration" :tab="__t('configuration')" />
      <MTabPane key="mapping" :tab="__t('mapping')" />
    </MTab>
    <FlotoScrollView>
      <div class="mx-4">
        <Configuration v-if="currentTab === 'configuration'" :form-data="formData" />
        <Mapping
          v-if="currentTab === 'mapping'"
          :reset-form="resetForm"
          :form-data="formData"
          :supported-attributes="supportedAttributes"
        />
      </div>
    </FlotoScrollView>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Configuration from '../components/configuration.vue'
import Mapping from '../components/mapping.vue'
import { getLdapSupportedMappingFieldsApi } from '../api/ldap-configurations-api'

defineOptions({ name: 'LdapConfigurationsForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { __t } = useI18n()

const currentTab = ref('configuration')
const supportedAttributes = ref([])

getSupportedMapping()

function getSupportedMapping() {
  getLdapSupportedMappingFieldsApi().then((data) => {
    supportedAttributes.value = data
    if (!props.formData.id) {
      const prepareData = {}
      data.map((f) => {
        prepareData[f.key] = f.defaultValue
      })
      props.resetForm({
        ...props.formData,
        attributes: {
          ...prepareData,
        },
        firstNameField: 'givenName',
        lastNameField: 'sn',
        emailField: 'mail',
      })
    }
  })
}
</script>
