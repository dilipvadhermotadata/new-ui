<template>
  <FlotoContentLoader :loading="loading">
    <!-- One Purchase-Details style card per property group, two to a row.
         Custom fields live in the detail sidebar's Additional Fields card. -->
    <div class="pt-props flex flex-col flex-1">
      <!-- TODO: field search is parked while the Overview settles; restore this
           block to bring it back (the cards still read FIELD_SEARCH_KEY).
      <div v-if="propertyTabs.length" class="pt-search max-w-[360px] mb-5">
        <MInput v-model="fieldSearch" :placeholder="`${t('search_fields')}...`" allow-clear>
          <template #prefix>
            <MIcon name="lucide-search" size="md" class="pt-search-icon" />
          </template>
        </MInput>
      </div>
      -->

      <div v-if="propertyTabs.length" class="overview-grid overview-grid--two items-start">
        <section
          v-for="tab in plainTabs"
          :key="tab.type"
          class="pt-section min-w-0"
          :class="{ 'col-span-full': isWide(tab.type), 'pt-filtering': !!fieldSearch }"
        >
          <PropertyComponentListContainer
            headerless
            :can-edit="!disabled"
            :can-create="!disabled"
            :type="tab.type"
            :fetch-fn="(criterias, limit, offset) => fetchData(tab.type, criterias, limit, offset)"
            :update-fn="(data) => updateData(tab.type, data)"
            :resource-id="resourceId"
            :resource="resource"
            :module-name="moduleName"
            :form-title="editScopeOf(tab).title"
            :form-field-filter="editScopeOf(tab).match"
            :form-custom-fields="editScopeOf(tab).customFields"
          >
            <template #item="{ item, edit, update, remove, fieldDetails, customFields, canEdit }">
              <DetailCard
                v-for="card in cardsOf(tab)"
                :key="card.id"
                variant="section"
                :icon="card.icon"
                :title="card.title"
                class="mb-0! min-w-0"
              >
                <template v-if="canEdit" #header-actions>
                  <PropertyEditButton :item="item" @click="beginEdit(tab, card, item, edit)" />
                </template>
                <PropertyComponentItem
                  flat
                  :col-size="colSizeOf(tab.type, card)"
                  :type="tab.type"
                  :field-details="subgroupFields(fieldDetails, card)"
                  :item="item"
                  :custom-fields="card.customFields ? customFields : []"
                  :module-name="moduleName"
                  @edit="edit"
                  @remove="remove"
                  @update="update"
                />
              </DetailCard>
            </template>
            <!-- A group with no record yet still shows its card, just empty. -->
            <template #no-data>
              <DetailCard
                variant="section"
                :icon="groupIcon(tab.type)"
                :title="tab.title"
                class="mb-0!"
              >
                <div class="detail-value is-empty">{{ NO_VALUE }}</div>
              </DetailCard>
            </template>
          </PropertyComponentListContainer>
        </section>

        <!-- The OS card lands here, beside Hardware: the computer group below
             teleports it out of its own full-width section. -->
        <div
          v-if="splitTabs.length"
          ref="osSlot"
          class="pt-os-slot pt-section min-w-0"
          :class="{ 'col-span-full': asideWide, 'pt-filtering': !!fieldSearch }"
        />

        <section
          v-for="tab in splitTabs"
          :key="tab.type"
          class="pt-section col-span-full min-w-0"
          :class="{ 'pt-filtering': !!fieldSearch }"
        >
          <PropertyComponentListContainer
            headerless
            :can-edit="!disabled"
            :can-create="!disabled"
            :type="tab.type"
            :fetch-fn="(criterias, limit, offset) => fetchData(tab.type, criterias, limit, offset)"
            :update-fn="(data) => updateData(tab.type, data)"
            :resource-id="resourceId"
            :resource="resource"
            :module-name="moduleName"
            :form-title="editScopeOf(tab).title"
            :form-field-filter="editScopeOf(tab).match"
            :form-custom-fields="editScopeOf(tab).customFields"
          >
            <!-- The computer group is one record drawn as two cards (Computer,
                 OS); each edits that same record through the list's form,
                 scoped to its own fields and title. -->
            <template #item="{ item, edit, update, remove, fieldDetails, customFields, canEdit }">
              <Teleport
                v-for="card in cardsOf(tab)"
                :key="card.id"
                :to="osSlot"
                :disabled="!card.aside || !osSlot"
              >
                <DetailCard
                  variant="section"
                  :icon="card.icon"
                  :title="card.title"
                  class="mb-0! min-w-0"
                >
                  <template v-if="canEdit" #header-actions>
                    <PropertyEditButton :item="item" @click="beginEdit(tab, card, item, edit)" />
                  </template>
                  <PropertyComponentItem
                    flat
                    :col-size="colSizeOf(tab.type, card)"
                    :type="tab.type"
                    :field-details="subgroupFields(fieldDetails, card)"
                    :item="item"
                    :custom-fields="card.customFields ? customFields : []"
                    :module-name="moduleName"
                    @edit="edit"
                    @remove="remove"
                    @update="update"
                  />
                </DetailCard>
              </Teleport>
            </template>
            <template #no-data>
              <Teleport
                v-for="card in cardsOf(tab)"
                :key="card.id"
                :to="osSlot"
                :disabled="!card.aside || !osSlot"
              >
                <DetailCard variant="section" :icon="card.icon" :title="card.title" class="mb-0!">
                  <div class="detail-value is-empty">{{ NO_VALUE }}</div>
                </DetailCard>
              </Teleport>
            </template>
          </PropertyComponentListContainer>
        </section>
      </div>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import { useAssetCustomFields } from '@modules/asset/composables/useAssetCustomFields'
