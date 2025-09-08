<template>
  <div class="selection-indicators">
    <!-- Indicador de seleção de objeto -->
    <v-chip
      v-if="editMode && editorStore.hasSelection && !editorStore.isEditingSidebarOpen"
      color="success"
      class="mb-4 ml-4"
      variant="elevated"
    >
      <v-icon start>mdi-cursor-pointer</v-icon>
      Selecionado: {{ editorStore.selectedObject?.celula.nome }}
      <v-icon start class="ml-2">mdi-gesture-double-tap</v-icon>
      Double-click na célula para editar
      <v-icon 
        end 
        @click="editorStore.clearSelection()"
        class="ml-2 cursor-pointer"
      >
        mdi-close
      </v-icon>
    </v-chip>

    <!-- Indicador de edição ativa -->
    <v-chip
      v-if="editMode && editorStore.hasSelection && editorStore.isEditingSidebarOpen"
      color="primary"
      class="mb-4 ml-4"
      variant="elevated"
    >
      <v-icon start>mdi-pencil</v-icon>
      Editando: {{ editorStore.selectedObject?.celula.nome }}
    </v-chip>

    <!-- Indicador de área selecionada -->
    <v-chip
      v-if="editMode && areaSelectionActive && selectedArea"
      :color="hasObjectsInSelectedArea ? 'error' : (isAreaSelectionValid ? 'success' : 'warning')"
      class="mb-4 ml-4"
      variant="elevated"
    >
      <v-icon start>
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
        @click="$emit('clearAreaSelection')"
        class="ml-2 cursor-pointer"
      >
        mdi-close
      </v-icon>
    </v-chip>

    <!-- Indicador de salvamento -->
    <v-chip
      v-if="salvandoPosicao"
      color="warning"
      class="mb-4 ml-4"
      variant="elevated"
    >
      <v-progress-circular indeterminate size="16" class="mr-2" />
      Salvando posição no servidor...
    </v-chip>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useEditorStore } from '../stores/editorStore'

interface Props {
  editMode: boolean
  areaSelectionActive: boolean
  selectedArea: {startX: number, startY: number, endX: number, endY: number} | null
  isAreaSelectionValid: boolean
  hasObjectsInSelectedArea: boolean
  objectsCount: number
  salvandoPosicao: boolean
}

const props = defineProps<Props>()

defineEmits<{
  clearAreaSelection: []
}>()

const editorStore = useEditorStore()

const areaWidth = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endX - props.selectedArea.startX) + 1
})

const areaHeight = computed(() => {
  if (!props.selectedArea) return 0
  return Math.abs(props.selectedArea.endY - props.selectedArea.startY) + 1
})
</script>

<style scoped>
.cursor-pointer {
  cursor: pointer;
}
</style>