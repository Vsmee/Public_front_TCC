<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEditorStore } from '../stores/editorStore'

const props = defineProps<{
  celulas: {
    tipo: 'rua' | 'predio' | 'vazio'
    nome: string
    x: number
    y: number
  }[]
  hasObjectsInSelectedArea?: boolean
}>()

const emit = defineEmits<{
  cellMoved: [cellIndex: number, newX: number, newY: number, originalX: number, originalY: number]
  areaSelected: [startX: number, startY: number, endX: number, endY: number]
  areaCleared: []
}>()

// Função para limpar seleção persistente (chamada externamente)
const clearPersistentSelection = () => {
  selectedAreaPersistent.value = null
}

// Expor função para o componente pai
defineExpose({
  clearPersistentSelection
})

const editorStore = useEditorStore()

// Estados para drag and drop
const isDragging = ref(false)
const draggedCell = ref<{ index: number; originalX: number; originalY: number } | null>(null)
const showConfirmDialog = ref(false)
const pendingMove = ref<{ cellIndex: number; newX: number; newY: number; originalX: number; originalY: number } | null>(null)

// Estados para controle de cliques (não é double-click tradicional)
// É: 1º clique = seleciona, 2º clique = abre menu (independente do tempo)

// Estados para seleção de área por arrasto
const isSelectingArea = ref(false)
const areaSelectionStart = ref<{x: number, y: number} | null>(null)
const areaSelectionCurrent = ref<{x: number, y: number} | null>(null)
const selectedAreaPersistent = ref<{startX: number, startY: number, endX: number, endY: number} | null>(null)

const celulasFiltradas = computed(() =>
  props.celulas.filter(c => c && c.tipo !== 'vazio')
)

const stageWidth = 1300
const stageHeight = 800
const gridSize = 50

// Função para lidar com cliques nas células
const handleCellClick = (celula: typeof props.celulas[0], index: number) => {
  if (!editorStore.isEditMode) return
  
  // Verificar se o elemento já está selecionado
  if (editorStore.isCellSelected(celula)) {
    // Se já está selecionado, segundo clique = abrir sidebar
    editorStore.openEditingSidebar()
    
  } else {
    // Primeiro clique em elemento não selecionado = selecionar
    
    // Se havia outro elemento selecionado, limpar primeiro
    if (editorStore.hasSelection) {
      editorStore.clearSelection()
    }
    
    // Selecionar o novo elemento
    editorStore.selectObject(celula, index)
  }
}

// Funções para drag and drop
const handleDragStart = (index: number, originalX: number, originalY: number) => {
  if (!editorStore.isEditMode) return
  
  isDragging.value = true
  draggedCell.value = { index, originalX, originalY }
  
  // Atualizar estado no editor store
  editorStore.startDragging(index)
  
  // Selecionar a célula que está sendo arrastada
  editorStore.selectObject(props.celulas[index], index)
}

const handleDragMove = (e: any) => {
  if (!isDragging.value || !draggedCell.value) return
  
  // Snap to grid
  const snapX = Math.round(e.target.x() / gridSize)
  const snapY = Math.round(e.target.y() / gridSize)
  
  e.target.x(snapX * gridSize)
  e.target.y(snapY * gridSize)
}

const handleDragEnd = (e: any) => {
  if (!isDragging.value || !draggedCell.value) return
  
  const newX = Math.round(e.target.x() / gridSize)
  const newY = Math.round(e.target.y() / gridSize)
  
  const { index, originalX, originalY } = draggedCell.value
  
  // Parar o drag no editor store
  editorStore.stopDragging()
  
  // Verificar se a posição mudou
  if (newX === originalX && newY === originalY) {
    // Posição não mudou, apenas limpar o estado
    isDragging.value = false
    draggedCell.value = null
    return
  }
  
  // Validar nova posição
  const validation = validateDropPosition(newX, newY, index)
  
  if (!validation.valid) {
    // Posição inválida - retornar à posição original
    e.target.x(originalX * gridSize)
    e.target.y(originalY * gridSize)
    
    // Mostrar erro temporariamente
    alert(validation.error || 'Posição inválida')
    
    isDragging.value = false
    draggedCell.value = null
    return
  }
  
  // Posição válida - mostrar popup de confirmação
  pendingMove.value = {
    cellIndex: index,
    newX,
    newY,
    originalX,
    originalY
  }
  
  showConfirmDialog.value = true
  isDragging.value = false
  draggedCell.value = null
}

