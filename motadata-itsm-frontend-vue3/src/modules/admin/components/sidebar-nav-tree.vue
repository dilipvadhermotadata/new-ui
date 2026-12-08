<template>
  <!-- One Ant inline menu per super-group. Extracted from admin-sidebar so the default
       nav and the search-results nav can be two independent instances: the default one
       stays mounted (v-show) while searching, so returning to it is a display toggle
       rather than a full re-mount of every menu node. All state (open-keys, active,
       highlight query) is passed in — this component is pure presentation. -->
  <div v-for="group in groups" :key="group.key" class="admin-sidebar__group">
    <div class="admin-sidebar__group-label">{{ group.label }}</div>

    <MMenu
      mode="inline"
      :inline-indent="0"
      class="admin-sidebar__menu"
      :open-keys="getOpenKeys(group)"
      @openChange="(keys) => emit('open-change', group.key, keys)"
    >
      <template v-for="category in group.categories" :key="category.key">
        <!-- Category whose only item restates its own heading (e.g. Service Catalog ›
             Service Catalog) — render it flat as a top-level leaf, no submenu. -->
        <MMenuItem v-if="soloItem(category)" :key="`solo-${category.key}`">
          <FlotoLink
            :to="soloItem(category).action"
            class="admin-sidebar__link"
            :class="{ 'is-active': isActive(soloItem(category)) }"
            :data-nav-target="nodeKey(soloItem(category))"
            @click="
              emit(
                'record-open',
                soloItem(category).key,
                soloItem(category).title,
                nodeKey(soloItem(category))
              )
            "
          >
            <MIcon :name="soloItem(category).icon" size="md" class="admin-sidebar__item-icon" />
            <MarkedContent
              class="admin-sidebar__cat-title"
              :title="category.heading"
              :text="query"
              :content="category.heading"
            />
          </FlotoLink>
        </MMenuItem>

        <MSubMenu v-else :key="category.key" :menu-key="category.key">
          <template #title>
            <span class="admin-sidebar__row">
              <MIcon
                v-if="category.iconProps?.name"
                :name="category.iconProps.name"
                size="md"
                class="admin-sidebar__item-icon"
              />
              <MarkedContent
                class="admin-sidebar__cat-title"
                :text="query"
                :content="category.heading"
              />
            </span>
            <MIcon name="chevron-right" class="admin-sidebar__chevron" />
          </template>

          <template v-for="item in category.items">
            <!-- leaf item -->
            <MMenuItem v-if="!hasChildren(item)" :key="item.key || item.title">
              <FlotoLink
                :to="item.action"
                class="admin-sidebar__link"
                :class="{ 'is-active': isActive(item) }"
                :data-nav-target="item.key || item.title"
                @click="emit('record-open', item.key, item.title, nodeKey(item))"
              >
                <MIcon :name="item.icon" size="md" class="admin-sidebar__item-icon" />
                <MarkedContent :title="item.title" :text="query" :content="item.title" />
              </FlotoLink>
            </MMenuItem>

            <!-- item with its own nested sub-sections -->
            <MSubMenu v-else :key="item.key || item.title" :menu-key="item.key || item.title">
              <template #title>
                <span class="admin-sidebar__row" :data-nav-target="item.key || item.title">
                  <MIcon :name="item.icon" size="md" class="admin-sidebar__item-icon" />
                  <MarkedContent :title="item.title" :text="query" :content="item.title" />
                </span>
                <MIcon name="chevron-right" class="admin-sidebar__chevron" />
              </template>

              <template v-for="child in item.children">
                <!-- leaf sub-item -->
                <MMenuItem v-if="!hasChildren(child)" :key="child.key || child.title">
                  <FlotoLink
                    :to="child.action"
                    class="admin-sidebar__link"
                    :class="{ 'is-active': isActive(child) }"
                    :data-nav-target="child.key || child.title"
                    @click="emit('record-open', item.key, child.title, nodeKey(child))"
                  >
                    <MarkedContent :title="child.title" :text="query" :content="child.title" />
                  </FlotoLink>
                </MMenuItem>

                <!-- sub-item with its own nested sections (3rd level) -->
                <MSubMenu
                  v-else
                  :key="child.key || child.title"
                  :menu-key="child.key || child.title"
                >
                  <template #title>
                    <MarkedContent
                      class="admin-sidebar__row"
                      :data-nav-target="child.key || child.title"
                      :title="child.title"
                      :text="query"
                      :content="child.title"
                    />
                    <MIcon name="chevron-right" class="admin-sidebar__chevron" />
                  </template>
                  <MMenuItem
                    v-for="grandchild in child.children"
                    :key="grandchild.key || grandchild.title"
                  >
                    <FlotoLink
                      :to="grandchild.action"
                      class="admin-sidebar__link"
                      :class="{ 'is-active': isActive(grandchild) }"
                      :data-nav-target="grandchild.key || grandchild.title"
                      @click="emit('record-open', item.key, grandchild.title, nodeKey(grandchild))"
                    >
                      <MarkedContent
                        :title="grandchild.title"
                        :text="query"
                        :content="grandchild.title"
                      />
                    </FlotoLink>
                  </MMenuItem>
                </MSubMenu>
              </template>
            </MSubMenu>
          </template>
        </MSubMenu>
      </template>
    </MMenu>
  </div>
</template>

<script setup>
import MarkedContent from './marked-content.vue'
defineOptions({ name: 'SidebarNavTree' })

defineProps({
  // Super-groups → categories → items to render.
  groups: { type: Array, required: true },
  // Highlight term (empty in the default tree; the live filter in the search tree).
  query: { type: String, default: '' },
  // (group) => open submenu keys for that group's MMenu.
  getOpenKeys: { type: Function, required: true },
  // (node) => whether the node points at the active route.
  isActive: { type: Function, required: true },
})

const emit = defineEmits(['open-change', 'record-open'])

const hasChildren = (node) => !!(node.children && node.children.length)
const nodeKey = (node) => node.key || node.title

// A category whose one and only item just restates the heading adds a pointless
// nesting level — return that item so it can be rendered flat instead.
const soloItem = (category) => {
  const [only, ...rest] = category.items || []
  if (rest.length || !only || hasChildren(only)) return null
  return only.title === category.heading ? only : null
}
</script>