import { usePropertyGroupUpdate } from '@modules/asset/composables/usePropertyGroupUpdate'
import { getPropertyGroupApi, searchAssetPropertiesApi } from '../../asset-api'
import { COMPUTER_PROPERTY_GROUP } from '../../helpers/asset'
import PropertyComponentListContainer from '../propery-component-list/propery-component-list-container.vue'
import PropertyComponentItem from '../propery-component-list/property-component-list-item.vue'
import { FIELD_SEARCH_KEY } from '../propery-component-list/field-search-key'
import { useI18n } from '@/composables/useI18n'
import DetailCard from '@/components/detail-card/detail-card.vue'
import PropertyEditButton from './property-edit-button.vue'
import { NO_VALUE } from '@components/overview/overview-helpers'

defineOptions({
  name: 'PropertyContainer',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  assetConfigInfo: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'property-group-loaded', 'property-group-updated'])

const { t, __t, __tc, tc } = useI18n()

// The groups API needs a typed record; an asset with no type has nothing to show.
const { assetTypeId } = useAssetCustomFields(
  computed(() => props.resource),
  computed(() => props.moduleName)
)

const loading = ref(true)
const propertyGroupList = ref([])

// Narrows every group's field grid to the labels that match; the items read it
// through FIELD_SEARCH_KEY, so the filter reaches fields the list owns.
const fieldSearch = ref('')
provide(FIELD_SEARCH_KEY, fieldSearch)

const horizontalTabs = computed(() => {
  return props.assetConfigInfo.property
})

const propertyTabs = computed(() => {
  const properties = propertyGroupList.value.filter(
    (g) => (horizontalTabs.value || []).indexOf(g.model) >= 0 && g.type !== 'EoslPropertyGroupRest'
  )
  return properties.map((p) => ({
    formData: { ...p },
    type: p.model,
    title: __tc(p.model),
    key: p.model,
  }))
})

// Keyed by the group's `model` as the API names it (see propertyTabs above).
// Unmapped (vendor-specific) groups fall back to the generic glyph.
const GROUP_ICONS = {
  hardware_property_group: 'hard-drive',
  computer_property_group: 'monitor',
  software_property_group: 'app-window',
  snmp_property_group: 'ethernet-port',
  mobile_device_property_group: 'mobile-android',
}
const groupIcon = (type) => GROUP_ICONS[type] || 'file-text'

