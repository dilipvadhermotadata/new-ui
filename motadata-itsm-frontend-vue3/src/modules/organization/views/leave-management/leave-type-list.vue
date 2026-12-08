<template>
  <MRow :gutter="0" class="px-4 flex-1 min-w-0 leave-type-list">
    <MCol class="flex flex-col min-w-0" :size="6">
      <FlotoCrudContainer
        ref="crudContainer"
        :default-item="{ color: '#a5bad0', enable: true }"
        :per-page="10000"
        :scrollable="false"
        :fetch-fn="getLeaveTypes"
        :update-fn="updateLeaveType"
        :create-fn="addLeaveType"
        :delete-fn="deleteLeaveType"
      >
        <template v-slot:form="{ submit, defaultItem }">
          <AddForm
            :default-value="defaultItem"
            use-color
            use-description
            type="leave_type"
            @submit="submit"
          >
            <template v-slot:heading>
              {{ t('add_leave_type') }}
            </template>
            <template v-slot:trigger>
              <a ref="addLeaveTypeRef" class="flex items-center mb-3">
                <MIcon
                  id="add-project-type"
                  name="plus-circle"
                  size="lg"
                  class="mx-1"
                  role="button"
                  tabindex="0"
                  :aria-label="t('add_leave_type')"
                  @keydown.enter.space.stop="() => addLeaveTypeRef?.click()"
                ></MIcon>
                {{ t('add_leave_type') }}
              </a>
            </template>
          </AddForm>
        </template>
        <template v-slot:item="{ item, edit, update, remove }">
          <SortableListItem disabled use-margin :use-seperator="false" use-bg>
            <Item
              :item="item"
              use-color
              use-description
              hide-default-action
              :is-hoverable-action="false"
              type="leave_type"
              @update="update"
              @remove="remove(item)"
            >
              <template v-if="item.canEdit" v-slot:edit-action="{ stickAction, unstickAction }">
                <MSwitch
                  id="enabled-switch"
                  size="small"
                  class="mx-1 inline-flex items-center leading-none"
                  :checked="item.enabled"
                  @change="update({ ...item, enabled: $event })"
                />
                <AddForm
                  :default-value="item"
                  use-color
                  use-description
                  type="leave_type"
                  @hide="unstickAction"
                  @submit="update"
                >
                  <template v-slot:heading>
                    {{ t('edit_leave_type') }}
                  </template>
                  <template v-slot:trigger>
                    <a
                      ref="stickActionRef"
                      :class="{ invisible: !item.canEdit }"
                      class="text-neutral-light mx-1 inline-flex items-center leading-none"
                      @click="stickAction"
                    >
                      <MTooltip
                        ><template v-slot:trigger>
                          <MIcon
                            name="pencil"
                            size="lg"
                            role="button"
                            tabindex="0"
                            :aria-label="t('edit')"
                            class="cursor-pointer text-neutral-light"
                            @keydown.space.enter.stop="() => stickActionRef?.click()"
                        /></template>
                        {{ t('edit') }}
                      </MTooltip>
                    </a>
                  </template>
                </AddForm>
              </template>
            </Item>
          </SortableListItem>
        </template>
      </FlotoCrudContainer>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLeaveTypeMethods } from '@/state/leave-type/helpers'
import SortableListItem from '@components/sortable/sortable-list-item.vue'
import {
  getLeaveTypesApi,
  createLeaveTypeApi,
  removeLeaveTypeApi,
  updateLeaveTypeApi,
} from '../../leave-management/leave-type-api.js'
import Item from '@modules/organization/components/single-item.vue'
import AddForm from '@modules/change-management/components/single-entry-form.vue'

defineOptions({ name: 'LeaveTypeList' })

const { t } = useI18n()
const { fetchLeaveTypes } = useLeaveTypeMethods()

const crudContainer = ref(null)
const addLeaveTypeRef = ref(null)
const stickActionRef = ref(null)

function getLeaveTypes(pageSize, offset) {
  return getLeaveTypesApi(pageSize, offset)
}

function deleteLeaveType(item) {
  return removeLeaveTypeApi(item).then((d) => {
    fetchLeaveTypes({ force: true })
    return d
  })
}

function addLeaveType(data) {
  return createLeaveTypeApi(data).then((d) => {
    fetchLeaveTypes({ force: true })
    return d
  })
}

function updateLeaveType(data) {
  return updateLeaveTypeApi(data).then((d) => {
    fetchLeaveTypes({ force: true })
    return d
  })
}

function refresh() {
  crudContainer.value?.refresh()
}
</script>
