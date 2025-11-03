import { ref, computed, type Ref } from 'vue'
import type { Celula } from './useWarehouseData'

export function useAreaSelection(celulas: Ref<Celula[]>) {
  const areaSelectionActive = ref(false)
  const selectedArea = ref<{startX: number, startY: number, endX: number, endY: number} | null>(null)
  const creationMode = ref<'rua' | 'predio' | null>(null)
  const deletionMode = ref(false)
  const hasObjectsInSelectedArea = ref(false)
  const objetosParaExcluir = ref<Celula[]>([])

  const isAreaSelectionValid = computed(() => {
    if (!selectedArea.value) return false
    const { startX, startY, endX, endY } = selectedArea.value
    return validarAreaSelecao(startX, startY, endX, endY)
  })

  const validarAreaSelecao = (startX: number, startY: number, endX: number, endY: number): boolean => {
    const minX = Math.min(startX, endX)
    const maxX = Math.max(startX, endX)
    const minY = Math.min(startY, endY)
    const maxY = Math.max(startY, endY)
    
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const hasConflict = celulas.value.some((c: Celula) => c.x === x && c.y === y && c.tipo !== 'vazio')
        if (hasConflict) {
          return false
        }
      }
    }
    
    return true
  }

  const verificarObjetosNaArea = (startX: number, startY: number, endX: number, endY: number): Celula[] => {
    const minX = Math.min(startX, endX)
    const maxX = Math.max(startX, endX)
    const minY = Math.min(startY, endY)
    const maxY = Math.max(startY, endY)
    
    const objetosNaArea: Celula[] = []
    
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const objeto = celulas.value.find((c: Celula) => c.x === x && c.y === y && c.tipo !== 'vazio')
        if (objeto && !objetosNaArea.some(obj => obj.x === objeto.x && obj.y === objeto.y && obj.nome === objeto.nome)) {
          objetosNaArea.push(objeto)
        }
      }
    }
    
    return objetosNaArea
  }

  const getSelectedAreaPositions = () => {
    if (!selectedArea.value) return []
    
    const positions = []
    const { startX, startY, endX, endY } = selectedArea.value
    
    const minX = Math.min(startX, endX)
    const maxX = Math.max(startX, endX)
    const minY = Math.min(startY, endY)
    const maxY = Math.max(startY, endY)
    
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        positions.push({ x, y })
      }
    }
    
    return positions
  }

  const handleAreaSelection = (startX: number, startY: number, endX: number, endY: number) => {
    selectedArea.value = { startX, startY, endX, endY }
    areaSelectionActive.value = true
    
    const objetosNaArea = verificarObjetosNaArea(startX, startY, endX, endY)
    hasObjectsInSelectedArea.value = objetosNaArea.length > 0
    objetosParaExcluir.value = objetosNaArea
  }

  const clearAreaSelection = () => {
    selectedArea.value = null
    areaSelectionActive.value = false
    creationMode.value = null
    hasObjectsInSelectedArea.value = false
    objetosParaExcluir.value = []
    deletionMode.value = false
  }

  const handleCellSelection = (elementoId: string, x: number, y: number) => {
    // Encontrar apenas a célula específica na posição clicada
    const celulaEspecifica = celulas.value.find((c: Celula) =>
      c.elementoId === elementoId && c.x === x && c.y === y
    )

    if (celulaEspecifica) {
      objetosParaExcluir.value = [celulaEspecifica]
      hasObjectsInSelectedArea.value = true
    } else {
      objetosParaExcluir.value = []
      hasObjectsInSelectedArea.value = false
    }
  }

  const clearCellSelection = () => {
    objetosParaExcluir.value = []
    hasObjectsInSelectedArea.value = false
  }

  return {
    areaSelectionActive,
    selectedArea,
    isAreaSelectionValid,
    creationMode,
    deletionMode,
    hasObjectsInSelectedArea,
    objetosParaExcluir,
    handleAreaSelection,
    clearAreaSelection,
    getSelectedAreaPositions,
    handleCellSelection,
    clearCellSelection
  }
}