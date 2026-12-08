<template>
  <FlotoFixedView class="h-full">
    <FlotoPageHeader use-divider :title="shortcutDetails.name" class="mx-4" />
    <FlotoScrollView class="h-full">
      <FlotoCrudContainer
        ref="list"
        as-table
        prepend-new-item
        :scrollable="true"
        :immediate="false"
        :fetch-fn="getUserSessions"
        :columns="tableColumns"
      >
        <template v-slot:form> <span /></template>
        <template v-slot:userId="{ item }">
          <td v-if="item.userId" class="text-ellipsis">
            <FlotoUserDrawer :user-id="item.userId" />
          </td>
          <td v-else>---</td>
        </template>
        <template v-slot:email="{ item }">
          <td class="text-ellipsis">
            {{ item.email || '---' }}
          </td>
        </template>
        <template v-slot:logonName="{ item }">
          <td class="text-ellipsis">
            {{ item.logonName || '---' }}
          </td>
        </template>
        <template v-slot:no-data>
          <FlotoNoData size="small" />
        </template>
      </FlotoCrudContainer>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import { getUsersApi } from '@/modules/users/users-api'
import { getShortcutPreviewApi } from '@/modules/dashboard/dashboard-api.js'
import { transformUserForVuex } from '@/data/user'

defineOptions({
  name: 'UserSessions',
})

const { t, tc } = useI18n()

const list = ref(null)
const showConfirmModal = ref(false)
const cxoUsers = ref([])
const shortcutDetails = ref({})
const shortcutColumns = ref([])

const tableColumns = [
  {
    name: `${tc('name')}`,
    key: 'userId',
  },
  {
    name: `${tc('email')}`,
    key: 'email',
  },
  { name: `${tc('logon_name')}`, key: 'logonName' },
]

const getUsers = () => {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    cxoUsers.value = (data.items || []).map(transformUserForVuex)
    refresh()
  })
}

const refresh = () => {
  if (list.value) {
    list.value.refresh()
  }
}

const getUserSessions = (limit, offset) => {
  return getShortcutPreviewApi(
    ((window.history || {}).state || {}).id,
    undefined,
    {},
    limit,
    offset
  ).then((data) => {
    let columns = []
    if (data.items.length) {
      const item = data.items[0]
      columns = Object.keys(data.items[0])
      if (!('id' in item)) {
        data.items = data.items.map((i) => ({ ...i, id: generateId() }))
      }
    }
    shortcutColumns.value = columns.map((c) => ({ name: c, key: c }))
    shortcutDetails.value = data.shortcutDetails
    return data
  })
}

onMounted(() => {
  getUsers()
})
</script>
