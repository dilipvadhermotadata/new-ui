<template>
  <FlotoFixedView class="role-form" :gutter="0">
    <MRow :gutter="0" class="heading-container">
      <div class="flex flex-col flex-1">
        <FlotoForm class="flex flex-col flex-1" @submit="handleSubmit">
          <MRow class="px-4">
            <MCol>
              <FlotoPageHeader
                use-divider
                :use-padding="false"
                :back-link="
                  getModuleRoute(
                    'roles',
                    '',
                    isModuleRoles ? { query: { moduleName: route.query.moduleName } } : {}
                  )
                "
                :title="`${t(role.id ? 'edit' : 'create')} ${
                  route.query && route.query.moduleName ? tc(route.query.moduleName) : ''
                } ${tc('role')}`"
              >
                <template v-slot:after-title>
                  <div class="inline-flex justify-end">
                    <MButton id="create-update-btn" type="submit" :loading="processing">
                      {{ t(role.id ? 'update_role' : 'create_role') }}
                    </MButton>
                    <FlotoLink
                      id="cancel-btn"
                      :to="
                        getModuleRoute(
                          'roles',
                          '',
                          isModuleRoles ? { query: { moduleName: route.query.moduleName } } : {}
                        )
                      "
                      as-button
                      variant="default"
                      class="mx-1"
                    >
                      {{ t('cancel') }}
                    </FlotoLink>
                  </div>
                </template>
              </FlotoPageHeader>
            </MCol>
          </MRow>
          <MRow class="px-4">
            <MCol :size="6">
              <FlotoFormItem
                id="name-input"
                v-model="role.name"
                :label="t('name')"
                :disabled="disabled"
                :placeholder="t('name')"
                rules="required|short_text"
              />
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                id="description-input"
                v-model="role.description"
                :label="t('description')"
                rules="description"
                :rows="2"
                :placeholder="t('description_instruction')"
                type="textarea"
              />
            </MCol>
          </MRow>
          <template v-slot:submit>
            <span />
          </template>
        </FlotoForm>
      </div>
    </MRow>
    <MDivider />
    <MTab :value="currentTab" class="affixed-tab mb-4" @change="currentTab = $event">
      <MTabPane key="permissions" :tab="tc('permission', 2)" class="flex" />
      <MTabPane v-if="!isModuleRoles" key="users" :tab="tc('user', 2)" class="flex" />
    </MTab>
    <div class="flex-1 overflow-hidden flex">
      <MRow :gutter="0" class="flex-1 flex-col">
        <MCol class="h-100">
          <Permissions
            v-if="currentTab === 'permissions'"
            :model-value="role.permissions"
            :disabled="disabled"
            @add="handleAddPermission"
            @remove="handleRemovePermission"
          />
          <MRow v-if="currentTab === 'users'" :gutter="0" class="px-4 h-100">
            <MCol class="flex flex-col h-100">
              <div class="h-full mb-4">
                <AddUsers
                  :exclude-ids="role.users"
                  :cxo-users="cxoUsers"
                  @submit="handleAddUsers"
                />
                <UserList
                  v-if="!isModuleRoles"
                  ref="userListRef"
                  searchable
                  type="technician"
                  :fetch-fn="fetchUsers"
                  has-actions
                  :delete-fn="deleteUser"
                />
              </div>
            </MCol>
          </MRow>
        </MCol>
      </MRow>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import UserList from '@/components/item-selection-list/user-list.vue'
import { getUsersApi } from '@/modules/users/users-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { transformTechnicianPickerOptions } from '@/data/user'
import Permissions from './permissions.vue'
import AddUsers from './add-users.vue'

defineOptions({ name: 'RoleForm' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  processing: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['submit'])

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

const currentTab = ref('permissions')
const role = ref({
  ...props.defaultValue,
})
const cxoUsers = ref([])
const userListRef = ref(null)

const isModuleRoles = computed(() => {
  return (
    route.query &&
    route.query.moduleName &&
    [constants.PROJECT].indexOf(route.query.moduleName) >= 0
  )
})

watch(role, (newValue, oldValue) => {
  if (newValue.users !== oldValue.users) {
    userListRef.value?.refresh()
  }
})

// created() equivalent
getCxoUsers()

function handleAddPermission(permission) {
  role.value = {
    ...role.value,
    permissions: [...role.value.permissions, permission],
  }
}

function handleRemovePermission(permission) {
  role.value = {
    ...role.value,
    permissions: [...permission],
  }
}

function handleSubmit() {
  emit('submit', {
    ...role.value,
    ...(route.query && route.query.moduleName
      ? {
          moduleName: route.query.moduleName,
        }
      : {}),
  })
}

function handleAddUsers(users) {
  role.value = {
    ...role.value,
    users: [...(role.value.users || []), ...users],
  }
}

function deleteUser(type, id) {
  role.value = {
    ...role.value,
    users: (role.value.users || []).filter((u) => u !== id),
  }
  return Promise.resolve(role.value)
}

function fetchUsers(type, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  const qual = buildRelationalQualificationStructure(
    'user.id',
    'in',
    role.value.users || [],
    'long'
  )
  criterias.quals.push(qual)
  return getUsersApi(type, { cxoUser: true }, criterias, limit, offset)
}

function getCxoUsers() {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
  })
}
</script>

<style lang="less">
.role-form {
  .@{ant-prefix}-tabs-content {
    height: 100%;
  }
}
</style>