const validateDropPosition = (x: number, y: number, excludeIndex: number): { valid: boolean; error?: string } => {
  // Verificar limites
  if (x < 0 || y < 0) {
    return { valid: false, error: 'Posição fora dos limites da área de trabalho' }
  }
  
  // Verificar colisão com outras células
  const collision = props.celulas.find((c, i) => 
    i !== excludeIndex && 
    c.x === x && 
    c.y === y && 
    c.tipo !== 'vazio'
  )
  
  if (collision) {
    return { valid: false, error: `Posição ocupada por: ${collision.nome}` }
  }
  
  return { valid: true }
}

// Confirmar movimento
const confirmMove = () => {
  if (!pendingMove.value) return
  
  const { cellIndex, newX, newY, originalX, originalY } = pendingMove.value
  
  emit('cellMoved', cellIndex, newX, newY, originalX, originalY)
  
  showConfirmDialog.value = false
  pendingMove.value = null
}

// Cancelar movimento
const cancelMove = () => {
  if (!pendingMove.value) return
  
  const { cellIndex, originalX, originalY } = pendingMove.value
  
  // Retornar célula à posição original visualmente (o componente pai vai restaurar os dados)
  showConfirmDialog.value = false
  pendingMove.value = null
}

// Função para lidar com hover nas células
const handleCellMouseEnter = (celula: typeof props.celulas[0]) => {
  if (!editorStore.isEditMode) return
  editorStore.setHoveredObject(celula)
}

const handleCellMouseLeave = () => {
  if (!editorStore.isEditMode) return
  editorStore.clearHover()
}

// Computadas para estilos dinâmicos das células
const getCellFill = (celula: typeof props.celulas[0]) => {
  // Cor padrão baseada no tipo
  const defaultColor = celula.tipo === 'rua' ? '#BDBDBD' : '#1976D2'
  
  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - cor mais transparente
      return celula.tipo === 'rua' ? '#BDBDBD80' : '#1976D280'
    }
  }
  
  if (editorStore.isCellSelected(celula)) {
    // Célula selecionada - destacar com cor mais intensa
    return celula.tipo === 'rua' ? '#757575' : '#0D47A1'
  }
  
  if (editorStore.isCellHovered(celula)) {
    // Célula em hover - cor ligeiramente mais clara
    return celula.tipo === 'rua' ? '#E0E0E0' : '#1E88E5'
  }
  
  return defaultColor
}

const getCellStroke = (celula: typeof props.celulas[0]) => {
  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - borda mais destacada
      return '#4CAF50' // Verde para drag
    }
  }
  
  if (editorStore.isCellSelected(celula)) {
    return '#F44336' // Vermelho para selecionada
  }
  
  if (editorStore.isCellHovered(celula)) {
    return '#FF9800' // Laranja para hover
  }
  
  return '#555' // Cor padrão
}

const getCellStrokeWidth = (celula: typeof props.celulas[0]) => {
  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - borda mais grossa
      return 4 // Borda extra grossa para drag
    }
  }
  
  if (editorStore.isCellSelected(celula)) {
    return 3 // Borda mais grossa para selecionada
  }
  
  if (editorStore.isCellHovered(celula)) {
    return 2 // Borda média para hover
  }
  
  return 1 // Espessura padrão
}

// Funções para seleção de área
const handleStageMouseDown = (e: any) => {
  if (!editorStore.isEditMode) return
  
  // Se clicou em uma célula, não iniciar seleção de área
  if (e.target !== e.target.getStage()) return
  
  const pos = e.target.getStage().getPointerPosition()
  const gridX = Math.floor(pos.x / gridSize)
  const gridY = Math.floor(pos.y / gridSize)
  
  isSelectingArea.value = true
  areaSelectionStart.value = { x: gridX, y: gridY }
  areaSelectionCurrent.value = { x: gridX, y: gridY }
  
}

