<template>
  <AdminPage :remove-scroll="true">
    <FlotoCrudContainer
      as-table
      :fetch-fn="getBusinessHours"
      :delete-fn="deleteBusinessHour"
      :update-fn="updateBusinessHour"
      :columns="tableColumns"
    >
      <template v-slot:add-controls>
        <MRow v-if="canCreate" :gutter="0" class="mb-4 mx-2">
          <MCol :size="12" class="m-align-button">
            <FlotoLink as-button :to="getModuleRoute('business-hours', 'create')">
              {{ t('add_business_hours') }}
            </FlotoLink>
          </MCol>
        </MRow>
      </template>
      <template v-slot:name="{ item }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('business-hours', 'edit', {
                params: { id: item.id },
              })
            "
          >
            {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:workingHourType="{ item }">
        <td class="text-ellipsis">
          {{ __t(item.workingHourType === 'custom' ? 'custom' : '24x7') }}
        </td>
      </template>
      <template v-slot:timezone="{ item }">
        <td class="text-ellipsis">
          <FlotoTimeZonePicker :model-value="item.timezone" disabled />
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td class="text-ellipsis">
          <div class="flex items-center">
            <FlotoLink
              v-if="canCreate"
              :to="
                getModuleRoute('business-hours', 'create', {
                  state: { cloningId: item.id },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('clone') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                getModuleRoute('business-hours', 'edit', {
                  params: { id: item.id },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button cursor-pointer">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="t('confirm_delete_item', { item: __tc('business_hours') })"
              @confirm="remove"
            />
          </div>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import { getBusinessHoursApi, deleteBusinessHourApi, toggleEnableApi } from '../business-hours-api'

defineOptions({ name: 'BusinessHourList' })

const { t, tc, __t, __tc } = useI18n()
const { getModuleRoute } = useModules()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const canCreate = computed(() => {
  return availableModulesInLicense.value.indexOf('customBusinessHour') >= 0
})

const tableColumns = [
  { name: t('name'), key: 'name' },
  {
    name: __tc('working_hours'),
    key: 'workingHourType',
    width: '150px',
  },
  {
    name: t('timezone'),
    key: 'timezone',
    width: '200px',
  },
  { name: t('description'), key: 'description' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '120px',
  },
]

function getBusinessHours(limit, offset) {
  return getBusinessHoursApi(limit, offset)
}

function deleteBusinessHour({ id }) {
  return deleteBusinessHourApi(id)
}

function updateBusinessHour(item) {
  return toggleEnableApi(item.id, { disabled: item.disabled })
}
</script>
