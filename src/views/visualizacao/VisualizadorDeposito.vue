<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import VisualPlantaKonva from './components/VisualPlantaKonva.vue'
import DialogImportarLayout from './components/DialogImportarLayout.vue'
import EditingSidebar from './components/EditingSidebar.vue'
import WarehouseToolbar from './components/WarehouseToolbar.vue'
import SelectionIndicators from './components/SelectionIndicators.vue'
import ObjectDeletionDialog from './components/ObjectDeletionDialog.vue'
import { useEditorStore } from './stores/editorStore'
import { useWarehouseData } from './composables/useWarehouseData'
import { useLayoutManagement } from './composables/useLayoutManagement'
import { useAreaSelection } from './composables/useAreaSelection'
import { useObjectManagement } from './composables/useObjectManagement'

// Rota e ID do depósito
const route = useRoute()
const id = route.params.id

// Editor Store
const editorStore = useEditorStore()

// Composables
const { nomeDeposito, celulas, celulasOriginais, carregando, erro, recarregarEstrutura } = useWarehouseData(id)
const { dialogImportar, processarCSV, cancelarImportacao, confirmarImportacao, exportarCSV } = useLayoutManagement(id, celulas, celulasOriginais)
const { 
  areaSelectionActive, 
  selectedArea, 
  isAreaSelectionValid, 
  creationMode, 
  deletionMode,
  hasObjectsInSelectedArea, 
  objetosParaExcluir,
  handleAreaSelection,
  clearAreaSelection,
  getSelectedAreaPositions
} = useAreaSelection(celulas)
const { 
  salvandoPosicao,
  dialogExcluirObjetos, 
  atualizarCoordenadas, 
  handleCellMoved, 
  handleObjectCreated, 
  confirmarExclusao 
} = useObjectManagement(id, celulas, recarregarEstrutura)

// Estados locais
const editMode = ref(false)
const visualPlantaKonvaRef = ref<any>(null)

// Computed properties
const celulasVisiveis = computed(() => celulas.value.filter(c => c.tipo !== 'vazio'))
const hasData = computed(() => celulas.value.length > 0)
const canCreateObjects = computed(() => areaSelectionActive.value && isAreaSelectionValid.value)
const canDeleteObjects = computed(() => areaSelectionActive.value && hasObjectsInSelectedArea.value)

// Funções do modo de edição
const alternarModoEdicao = () => {
  editMode.value = !editMode.value
  editorStore.setEditMode(editMode.value)
}

// Sincronizar mudanças do editorStore com o estado local
watch(() => editorStore.isEditMode, (newValue) => {
  editMode.value = newValue
})

// Limpar seleção quando sair do modo de edição
watch(editMode, (newValue) => {
  if (!newValue) {
    editorStore.clearSelection()
    editorStore.clearHover()
  }
})

// Funções para criação de objetos
const iniciarCriacaoRua = () => {
  creationMode.value = 'rua'
  editorStore.openCreateSidebar('rua', getSelectedAreaPositions())
}

const iniciarCriacaoPredio = () => {
  creationMode.value = 'predio'
  editorStore.openCreateSidebar('predio', getSelectedAreaPositions())
}

const iniciarExclusao = () => {
  deletionMode.value = true
  dialogExcluirObjetos.value = true
}

// Limpar seleção incluindo o componente Konva
const clearAreaSelectionWithKonva = () => {
  clearAreaSelection()
  if (visualPlantaKonvaRef.value) {
    visualPlantaKonvaRef.value.clearPersistentSelection()
  }
}

// Funções para lidar com eventos
const handleObjectCreatedEvent = async (type: 'rua' | 'predio', name: string) => {
  clearAreaSelectionWithKonva()
  await handleObjectCreated(type, name)
}

const handleConfirmExclusao = async () => {
  await confirmarExclusao(objetosParaExcluir.value)
  clearAreaSelectionWithKonva()
}

const cancelarExclusao = () => {
  dialogExcluirObjetos.value = false
  deletionMode.value = false
}

</script>

<template>
  <div class="visualizador-deposito">
    <!-- Toolbar Principal -->
    <WarehouseToolbar 
      :hasData="hasData"
      :editMode="editMode"
      :canCreateObjects="canCreateObjects"
      :canDeleteObjects="canDeleteObjects"
      @openImportDialog="dialogImportar = true"
      @cancelImport="cancelarImportacao"
      @confirmImport="confirmarImportacao"
      @exportLayout="exportarCSV"
      @toggleEditMode="alternarModoEdicao"
      @createStreet="iniciarCriacaoRua"
      @createBuilding="iniciarCriacaoPredio"
      @deleteObjects="iniciarExclusao"
    />

    <!-- Indicadores de Seleção -->
    <SelectionIndicators 
      :editMode="editMode"
      :areaSelectionActive="areaSelectionActive"
      :selectedArea="selectedArea"
      :isAreaSelectionValid="isAreaSelectionValid"
      :hasObjectsInSelectedArea="hasObjectsInSelectedArea"
      :objectsCount="objetosParaExcluir.length"
      :salvandoPosicao="salvandoPosicao"
      @clearAreaSelection="clearAreaSelectionWithKonva"
    />

    <!-- Canvas Konva -->
    <v-container fluid>
      <v-row justify="center">
        <v-col cols="12" md="10">
          <VisualPlantaKonva 
            ref="visualPlantaKonvaRef"
            v-if="celulas.length > 0"
            :celulas="celulas"
            :hasObjectsInSelectedArea="hasObjectsInSelectedArea"
            @cellMoved="handleCellMoved" 
            @areaSelected="handleAreaSelection"
            @areaCleared="clearAreaSelectionWithKonva" 
          />
        </v-col>
      </v-row>
    </v-container>

    <!-- Dialogs -->
    <DialogImportarLayout
      :open="dialogImportar"
      @onClose="dialogImportar = false"
      @onPreview="processarCSV"
    />

    <ObjectDeletionDialog 
      v-model:open="dialogExcluirObjetos"
      :objetosParaExcluir="objetosParaExcluir"
      @cancel="cancelarExclusao"
      @confirm="handleConfirmExclusao"
    />

    <!-- Sidebar de Edição -->
    <EditingSidebar 
      :celulas="celulas" 
      @updateCoordinates="atualizarCoordenadas" 
      @objectCreated="handleObjectCreatedEvent"
    />
  </div>
</template>
  
