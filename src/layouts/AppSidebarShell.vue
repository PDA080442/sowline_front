<template>
  <aside
    class="app-sidebar-shell"
    :class="{
      'app-sidebar-shell--expanded': isExpandedVisual,
      'app-sidebar-shell--mobile': mobileMode,
      'app-sidebar-shell--mobile-open': mobileMode && mobileOpen,
    }"
    :style="shellStyle"
    aria-label="Навигация приложения"
    :aria-expanded="isExpandedVisual"
    :aria-hidden="mobileMode && !mobileOpen ? true : undefined"
  >
    <div class="app-sidebar-shell__inner">
      <button
        v-if="!mobileMode"
        type="button"
        class="app-sidebar-shell__toggle"
        :aria-expanded="isExpandedVisual"
        :aria-label="isExpandedVisual ? 'Свернуть меню' : 'Развернуть меню'"
        @click="toggleExpanded"
      >
        <v-icon :icon="isExpandedVisual ? 'mdi-chevron-left' : 'mdi-chevron-right'" size="18" />
      </button>
      <slot />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, inject, onMounted, onUnmounted, provide, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    expandedWidth?: number
    collapsedWidth?: number
    mobileMode?: boolean
    mobileOpen?: boolean
  }>(),
  {
    expandedWidth: 260,
    collapsedWidth: 72,
    mobileMode: false,
    mobileOpen: false,
  },
)

const emit = defineEmits<{
  navigate: []
}>()

const LARGE_QUERY = '(min-width: 1280px)'
const preferExpanded = ref(typeof window !== 'undefined' && window.matchMedia(LARGE_QUERY).matches)
const userOverride = ref<boolean | null>(null)
const closeMobileNav = inject<(() => void) | undefined>('closeMobileNav', undefined)

const isExpanded = computed(() => userOverride.value ?? preferExpanded.value)

const isExpandedVisual = computed(
  () => props.mobileMode || isExpanded.value || (props.mobileMode && props.mobileOpen),
)

const toggleExpanded = () => {
  userOverride.value = !isExpandedVisual.value
}

let largeQuery: MediaQueryList | null = null
const onLargeChange = (event: MediaQueryListEvent) => {
  preferExpanded.value = event.matches
  userOverride.value = null
}

onMounted(() => {
  largeQuery = window.matchMedia(LARGE_QUERY)
  preferExpanded.value = largeQuery.matches
  largeQuery.addEventListener('change', onLargeChange)
})

onUnmounted(() => {
  largeQuery?.removeEventListener('change', onLargeChange)
})

provide('sidebarExpanded', isExpandedVisual)

const shellStyle = computed(() => {
  if (props.mobileMode) {
    return {
      '--sidebar-collapsed-width': '100%',
      '--sidebar-expanded-width': '100%',
    }
  }

  return {
    '--sidebar-collapsed-width': `${props.collapsedWidth}px`,
    '--sidebar-expanded-width': `${props.expandedWidth}px`,
  }
})

// Expose for sidebar nav clicks — parent listens via @navigate on shell
defineExpose({
  notifyNavigate: () => {
    closeMobileNav?.()
    emit('navigate')
  },
})
</script>

<style scoped>
.app-sidebar-shell {
  flex-shrink: 0;
  width: var(--sidebar-collapsed-width);
  min-height: 100vh;
  overflow: hidden;
  border-right: 1px solid #e7e5e4;
  background: #f5f5f4;
  transition: width 0.25s ease;
}

.app-sidebar-shell--expanded {
  width: var(--sidebar-expanded-width);
}

.app-sidebar-shell--mobile {
  width: 100% !important;
  min-height: 100dvh;
  border-right: none;
}

.app-sidebar-shell--mobile .app-sidebar-shell__inner {
  width: 100% !important;
}

.app-sidebar-shell__inner {
  position: relative;
  width: var(--sidebar-collapsed-width);
  min-height: 100%;
  transition: width 0.25s ease;
}

.app-sidebar-shell__toggle {
  position: absolute;
  top: 12px;
  right: 8px;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 1px solid #e7e5e4;
  border-radius: 8px;
  background: #ffffff;
  color: #44403c;
  cursor: pointer;
}

