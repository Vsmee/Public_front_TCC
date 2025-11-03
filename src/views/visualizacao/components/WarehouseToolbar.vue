<script setup lang="ts">
import { ref, computed } from 'vue'
import {
  FolderIcon,
  ClockIcon,
  FlameIcon,
  AlertCircleIcon,
  EditIcon,
  RoadIcon,
  BuildingIcon,
  TrashIcon,
  UploadIcon,
  CheckIcon,
  XIcon,
  DownloadIcon,
  ChevronDownIcon
} from 'vue-tabler-icons'

// Props para configurar quais elementos da toolbar mostrar
interface Props {
  // Flags de exibição
  showFileMenu?: boolean
  showHistorico?: boolean
  showMapaCalor?: boolean
  showAlertas?: boolean
  showEditMode?: boolean
  showCreateButtons?: boolean  // Controla se mostra botões Criar Rua/Prédio/Excluir

  // Estados dos botões
  hasData?: boolean
  editMode?: boolean
  modoHistorico?: boolean
  mapaCalorAtivo?: boolean
  alertasAtivo?: boolean
  totalAlertas?: number

  // Estados de edição (para botões específicos)
  canCreateObjects?: boolean
  canDeleteObjects?: boolean
  areaSelectionActive?: boolean
  selectedArea?: {startX: number, startY: number, endX: number, endY: number} | null
  isAreaSelectionValid?: boolean
  hasObjectsInSelectedArea?: boolean
  objectsCount?: number
  salvandoPosicao?: boolean

  // Labels customizados para botões de criação (específico do depósito)
  createButtonLabel1?: string
  createButtonLabel2?: string
  createButtonIcon1?: any
  createButtonIcon2?: any
}

const props = withDefaults(defineProps<Props>(), {
  showFileMenu: false,
  showHistorico: false,
  showMapaCalor: false,
  showAlertas: false,
  showEditMode: false,
  showCreateButtons: false,
  hasData: false,
  editMode: false,
  modoHistorico: false,
  mapaCalorAtivo: false,
  alertasAtivo: false,
  totalAlertas: 0,
  canCreateObjects: false,
  canDeleteObjects: false,
  areaSelectionActive: false,
  selectedArea: null,
  isAreaSelectionValid: false,
  hasObjectsInSelectedArea: false,
  objectsCount: 0,
  salvandoPosicao: false,
  createButtonLabel1: 'Criar',
  createButtonLabel2: 'Criar'
})

// Emits padronizados
const emit = defineEmits<{
  openImportDialog: []
  cancelImport: []
  confirmImport: []
  exportLayout: []
  toggleHistorico: []
  toggleEditMode: []
  toggleMapaCalor: []
  toggleAlertas: []
  createObject1: [] // Rua no depósito
  createObject2: [] // Prédio no depósito
  deleteObjects: []
  clearAreaSelection: []
}>()

// Estado local
const arquivoMenuAberto = ref(false)

// Computed para indicadores de seleção (específico do modo edição do depósito)
const areaWidth = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endX - props.selectedArea.startX) + 1
})

const areaHeight = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endY - props.selectedArea.startY) + 1
})
</script>