// Operating-system facts of the computer group; everything else in it is the
// machine itself (CPU, memory, disk, domain…).
const OS_PARAMS = [
  'osName',
  'osVersion',
  'servicePackName',
  'osLicenceKey',
  'osManufacturer',
  'osArchitecture',
  'activationStatus',
  'displayVersion',
  'buildNo',
]
const SUBGROUPS = {
  [COMPUTER_PROPERTY_GROUP]: [
    {
      id: 'computer',
      icon: 'monitor',
      title: tc('computer'),
      editTitle: t('edit_type', { type: __t(COMPUTER_PROPERTY_GROUP) }),
      match: (field) => !OS_PARAMS.includes(field.paramName),
      customFields: true,
      wide: true,
    },
    {
      id: 'os',
      icon: 'app-window',
      title: t('os'),
      editTitle: t('edit_type', { type: t('os_properties') }),
      match: (f) => OS_PARAMS.includes(f.paramName),
      // Drawn in the grid cell beside Hardware rather than in its own section.
      aside: true,
    },
  ],
}
const subgroupsOf = (type) => SUBGROUPS[type]
const isSplit = (type) => !!subgroupsOf(type)
const subgroupFields = (fieldDetails, sub) => ({
  ...fieldDetails,
  fields: (fieldDetails.fields || []).filter(sub.match),
})

// Which card of a split group opened the shared edit form, per group; the
// list's drawer takes its title, field set and custom-field block from it.
const editingCard = ref({})
const beginEdit = (tab, card, item, edit) => {
  editingCard.value = { ...editingCard.value, [tab.type]: card }
  edit(item)
}
const NO_SCOPE = { title: '', match: null, customFields: true }
const editScopeOf = (tab) => {
  const card = editingCard.value[tab.type]
  if (!card || !isSplit(tab.type)) return NO_SCOPE
  return { title: card.editTitle, match: card.match, customFields: !!card.customFields }
}

// The cards a group draws: its sub-sections, or one card holding every field.
const cardsOf = (tab) =>
  subgroupsOf(tab.type) || [
    {
      id: tab.type,
      icon: groupIcon(tab.type),
      title: tab.title,
      match: () => true,
      customFields: true,
    },
  ]

// Plain groups pair up two to a row; a split group (Computer | OS) comes last
// with its Computer card on a full row and its OS card parked beside Hardware.
const plainTabs = computed(() => propertyTabs.value.filter((tab) => !isSplit(tab.type)))
const splitTabs = computed(() => propertyTabs.value.filter((tab) => isSplit(tab.type)))
const osSlot = ref(null)

// Cells in the paired rows: the plain groups plus the OS slot when there is one.
const pairedCellCount = computed(() => plainTabs.value.length + (splitTabs.value.length ? 1 : 0))
const asideWide = computed(() => splitTabs.value.length > 0 && pairedCellCount.value % 2 === 1)

// The last plain card of an odd count stretches so no row is left half empty;
// with an OS slot it is the slot that sits last, so the plain cards stay narrow.
const isWide = (type) => {
  if (isSplit(type)) return true
  if (splitTabs.value.length) return false
  const singles = plainTabs.value
  return singles.length % 2 === 1 && singles[singles.length - 1].type === type
}

// Field columns per card (a 12-unit span): four across a full row, else two.
const colSizeOf = (type, card) => {
  if (!isSplit(type)) return isWide(type) ? 3 : 6
  if (card?.aside) return asideWide.value ? 3 : 6
  return card?.wide ? 3 : 6
}

const getSupportData = async () => {
  if (!props.resourceId || !assetTypeId.value) {
    loading.value = false
    return
  }
  try {
    const propertyGroups = await getPropertyGroupApi(props.moduleName, props.resourceId)
    propertyGroupList.value = propertyGroups.assetPropertyGroupList
    emit('property-group-loaded', propertyGroupList.value)
  } finally {
    loading.value = false
  }
}

const fetchData = (type, criterias, limit, offset) => {
  if (!type) return
  return searchAssetPropertiesApi(
    props.moduleName,
    props.resourceId,
    type,
    limit,
    offset,
    criterias
  )
}

const { updatePropertyGroup } = usePropertyGroupUpdate({
  moduleName: () => props.moduleName,
  resource: () => props.resource,
  onRefresh: (tabs) => emit('refresh', tabs),
})

// The Overview's summary cards read the computer group, so they hear about a
// save without re-fetching the whole tab.
const updateData = (type, data) =>
  updatePropertyGroup(data).then((saved) => {
    emit('property-group-updated', { type, data: saved })
    return saved
  })

onMounted(() => {
  getSupportData()
})
</script>

<style scoped>
/* While searching, a group whose every field filtered itself out has nothing
   to say; hide it instead of leaving an empty card. */
.pt-section.pt-filtering:not(:has(.property-field)) {
  display: none;
}

/* The slot only takes a grid cell once the OS card has landed in it. */
.pt-os-slot:empty {
  display: none;
}
</style>
