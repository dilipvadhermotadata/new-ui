<template>
  <!-- antd wraps a disabled button in a span that still receives the click, so kill the trigger itself -->
  <MPopover
    :key="rendorCount"
    placement="bottomRight"
    :trigger="canTest ? 'click' : []"
    :overlay-style="{ width: '340px' }"
  >
    <template v-slot:trigger>
      <MButton
        id="test-connection-btn"
        variant="primary"
        :loading="processing"
        :disabled="!canTest"
      >
        {{ __t('test_connection') }}
      </MButton>
    </template>
    <template v-slot:content>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem
          v-if="!TYPES_WITHOUT_IP.includes(credentialType)"
          id="ip-address-input"
          v-model="ipAddress"
          :placeholder="__t('ip_address')"
          :label="__t('ip_address')"
          rules="required|ip"
        />
        <FlotoFormItem
          v-if="!TYPES_WITHOUT_POLLER.includes(credentialType)"
          id="poller-picker"
          :label="t('poller')"
          :model-value="pollerId"
        >
          <PollerConfigPicker
            v-model="pollerId"
            searchable
            as-input
            class="w-full"
            :placeholder="t('poller')"
          />
          <div
            v-if="helperMessage"
            class="text-[10px] bg-primary/20 p-2 rounded-sm text-primary b mt-1 leading-snug"
          >
            {{ helperMessage }}
          </div>
        </FlotoFormItem>
        <template v-slot:submit>
          <div class="text-right">
            <MButton id="test-btn" type="submit" :loading="isTesting">
              {{ __t('test') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import { TYPES_WITHOUT_IP, TYPES_WITHOUT_POLLER } from '../../helpers/credentials-config'

defineOptions({ name: 'TestConnectionBtn' })

const { t, __t } = useI18n()

const props = defineProps({
  processing: { type: Boolean, default: false },
  validate: { type: Function, default: undefined },
  validateSilently: { type: Function, default: undefined },
  testConnection: { type: Function, default: undefined },
  item: { type: Object, required: true },
  credentialType: { type: String, default: '' },
})

const isTesting = ref(false)
const ipAddress = ref(undefined)
const pollerId = ref(undefined)
const rendorCount = ref(1)

const POLLER_HINT_KEYS = {
  wmi: 'poller_hint_wmi',
  ssh: 'poller_hint_ssh',
  snmp: 'poller_hint_snmp',
  snmp_v3: 'poller_hint_snmp',
  vmware: 'poller_hint_vmware',
  aws: 'poller_hint_aws',
  azure: 'poller_hint_azure',
  nutanix: 'poller_hint_nutanix',
  oauth: 'poller_hint_oauth',
}

const canTest = ref(false)

// The credential form owns which fields are mandatory per type, so ask it instead of
// duplicating the rules here. Silent validation keeps errors hidden while typing.
let latestCheck = 0
const refreshCanTest = async () => {
  const check = ++latestCheck
  const isValid = props.validateSilently ? await props.validateSilently() : true
  if (check === latestCheck) {
    canTest.value = isValid
  }
}

// vee-validate discards an unmounted field's value on the next tick, and FlotoForm's own
// observer ref lands there too, so never ask the form for a verdict before then.
const refreshAfterTick = async () => {
  await nextTick()
  refreshCanTest()
}

// A type switch replaces the entire field set — drop the old verdict at once so the button
// can never stay enabled off the previous type, then re-check against the new fields.
watch(
  () => props.credentialType,
  () => {
    canTest.value = false
    refreshAfterTick()
  }
)

watch(() => props.item, refreshCanTest, { deep: true, flush: 'post' })
onMounted(refreshAfterTick)

const helperMessage = computed(() => {
  const key = POLLER_HINT_KEYS[props.credentialType]
  return key ? t(key) : ''
})

async function handleFormSubmit() {
  isTesting.value = true
  try {
    // /credential/test needs a complete credentialRest, so the parent credential form must pass first.
    await props.validate?.()
  } catch {
    isTesting.value = false
    return
  }
  const payload = {
    item: props.item,
    pollerId: pollerId.value,
  }
  if (!TYPES_WITHOUT_IP.includes(props.credentialType)) {
    payload.ipAddress = ipAddress.value
  }
  props.testConnection(payload)
  isTesting.value = false
  rendorCount.value = rendorCount.value + 1
}
</script>
