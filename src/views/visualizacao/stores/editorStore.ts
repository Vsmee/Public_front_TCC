import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// Tipo para representar uma célula do warehouse
export type Celula = {
  tipo: 'predio' | 'rua' | 'vazio'
  nome: string
  x: number
  y: number
}

// Tipo para representar um objeto selecionado (com informações adicionais)
export type SelectedObject = {
  celula: Celula
  index: number
  originalPosition: { x: number; y: number }
}

export const useEditorStore = defineStore('editor', () => {
  // Estados básicos
  const isEditMode = ref(false)
  const selectedObject = ref<SelectedObject | null>(null)
  const hoveredObject = ref<Celula | null>(null)
  const isDirty = ref(false)
  
  // Estados do sidebar de edição
  const isEditingSidebarOpen = ref(false)
  const isCreateSidebarOpen = ref(false)
  const createObjectType = ref<'rua' | 'predio' | null>(null)
  const createObjectPositions = ref<{x: number, y: number}[]>([])
  
  // Estados para drag and drop
  const isDraggingCell = ref(false)
  const draggedCellIndex = ref<number | null>(null)

  // Computadas
  const hasSelection = computed(() => selectedObject.value !== null)
  const hasHover = computed(() => hoveredObject.value !== null)

  // Funções para gerenciar modo de edição
  const setEditMode = (enabled: boolean) => {
    isEditMode.value = enabled
    if (!enabled) {
      clearSelection()
      clearHover()
    }
  }

  const toggleEditMode = () => {
    setEditMode(!isEditMode.value)
  }

  // Funções para gerenciar seleção
  const selectObject = (celula: Celula, index: number) => {
    if (!isEditMode.value) return

    selectedObject.value = {
      celula: { ...celula },
      index,
      originalPosition: { x: celula.x, y: celula.y }
    }
    
    // Limpar hover quando algo é selecionado
    hoveredObject.value = null
    
    // NÃO abrir sidebar automaticamente - será aberto via double-click
  }

  const clearSelection = () => {
    selectedObject.value = null
    // Fechar sidebar quando seleção é limpa
    isEditingSidebarOpen.value = false
  }

  const updateSelectedObject = (updates: Partial<Celula>) => {
    if (!selectedObject.value) return

    selectedObject.value.celula = {
      ...selectedObject.value.celula,
      ...updates
    }

    // Marcar como modificado se a posição mudou
    const original = selectedObject.value.originalPosition
    const current = selectedObject.value.celula
    if (original.x !== current.x || original.y !== current.y) {
      isDirty.value = true
    }
  }

  // Função para validar coordenadas
  const validateCoordinates = (x: number, y: number, currentCelula?: Celula, allCelulas?: Celula[]): { valid: boolean; error?: string } => {
    // Validar se são números válidos
    if (isNaN(x) || isNaN(y)) {
      return { valid: false, error: 'Coordenadas devem ser números válidos' }
    }

    // Validar se não são negativos
    if (x < 0 || y < 0) {
      return { valid: false, error: 'Coordenadas não podem ser negativas' }
    }

    // Validar se não há colisão (apenas se allCelulas for fornecido)
    if (allCelulas && currentCelula) {
      const collision = allCelulas.find(c => 
        c !== currentCelula && 
        c.x === x && 
        c.y === y && 
        c.tipo !== 'vazio'
      )
      
      if (collision) {
        return { valid: false, error: `Posição ocupada por: ${collision.nome}` }
      }
    }

    return { valid: true }
  }

  // Função para atualizar coordenadas com validação
  const updateSelectedObjectCoordinates = (x: number, y: number, allCelulas?: Celula[]): { success: boolean; error?: string } => {
    if (!selectedObject.value) {
      return { success: false, error: 'Nenhum objeto selecionado' }
    }

    const validation = validateCoordinates(x, y, selectedObject.value.celula, allCelulas)
    if (!validation.valid) {
      return { success: false, error: validation.error }
    }

    // Atualizar coordenadas
    updateSelectedObject({ x, y })
    
    return { success: true }
  }

  // Funções para gerenciar hover
  const setHoveredObject = (celula: Celula | null) => {
    if (!isEditMode.value) {
      hoveredObject.value = null
      return
    }

    // Não mostrar hover se há algo selecionado
    if (selectedObject.value) {
      hoveredObject.value = null
      return
    }

    hoveredObject.value = celula
  }

  const clearHover = () => {
    hoveredObject.value = null
  }

  // Função para verificar se uma célula está selecionada
  const isCellSelected = (celula: Celula): boolean => {
    if (!selectedObject.value) return false
    const selected = selectedObject.value.celula
    return selected.x === celula.x && selected.y === celula.y && selected.tipo === celula.tipo
  }

  // Função para verificar se uma célula está em hover
  const isCellHovered = (celula: Celula): boolean => {
    if (!hoveredObject.value) return false
    const hovered = hoveredObject.value
    return hovered.x === celula.x && hovered.y === celula.y && hovered.tipo === celula.tipo
  }

  // Função para resetar estado
  const resetEditor = () => {
    selectedObject.value = null
    hoveredObject.value = null
    isDirty.value = false
  }

  // Função para confirmar mudanças
  const confirmChanges = () => {
    isDirty.value = false
    if (selectedObject.value) {
      selectedObject.value.originalPosition = {
        x: selectedObject.value.celula.x,
        y: selectedObject.value.celula.y
      }
    }
  }

  // Função para verificar se houve mudanças nas coordenadas
  const hasCoordinateChanges = (): boolean => {
    if (!selectedObject.value) return false
    const original = selectedObject.value.originalPosition
    const current = selectedObject.value.celula
    return original.x !== current.x || original.y !== current.y
  }

  // Funções para gerenciar o sidebar de edição
  const openEditingSidebar = () => {
    isEditingSidebarOpen.value = true
  }

  const closeEditingSidebar = () => {
    isEditingSidebarOpen.value = false
    // Limpar seleção ao fechar sidebar, mas sem recursão
    selectedObject.value = null
  }

  const toggleEditingSidebar = () => {
    isEditingSidebarOpen.value = !isEditingSidebarOpen.value
  }

  // Funções para gerenciar o sidebar de criação
  const openCreateSidebar = (type: 'rua' | 'predio', positions: {x: number, y: number}[]) => {
    createObjectType.value = type
    createObjectPositions.value = positions
    isCreateSidebarOpen.value = true
    // Fechar sidebar de edição se estiver aberto
    isEditingSidebarOpen.value = false
  }

  const closeCreateSidebar = () => {
    isCreateSidebarOpen.value = false
    createObjectType.value = null
    createObjectPositions.value = []
  }

  // Funções para gerenciar drag and drop
  const startDragging = (cellIndex: number) => {
    if (!isEditMode.value) return
    isDraggingCell.value = true
    draggedCellIndex.value = cellIndex
  }

  const stopDragging = () => {
    isDraggingCell.value = false
    draggedCellIndex.value = null
  }

  const isCellBeingDragged = (cellIndex: number): boolean => {
    return isDraggingCell.value && draggedCellIndex.value === cellIndex
  }

  return {
    // Estado
    isEditMode,
    selectedObject,
    hoveredObject,
    isDirty,
    isEditingSidebarOpen,
    isCreateSidebarOpen,
    createObjectType,
    createObjectPositions,
    isDraggingCell,
    draggedCellIndex,
    
    // Computadas
    hasSelection,
    hasHover,
    
    // Ações
    setEditMode,
    toggleEditMode,
    selectObject,
    clearSelection,
    updateSelectedObject,
    updateSelectedObjectCoordinates,
    validateCoordinates,
    setHoveredObject,
    clearHover,
    isCellSelected,
    isCellHovered,
    resetEditor,
    confirmChanges,
    hasCoordinateChanges,
    openEditingSidebar,
    closeEditingSidebar,
    toggleEditingSidebar,
    openCreateSidebar,
    closeCreateSidebar,
    startDragging,
    stopDragging,
    isCellBeingDragged
  }
})