const handleStageMouseMove = (e: any) => {
  if (!isSelectingArea.value || !areaSelectionStart.value) return
  
  const pos = e.target.getStage().getPointerPosition()
  const gridX = Math.floor(pos.x / gridSize)
  const gridY = Math.floor(pos.y / gridSize)
  
  areaSelectionCurrent.value = { x: gridX, y: gridY }
}

const handleStageMouseUp = () => {
  if (!isSelectingArea.value || !areaSelectionStart.value || !areaSelectionCurrent.value) return
  
  const startX = areaSelectionStart.value.x
  const startY = areaSelectionStart.value.y
  const endX = areaSelectionCurrent.value.x
  const endY = areaSelectionCurrent.value.y
  
  // Aceitar qualquer seleção, incluindo célula única
  // Salvar área selecionada de forma persistente
  selectedAreaPersistent.value = { startX, startY, endX, endY }
  
  emit('areaSelected', startX, startY, endX, endY)
  
  if (startX === endX && startY === endY) {
  } else {
  }
  
  // Reset apenas do estado de arrasto (manter área selecionada visível)
  isSelectingArea.value = false
  areaSelectionStart.value = null
  areaSelectionCurrent.value = null
}

// Computada para retângulo de seleção ativa (durante arrasto)
const activeSelectionRectangle = computed(() => {
  if (!isSelectingArea.value || !areaSelectionStart.value || !areaSelectionCurrent.value) {
    return null
  }
  
  const startX = Math.min(areaSelectionStart.value.x, areaSelectionCurrent.value.x) * gridSize
  const startY = Math.min(areaSelectionStart.value.y, areaSelectionCurrent.value.y) * gridSize
  const endX = Math.max(areaSelectionStart.value.x, areaSelectionCurrent.value.x) * gridSize
  const endY = Math.max(areaSelectionStart.value.y, areaSelectionCurrent.value.y) * gridSize
  
  return {
    x: startX,
    y: startY,
    width: endX - startX + gridSize,
    height: endY - startY + gridSize
  }
})

// Computada para retângulo persistente (após seleção)
const persistentSelectionRectangle = computed(() => {
  if (!selectedAreaPersistent.value) return null
  
  const { startX, startY, endX, endY } = selectedAreaPersistent.value
  const minX = Math.min(startX, endX) * gridSize
  const minY = Math.min(startY, endY) * gridSize
  const maxX = Math.max(startX, endX) * gridSize
  const maxY = Math.max(startY, endY) * gridSize
  
  const isSingleCell = startX === endX && startY === endY
  
  // Determinar cor e estilo baseado se há objetos na área selecionada
  const hasObjects = props.hasObjectsInSelectedArea || false
  const fillColor = hasObjects ? 'rgba(244, 67, 54, 0.2)' : 'rgba(76, 175, 80, 0.15)' // Vermelho se tem objetos, verde se vazio
  const strokeColor = hasObjects ? '#F44336' : '#4CAF50' // Vermelho se tem objetos, verde se vazio
  
  return {
    x: minX,
    y: minY,
    width: maxX - minX + gridSize,
    height: maxY - minY + gridSize,
    isSingleCell,
    fillColor,
    strokeColor
  }
})
</script>