<template>
  <div class="d-flex align-center toolbar-actions">
    <!-- Menu Arquivo -->
    <template v-if="showFileMenu">
      <v-menu offset-y v-model="arquivoMenuAberto">
        <template v-slot:activator="{ props: menuProps }">
          <v-btn
            v-bind="menuProps"
            :variant="arquivoMenuAberto ? 'tonal' : 'flat'"
            size="small"
            class="text-none toolbar-btn"
            :color="arquivoMenuAberto ? 'amber' : 'grey-lighten-2'"
          >
            <FolderIcon size="18" class="me-1" />
            Arquivo
            <ChevronDownIcon size="16" class="ms-1" />
          </v-btn>
        </template>
        <v-list density="compact">
          <v-list-item @click="emit('openImportDialog')">
            <template v-slot:prepend>
              <UploadIcon size="18" color="#1976d2" class="me-2" />
            </template>
            <v-list-item-title>Importar Planta Baixa</v-list-item-title>
          </v-list-item>

          <v-list-item
            v-if="hasData"
            @click="emit('confirmImport')"
          >
            <template v-slot:prepend>
              <CheckIcon size="18" color="#4caf50" class="me-2" />
            </template>
            <v-list-item-title>Confirmar Importação</v-list-item-title>
          </v-list-item>

          <v-list-item
            v-if="hasData"
            @click="emit('cancelImport')"
          >
            <template v-slot:prepend>
              <XIcon size="18" color="#f44336" class="me-2" />
            </template>
            <v-list-item-title>Cancelar Importação</v-list-item-title>
          </v-list-item>

          <v-divider class="my-1" />

          <v-list-item @click="emit('exportLayout')">
            <template v-slot:prepend>
              <DownloadIcon size="18" color="#9c27b0" class="me-2" />
            </template>
            <v-list-item-title>Exportar Layout</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>

      <v-divider vertical class="mx-2" style="height: 24px" />
    </template>

    <!-- Botão Histórico -->
    <v-btn
      v-if="showHistorico && !editMode"
      :variant="modoHistorico ? 'tonal' : 'flat'"
      :color="modoHistorico ? 'blue' : 'grey-lighten-2'"
      size="small"
      class="text-none toolbar-btn"
      @click="emit('toggleHistorico')"
    >
      <ClockIcon size="18" class="me-1" />
      Histórico
    </v-btn>

    <!-- Botão Mapa de Calor -->
    <v-btn
      v-if="showMapaCalor && !editMode"
      :variant="mapaCalorAtivo ? 'tonal' : 'flat'"
      :color="mapaCalorAtivo ? 'orange' : 'grey-lighten-2'"
      size="small"
      class="text-none toolbar-btn"
      @click="emit('toggleMapaCalor')"
    >
      <FlameIcon size="18" class="me-1" />
      Mapa de Calor
    </v-btn>

    <!-- Toggle Alertas -->
    <v-btn
      v-if="showAlertas && !editMode"
      :color="alertasAtivo ? 'warning' : 'grey-lighten-2'"
      variant="flat"
      size="small"
      class="text-none toolbar-btn"
      @click="emit('toggleAlertas')"
    >
      <AlertCircleIcon size="18" class="me-1" />
      Alertas
      <v-badge
        v-if="alertasAtivo && totalAlertas > 0"
        :content="totalAlertas"
        color="error"
        inline
        class="ms-1"
        dot
      />
    </v-btn>

    <!-- Divider antes do modo de edição (se algum dos botões acima foi exibido) -->
    <v-divider
      v-if="showEditMode && (showFileMenu || showHistorico || showMapaCalor || showAlertas)"
      vertical
      class="mx-2"
      style="height: 24px"
    />

    <!-- Botão Edição -->
    <v-btn
      v-if="showEditMode && !modoHistorico"
      :color="editMode ? 'info' : 'grey-lighten-2'"
      variant="flat"
      size="small"
      class="text-none toolbar-btn"
      @click="emit('toggleEditMode')"
    >
      <EditIcon size="18" class="me-1" />
      {{ editMode ? 'Sair Edição' : 'Edição' }}
    </v-btn>

    <!-- Botões de Edição (só aparecem quando editMode está ativo E showCreateButtons for true) -->
    <template v-if="editMode && showEditMode && showCreateButtons">
      <v-divider vertical class="mx-2" style="height: 24px" />

      <v-btn
        v-if="createButtonLabel1"
        variant="flat"
        size="small"
        color="primary"
        class="text-none toolbar-btn"
        :disabled="!canCreateObjects"
        @click="emit('createObject1')"
      >
        <component :is="createButtonIcon1 || RoadIcon" size="18" class="me-1" />
        {{ createButtonLabel1 }}
      </v-btn>

      <v-btn
        v-if="createButtonLabel2"
        variant="flat"
        size="small"
        color="secondary"
        class="text-none toolbar-btn"
        :disabled="!canCreateObjects"
        @click="emit('createObject2')"
      >
        <component :is="createButtonIcon2 || BuildingIcon" size="18" class="me-1" />
        {{ createButtonLabel2 }}
      </v-btn>

      <v-btn
        variant="flat"
        size="small"
        color="error"
        class="text-none toolbar-btn"
        :disabled="!canDeleteObjects"
        @click="emit('deleteObjects')"
      >
        <TrashIcon size="18" class="me-1" />
        Excluir
      </v-btn>

      <!-- Indicadores de Seleção (mesma linha) -->
      <v-divider vertical class="mx-2" style="height: 24px" />

      <!-- Indicador de área selecionada -->
      <v-chip
        v-if="areaSelectionActive && selectedArea"
        :color="hasObjectsInSelectedArea ? 'error' : (isAreaSelectionValid ? 'success' : 'warning')"
        variant="elevated"
        size="small"
      >
        <v-icon start size="small">
          {{ hasObjectsInSelectedArea ? 'mdi-delete' : (isAreaSelectionValid ? 'mdi-check-circle' : 'mdi-alert-circle') }}
        </v-icon>

        <span v-if="selectedArea.startX === selectedArea.endX && selectedArea.startY === selectedArea.endY">
          <span v-if="hasObjectsInSelectedArea">
            Célula com objetos: ({{ selectedArea.startX }}, {{ selectedArea.startY }}) - {{ objectsCount }} objeto(s)
          </span>
          <span v-else>
            Célula {{ isAreaSelectionValid ? 'válida' : 'inválida' }}: ({{ selectedArea.startX }}, {{ selectedArea.startY }})
          </span>
        </span>

        <span v-else>
          <span v-if="hasObjectsInSelectedArea">
            Área com objetos: {{ areaWidth }}x{{ areaHeight }} células - {{ objectsCount }} objeto(s)
          </span>
          <span v-else>
            Área {{ isAreaSelectionValid ? 'válida' : 'inválida' }}: {{ areaWidth }}x{{ areaHeight }} células
          </span>
        </span>

        <v-icon
          end
          size="small"
          @click="emit('clearAreaSelection')"
          class="ml-2 cursor-pointer"
        >
          mdi-close
        </v-icon>
      </v-chip>

      <!-- Indicador de salvamento -->
      <v-chip
        v-if="salvandoPosicao"
        color="warning"
        variant="elevated"
        size="small"
        class="ml-2"
      >
        <v-progress-circular indeterminate size="14" class="mr-2" />
        Salvando posição...
      </v-chip>
    </template>
  </div>
</template>

<style scoped>
.toolbar-actions {
  gap: 4px;
}

.toolbar-btn {
  min-width: auto !important;
  letter-spacing: normal;
  font-weight: 500;
  transition: all 0.2s ease;
}

.toolbar-btn:hover {
  background-color: rgba(0, 0, 0, 0.04);
}

.cursor-pointer {
  cursor: pointer;
}
</style>
