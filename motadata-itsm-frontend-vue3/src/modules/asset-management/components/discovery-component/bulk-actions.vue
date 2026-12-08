<template>
  <BulkActionMenu :actions="actions">
    <template v-slot:delete="{ hide }">
      <Delete :module-name="type" :handle-delete-items="bulkDelete" @trigger="hide" />
    </template>
    <template v-slot:archive="{ hide }">
      <Archive :module-name="type" :handle-archive-items="bulkArchive" @trigger="hide" />
    </template>
    <template v-slot:restore="{ hide }">
      <Restore :module-name="type" :handle-restore-items="restoreItems" @trigger="hide" />
    </template>
    <template v-slot:upgrade="{ hide }">
      <Upgrade :module-name="type" :handle-upgrade-items="upgradeItems" @trigger="hide" />
    </template>
  </BulkActionMenu>
</template>

<script setup>
import { computed } from 'vue'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import {
  restoreDiscoveryAgentsApi,
  deleteDiscoveryAgentsApi,
  deleteDiscoveryPollerConfigApi,
  deleteCredentialProfileApi,
  restoreCredentialProfileApi,
  upgradePollerApi,
} from '../../api/discovery-agents-api'
import { deleteRdpAgentsApi, restoreRdpAgentsApi } from '../../api/rdp-configuration-api'
import {
  restoreIntegrationConnectorApi,
  deleteIntegrationConnectorApi,
} from '@/modules/integration/integration-connector-api'
import Delete from './action-menu-items/delete.vue'
import Archive from './action-menu-items/archive.vue'
import Upgrade from './action-menu-items/upgrade.vue'
import Restore from './action-menu-items/restore.vue'

defineOptions({
  name: 'BulkActions',
})

const props = defineProps({
  filter: { type: String, default: undefined },
  selectedItemIds: { type: Array, required: true },
  selectedItemFullDetails: { type: Array, required: true },
  toggleSelectAll: { type: Function, required: true },
  bulkDeleteFn: { type: Function, default: undefined },
  refreshList: { type: Function, required: true },
  type: { type: String, default: undefined },
})

const emit = defineEmits(['bulk-update-error'])

const actions = computed(() => {
  if (props.filter === 'archived') {
    return ['delete', 'restore']
  } else if (props.type === 'mobile_agents') {
    return ['delete']
  } else if (props.type === 'poller') {
    return ['delete', 'upgrade']
  } else {
    return ['archive']
  }
})

const unselectAll = () => {
  props.toggleSelectAll()
}

const handleFailedResponse = (failed) => {
  const items = failed
    .map((f) => {
      const i = props.selectedItemFullDetails.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}

const failedResponse = (response) => {
  // Report even an empty failure list, so a fully successful run clears any stale error banner.
  handleFailedResponse(response.failed || [])
  return props.refreshList()
}

const bulkArchive = (archiveEndPointScope) => {
  if (props.type === 'rdp_agent') {
    return deleteRdpAgentsApi(props.selectedItemIds, false).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'credential_profile') {
    return deleteCredentialProfileApi(props.selectedItemIds, false).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'integration_connector') {
    return deleteIntegrationConnectorApi(props.selectedItemIds, false).then((response) => {
      failedResponse(response)
    })
  }
  return deleteDiscoveryAgentsApi(props.selectedItemIds, false, archiveEndPointScope).then(
    (response) => {
      failedResponse(response)
    }
  )
}

const bulkDelete = () => {
  if (props.type === 'rdp_agent') {
    return deleteRdpAgentsApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'credential_profile') {
    return deleteCredentialProfileApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'integration_connector') {
    return deleteIntegrationConnectorApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  }
  if (props.bulkDeleteFn) {
    return props.bulkDeleteFn(props.selectedItemIds).then(() => {
      props.refreshList()
    })
  }
  if (props.type === 'poller') {
    return deleteDiscoveryPollerConfigApi(props.selectedItemIds).then(() => {
      props.refreshList()
    })
  } else {
    return deleteDiscoveryAgentsApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  }
}

const upgradeItems = () => {
  return upgradePollerApi(props.selectedItemIds).then((response) => {
    failedResponse(response)
  })
}

const restoreItems = () => {
  if (props.type === 'rdp_agent') {
    return restoreRdpAgentsApi(props.selectedItemIds).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'credential_profile') {
    return restoreCredentialProfileApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  } else if (props.type === 'integration_connector') {
    return restoreIntegrationConnectorApi(props.selectedItemIds, true).then((response) => {
      failedResponse(response)
    })
  }
  return restoreDiscoveryAgentsApi(props.selectedItemIds).then((response) => {
    failedResponse(response)
  })
}
</script>
