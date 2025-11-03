<script setup lang="ts">
import { ref, computed } from 'vue'
import NavigationBreadcrumb from './NavigationBreadcrumb.vue'
import WarehouseToolbar from './WarehouseToolbar.vue'
import SelectionIndicators from './SelectionIndicators.vue'

// Estado local para modo de edição
const modoEdicaoAtivo = ref(false)

export interface ToolbarConfig {
  showImportExport?: boolean
  showEditMode?: boolean
  showCreateControls?: boolean
  customActions?: Array<{
    label: string
    icon: string
    color: string
    action: string
  }>
}

export interface SelectionConfig {
  show?: boolean
  editMode?: boolean
  areaSelectionActive?: boolean
  selectedArea?: any
  isAreaSelectionValid?: boolean
  hasObjectsInSelectedArea?: boolean
  objectsCount?: number
  salvandoPosicao?: boolean
}

const props = defineProps<{
  title: string
  subtitle?: string
  icon: string
  hasData: boolean
  loading?: boolean
  error?: string | null
  toolbarConfig?: ToolbarConfig
  selectionConfig?: SelectionConfig
}>()

const emit = defineEmits<{
  // Toolbar events
  openImportDialog: []
  cancelImport: []
  confirmImport: []
  exportLayout: []
  editModeToggle: [enabled: boolean]
  createStreet: []
  createBuilding: []
  deleteObjects: []
  customAction: [action: string]

  // Selection events
  clearAreaSelection: []

  // Retry event
  retry: []
}>()

const toolbarConfigWithDefaults = computed(() => ({
  showImportExport: false,
  showEditMode: false,
  showCreateControls: false,
  customActions: [],
  ...props.toolbarConfig
}))

const selectionConfigWithDefaults = computed(() => ({
  show: false,
  editMode: false,
  areaSelectionActive: false,
  selectedArea: null,
  isAreaSelectionValid: false,
  hasObjectsInSelectedArea: false,
  objectsCount: 0,
  salvandoPosicao: false,
  ...props.selectionConfig
}))

const handleCustomAction = (action: string) => {
  emit('customAction', action)
}

const toggleModoEdicao = () => {
  modoEdicaoAtivo.value = !modoEdicaoAtivo.value
  emit('editModeToggle', modoEdicaoAtivo.value)
}
</script>

<template>
  <div class="base-visualizador">
    <!-- Breadcrumb de Navegação -->
    <NavigationBreadcrumb />


    <!-- Toolbar Principal -->
    <div v-if="!loading && !error" class="mb-4">
      <div class="d-flex flex-wrap gap-2">
        <!-- Botão Modo Edição -->
        <v-btn
          v-if="toolbarConfigWithDefaults.showEditMode"
          :color="modoEdicaoAtivo ? 'success' : 'secondary'"
          class="mb-2"
          :prepend-icon="modoEdicaoAtivo ? 'mdi-pencil-off' : 'mdi-pencil'"
          @click="toggleModoEdicao"
        >
          {{ modoEdicaoAtivo ? 'Sair do Modo Edição' : 'Modo Edição' }}
        </v-btn>

        <!-- Custom Actions -->
        <v-btn
          v-for="action in toolbarConfigWithDefaults.customActions"
          :key="action.action"
          :color="action.color"
          class="mb-2"
          :prepend-icon="action.icon"
          @click="handleCustomAction(action.action)"
        >
          {{ action.label }}
        </v-btn>
      </div>
    </div>

    <!-- Indicadores de Seleção (removido temporariamente) -->

    <!-- Loading State -->
    <v-container v-if="loading" class="text-center py-12">
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      />
      <p class="mt-4 text-h6">Carregando...</p>
    </v-container>

    <!-- Error State -->
    <v-container v-else-if="error" class="text-center py-12">
      <v-alert type="error" class="mb-4">
        {{ error }}
      </v-alert>
      <v-btn
        color="primary"
        variant="outlined"
        @click="$emit('retry')"
      >
        Tentar Novamente
      </v-btn>
    </v-container>

    <!-- Conteúdo Principal -->
    <v-container v-else fluid>
      <v-row justify="center">
        <v-col cols="12">
          <slot name="content" :hasData="hasData" />
        </v-col>
      </v-row>
    </v-container>

    <!-- Sidebars -->
    <slot name="sidebars" />

    <!-- Dialogs -->
    <slot name="dialogs" />
  </div>
</template>

<style scoped>
.base-visualizador {
  width: 100%;
  height: 100%;
}
</style>