<template>
  <div>
    <v-sheet height="800" color="grey-lighten-4">
      <v-stage 
        :config="{ width: stageWidth, height: stageHeight }"
        @mousedown="handleStageMouseDown"
        @mousemove="handleStageMouseMove" 
        @mouseup="handleStageMouseUp"
      >
        <v-layer>
          <!-- GRID: verticais -->
          <v-line
            v-for="x in Math.floor(stageWidth / gridSize)"
            :key="'v' + x"
            :config="{
              points: [x * gridSize, 0, x * gridSize, stageHeight],
              stroke: '#e0e0e0',
              strokeWidth: 1,
            }"
          />

          <!-- GRID: horizontais -->
          <v-line
            v-for="y in Math.floor(stageHeight / gridSize)"
            :key="'h' + y"
            :config="{
              points: [0, y * gridSize, stageWidth, y * gridSize],
              stroke: '#e0e0e0',
              strokeWidth: 1,
            }"
          />

          <!-- CÉLULAS -->
          <v-rect
          v-for="(celula, index) in celulasFiltradas"
          :key="'rect-' + index"
          :config="{
              x: celula.x * gridSize,
              y: celula.y * gridSize,
              width: gridSize,
              height: gridSize,
              fill: getCellFill(celula),
              stroke: getCellStroke(celula),
              strokeWidth: getCellStrokeWidth(celula),
              draggable: editorStore.isEditMode,
              dragBoundFunc: function(pos: any) {
                // Snap to grid durante o drag
                return {
                  x: Math.round(pos.x / gridSize) * gridSize,
                  y: Math.round(pos.y / gridSize) * gridSize,
                }
              },
              cursor: editorStore.isEditMode ? 'grab' : 'default',
          }"
          @click="() => handleCellClick(celula, index)"
          @mouseenter="() => handleCellMouseEnter(celula)"
          @mouseleave="handleCellMouseLeave"
          @dragstart="() => handleDragStart(index, celula.x, celula.y)"
          @dragmove="handleDragMove"
          @dragend="handleDragEnd"
          />

          <!-- TEXTOS -->
          <v-text
          v-for="(celula, index) in celulasFiltradas"
          :key="'text-' + index"
          :config="{
              x: celula.x * gridSize + 5,
              y: celula.y * gridSize + 16,
              text: celula.nome,
              fontSize: 12,
              fill: '#fff',
          }"
          />

          <!-- RETÂNGULO DE SELEÇÃO ATIVA (durante arrasto) -->
          <v-rect
            v-if="activeSelectionRectangle"
            :config="{
              x: activeSelectionRectangle.x,
              y: activeSelectionRectangle.y,
              width: activeSelectionRectangle.width,
              height: activeSelectionRectangle.height,
              fill: 'rgba(74, 144, 226, 0.2)',
              stroke: '#4A90E2',
              strokeWidth: 2,
              dash: [10, 5],
              listening: false
            }"
          />

          <!-- RETÂNGULO PERSISTENTE (área selecionada) -->
          <v-rect
            v-if="persistentSelectionRectangle"
            :config="{
              x: persistentSelectionRectangle.x,
              y: persistentSelectionRectangle.y,
              width: persistentSelectionRectangle.width,
              height: persistentSelectionRectangle.height,
              fill: persistentSelectionRectangle.fillColor,
              stroke: persistentSelectionRectangle.strokeColor,
              strokeWidth: persistentSelectionRectangle.isSingleCell ? 4 : 3,
              dash: persistentSelectionRectangle.isSingleCell ? [8, 4] : [15, 8],
              listening: false
            }"
          />
        </v-layer>
      </v-stage>
    </v-sheet>

    <!-- Dialog de Confirmação de Movimento -->
    <v-dialog v-model="showConfirmDialog" max-width="500" persistent>
      <v-card>
        <v-card-title>Confirmar Movimento</v-card-title>
        
        <v-card-text v-if="pendingMove">
          <p class="mb-3">
            Deseja mover <strong>{{ props.celulas[pendingMove.cellIndex]?.nome }}</strong> 
            da posição <strong>({{ pendingMove.originalX }}, {{ pendingMove.originalY }})</strong> 
            para <strong>({{ pendingMove.newX }}, {{ pendingMove.newY }})</strong>?
          </p>
          
          <v-alert type="info" variant="outlined" class="mb-3">
            <v-icon start>mdi-information</v-icon>
            Esta ação irá atualizar permanentemente a posição do objeto no layout.
          </v-alert>
        </v-card-text>
        
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="cancelMove">
            Cancelar
          </v-btn>
          <v-btn color="primary" variant="flat" @click="confirmMove">
            Confirmar
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
