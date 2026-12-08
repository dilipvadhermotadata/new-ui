<template>
  <FlotoAnchorLink :aria-label="tc('configuration')" @click="trigger">
    <slot name="trigger">
      <MTooltip>
        <template #trigger>
          <MIcon size="lg" class="mr-2 mt-2" name="cog" />
        </template>
        {{ tc('configuration') }}
      </MTooltip>
    </slot>
    <FlotoDrawerForm :open="isDrawerOpen" @submit="handleFormSubmit" @cancel="cancelAction">
      <template #header>
        {{ tc('configuration') }}
      </template>
      <FlotoContentLoader :loading="loadingConfigurations" class="h-100 px-4">
        <MTab position="left" v-model:activeKey="activeTab" class="h-100 flex-tab">
          <MTabPane
            v-for="config in configurationTabs"
            :key="config"
            :tab="config === 'insert' ? tc('add') : tc(config)"
            class="h-100"
          >
            <HierarchyExplorer
              :sortable="false"
              :default-value="configurations[config]"
              :use-bg="false"
              :max-level="3"
            >
              <template #default="{ item, toggle }">
                <MCheckbox
                  v-if="!(config === 'update' && excludedTypes.indexOf(item.permissionKey) >= 0)"
                  :checked="formData[configurationTypeMap[config]].indexOf(item.permissionKey) >= 0"
                  @change="
                    handlePermissionToggle(
                      $event,
                      item.permissionKey,
                      config,
                      !item.expanded && toggle
                    )
                  "
                >
                  {{ item.name }}
                </MCheckbox>
                <span v-else>{{ item.name }}</span>
              </template>
            </HierarchyExplorer>
          </MTabPane>
        </MTab>
      </FlotoContentLoader>
      <template #actions="{ hide, submit }">
        <MButton id="update-btn" variant="primary" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawerForm>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getHardwareChangeConfigurationApi,
  getHardwareChangeSupportedDataApi,
  updateHardwareChangeConfigurationApi,
} from '../email-notification-api'
import HierarchyExplorer from '@/components/sortable/hierarchy-explorer.vue'

defineOptions({ name: 'HardwareChangeConfigurationDrawer' })

const props = defineProps({
  notification: { type: Object, required: true },
})

const emit = defineEmits(['refresh'])

const { t, tc } = useI18n()

const configurationTypeMap = {
  delete: 'notifyOnDelete',
  insert: 'notifyOnInsert',
  update: 'notifyOnUpdatableProperty',
}

const excludedTypes = [
  'bios_component',
  'computer_system_component',
  'keyboard_component',
  'logical_disk_component',
  'monitor_component',
  'motherboard_component',
  'network_adapter_component',
  'os_component',
  'physical_disk_component',
  'pointing_device_component',
  'processor_component',
  'ram_component',
  'snmp_interface_component',
  'mobile_device_system_component',
  'mobile_device_os_component',
  'mobile_device_external_memory_component',
  'mobile_device_ram_component',
  'mobile_device_network_component',
  'mobile_device_sim_component',
  'user_component',
  'usb_controller_component',
  'usb_hub_component',
]

const isDrawerOpen = ref(false)
const formData = ref({})
const configurations = ref({})
const loadingConfigurations = ref(true)
const processing = ref(false)
const activeTab = ref('')

const configurationTabs = computed(() => {
  return Object.keys(configurations.value)
})

function trigger() {
  setTimeout(() => {
    getHardwareChangeConfiguration()
    getHardwareChangeSupportedData()
    isDrawerOpen.value = true
  }, 400)
}

function cancelAction() {
  isDrawerOpen.value = false
}

function getHardwareChangeConfiguration() {
  getHardwareChangeConfigurationApi().then((data) => {
    formData.value = data
  })
}

function getHardwareChangeSupportedData() {
  getHardwareChangeSupportedDataApi().then((data) => {
    loadingConfigurations.value = false
    configurations.value = data
    const tabs = Object.keys(data)
    if (tabs.length && !activeTab.value) {
      activeTab.value = tabs[0]
    }
  })
}

function handlePermissionToggle(isEnabled, permissionKey, config, toggle) {
  const configKey = configurationTypeMap[config]
  if (!isEnabled) {
    formData.value = {
      ...formData.value,
      [configKey]: formData.value[configKey].filter((i) => i !== permissionKey),
    }
  } else {
    formData.value = {
      ...formData.value,
      [configKey]: [...(formData.value[configKey] || []), permissionKey],
    }
  }
}

function handleFormSubmit() {
  processing.value = true
  updateHardwareChangeConfigurationApi(formData.value, props.notification.id)
    .then((data) => {
      formData.value = data
      emit('refresh')
      isDrawerOpen.value = false
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