.app-sidebar-shell--expanded .app-sidebar-shell__inner {
  width: var(--sidebar-expanded-width);
}

.app-sidebar-shell--mobile.app-sidebar-shell--expanded :deep(.workspace-sidebar__inner),
.app-sidebar-shell--mobile :deep(.workspace-sidebar__inner) {
  align-items: stretch;
  padding: 16px 12px;
}

.app-sidebar-shell--mobile :deep(.app-sidebar__collapsible) {
  margin-left: 0 !important;
  width: 100%;
}

.app-sidebar-shell--mobile :deep(.workspace-sidebar__section-label),
.app-sidebar-shell--mobile :deep(.app-sidebar__expandable),
.app-sidebar-shell--mobile :deep(.v-list-item-title),
.app-sidebar-shell--mobile :deep(.v-list-item__content) {
  display: revert !important;
}

.app-sidebar-shell--mobile :deep(.v-list-item) {
  display: flex !important;
  justify-content: flex-start !important;
  padding-inline: 12px !important;
  grid-template-columns: unset !important;
}

.app-sidebar-shell--mobile :deep(.workspace-sidebar__profile) {
  justify-content: flex-start;
  padding: 10px 12px;
  border: 1px solid #e7e5e4;
  background: #ffffff;
}

.app-sidebar-shell--expanded :deep(.workspace-sidebar__inner) {
  padding: 16px 6px 16px;
}

.app-sidebar-shell--expanded :deep(.app-sidebar__collapsible) {
  margin-left: 0;
}

.app-sidebar-shell--expanded :deep(.workspace-sidebar__profile) {
  padding: 8px 6px;
}

.app-sidebar-shell--expanded :deep(.workspace-sidebar__section-label) {
  padding: 0 2px 8px;
}

.app-sidebar-shell :deep(.v-list) {
  width: 100%;
  padding: 0;
  background: transparent !important;
  box-shadow: none !important;
}

.app-sidebar-shell :deep(.v-list-item) {
  border-radius: 8px;
}

.app-sidebar-shell :deep(.v-list-item--active) {
  background: var(--sl-primary-soft);
  color: var(--sl-primary);
}

.app-sidebar-shell :deep(.v-list-item__overlay) {
  opacity: 0;
}

/* Collapsed layout (desktop only) */
.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__inner) {
  align-items: center;
  padding: 16px 8px 12px;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.app-sidebar__collapsible) {
  width: 100%;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: visible;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__section-label),
.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.app-sidebar__expandable),
.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item-title),
.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item__content) {
  display: none !important;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__section) {
  margin-bottom: 2px;
  width: 100%;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__section-divider) {
  margin: 4px 0;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item) {
  display: flex !important;
  justify-content: center;
  align-items: center;
  min-height: 40px;
  width: 100%;
  padding: 8px 0 !important;
  grid-template-columns: unset !important;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item__prepend) {
  display: flex !important;
  justify-content: center;
  align-items: center;
  width: auto !important;
  margin-inline: 0 !important;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item__prepend .v-icon) {
  font-size: 22px;
  opacity: 1;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item__append) {
  display: none;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__profile) {
  justify-content: center;
  width: 100%;
  margin-top: 8px;
  padding: 0;
  border: none;
  background: transparent;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.workspace-sidebar__profile-avatar) {
  width: 36px !important;
  height: 36px !important;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item) {
  position: relative;
}

.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item:hover::after),
.app-sidebar-shell:not(.app-sidebar-shell--expanded):not(.app-sidebar-shell--mobile)
  :deep(.v-list-item:focus-visible::after) {
  content: attr(aria-label);
  position: absolute;
  left: calc(100% + 8px);
  top: 50%;
  z-index: 5;
  transform: translateY(-50%);
  padding: 6px 10px;
  border-radius: 8px;
  background: #1c1917;
  color: #ffffff;
  font-size: 0.75rem;
  line-height: 1.2;
  white-space: nowrap;
  pointer-events: none;
}
</style>
