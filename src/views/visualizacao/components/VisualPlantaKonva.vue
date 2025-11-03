<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useEditorStore } from '../stores/editorStore'
import { useNavegacaoStore } from '../stores/navegacaoStore'
import { useAlertasStore } from '../stores/alertasStore'
import { useMapaCalor } from '../composables/useMapaCalor'
import ZoomControls from './ZoomControls.vue'
import AlertaBadgeKonva from './AlertaBadgeKonva.vue'
import PortaPalletKonva from './PortaPalletKonva.vue'
import RuaKonva from './RuaKonva.vue'
import type { ElementoAgrupado } from '../composables/useWarehouseData'
import type { DadoMapaCalor } from '../stores/mapaCalorStore'
import type { BadgeAlerta } from '@/types/alertas'

const props = defineProps<{
  celulas: {
    tipo: 'rua' | 'predio' | 'vazio'
    nome: string
    x: number
    y: number
    elementoId?: string
  }[]
  mapaElementos: Map<string, ElementoAgrupado>
  hasObjectsInSelectedArea?: boolean
  encontrarElementoPorPosicao: (x: number, y: number) => ElementoAgrupado | null
  encontrarElementoPorId: (elementoId: string) => ElementoAgrupado | null
  // Modo histórico
  modoHistorico?: boolean
  prediosDestacados?: string[] // IDs dos prédios destacados no rastreamento
  predioAtual?: string // ID do prédio da movimentação atual (com pulso)
  tipoMovimentacao?: 'entrada' | 'transferencia' | 'saida' // Tipo da movimentação atual
  setasTransferencia?: Array<{
    origemX: number
    origemY: number
    destinoX: number
    destinoY: number
  }>
  // Mapa de Calor
  mapaCalorAtivo?: boolean
  dadosMapaCalor?: DadoMapaCalor[]
  depositoId?: string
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

const router = useRouter()
const editorStore = useEditorStore()
const navegacaoStore = useNavegacaoStore()
const alertasStore = useAlertasStore()

// Composable para mapa de calor
const { calcularCor, getDescricaoIntensidade, formatarNumero, escalaLegenda } = useMapaCalor(
  props.depositoId || '',
  'predio'
)

// Estados para mapa de calor
const hoverMapaCalor = ref<DadoMapaCalor | null>(null)
const legendaExpandida = ref(true)
const mouseX = ref(0)
const mouseY = ref(0)

// Estados para alertas
const hoverBadgeAlerta = ref<BadgeAlerta | null>(null)
const badgesAlertas = computed(() => {
  // Retornar badges somente se alertas estão ativos
  if (!alertasStore.isAlertasAtivo) {
    return []
  }

  // Validar que badges têm posições válidas antes de renderizar
  const badges = alertasStore.badgesParaCanvas

  const validBadges = badges.filter(badge =>
    badge.posicoes &&
    badge.posicoes.length > 0 &&
    badge.posicoes[0]?.x !== undefined &&
    badge.posicoes[0]?.y !== undefined
  )

  return validBadges
})

// Estados para drag and drop
const isDragging = ref(false)
const isDraggingWithRightButton = ref(false)
const draggedCell = ref<{ index: number; originalX: number; originalY: number } | null>(null)
const draggingNodeRef = ref<any>(null) // Referência ao nó Konva sendo arrastado
const showConfirmDialog = ref(false)
const pendingMove = ref<{ cellIndex: number; newX: number; newY: number; originalX: number; originalY: number } | null>(null)

// Função para obter posição de uma célula
const getCellPosition = (celula: typeof props.celulas[0], index: number) => {
  // Sempre retornar a posição dos dados - o Konva vai sobrescrever durante o drag
  return { x: celula.x * gridSize, y: celula.y * gridSize }
}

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

const prediosFiltrados = computed(() =>
  props.celulas.filter(c => c && c.tipo === 'predio')
)

// Prédios sem dados no mapa de calor (para renderizar como branco)
const prediosSemDados = computed(() => {
  if (!props.mapaCalorAtivo || !props.dadosMapaCalor) return []

  const prediosComDados = new Set(props.dadosMapaCalor.map(d => `${d.x},${d.y}`))

  return prediosFiltrados.value.filter(predio => {
    const key = `${predio.x},${predio.y}`
    return !prediosComDados.has(key)
  })
})

// ========================================
// CACHE PARA OTIMIZAÇÃO DE HISTÓRICO
// ========================================

// Cache: elementoId de cada célula (evita chamadas repetidas a encontrarElementoPorId)
const cacheElementosId = computed(() => {
  const cache = new Map<string, any>() // key: "x,y" ou elementoId

  props.celulas.forEach(celula => {
    if (celula.elementoId) {
      const elemento = props.encontrarElementoPorId(celula.elementoId)
      if (elemento) {
        cache.set(celula.elementoId, elemento)
      }
    } else {
      const key = `${celula.x},${celula.y}`
      const elemento = props.encontrarElementoPorPosicao(celula.x, celula.y)
      if (elemento) {
        cache.set(key, elemento)
      }
    }
  })

  return cache
})

// Função auxiliar: buscar elemento de célula no cache
const getElementoFromCache = (celula: typeof props.celulas[0]) => {
  if (celula.elementoId) {
    return cacheElementosId.value.get(celula.elementoId)
  }
  const key = `${celula.x},${celula.y}`
  return cacheElementosId.value.get(key)
}

// Sets para lookup rápido de prédios destacados (O(1) ao invés de O(n))
const prediosDestacadosSet = computed(() => {
  return new Set(props.prediosDestacados || [])
})

const isPredioDestacado = (elementoId: string | undefined) => {
  if (!elementoId) return false
  return prediosDestacadosSet.value.has(elementoId)
}

const isPredioAtual = (elementoId: string | undefined) => {
  if (!elementoId || !props.predioAtual) return false
  return elementoId === props.predioAtual
}

// ========================================
// Agrupamento de Ruas
// ========================================
interface GrupoRua {
  codigo: string
  x: number // Posição X em grid do canto superior esquerdo
  y: number // Posição Y em grid do canto superior esquerdo
  width: number // Largura em células
  height: number // Altura em células
  celulas: typeof props.celulas // Células que compõem este grupo
}

const gruposRuas = computed(() => {
  const grupos: GrupoRua[] = []
  const processadas = new Set<string>()

  // Filtrar apenas células de rua
  const ruas = props.celulas.filter(c => c && c.tipo === 'rua')

  // Agrupar por código de rua
  const ruasPorCodigo = new Map<string, typeof props.celulas>()
  ruas.forEach(rua => {
    if (!ruasPorCodigo.has(rua.nome)) {
      ruasPorCodigo.set(rua.nome, [])
    }
    ruasPorCodigo.get(rua.nome)!.push(rua)
  })

  // Para cada código de rua, encontrar grupos contíguos
  ruasPorCodigo.forEach((celulas, codigo) => {
    const celulasNaoProcessadas = celulas.filter(c => !processadas.has(`${c.x},${c.y}`))

    while (celulasNaoProcessadas.length > 0) {
      const inicio = celulasNaoProcessadas[0]
      const grupo: typeof props.celulas = [inicio]
      processadas.add(`${inicio.x},${inicio.y}`)

      // Expandir grupo em todas as direções contíguas
      let expandiu = true
      while (expandiu) {
        expandiu = false

        for (const celula of celulasNaoProcessadas) {
          if (processadas.has(`${celula.x},${celula.y}`)) continue

          // Verificar se é adjacente a alguma célula do grupo
          const isAdjacente = grupo.some(g =>
            (Math.abs(g.x - celula.x) === 1 && g.y === celula.y) || // Horizontal
            (Math.abs(g.y - celula.y) === 1 && g.x === celula.x)    // Vertical
          )

          if (isAdjacente) {
            grupo.push(celula)
            processadas.add(`${celula.x},${celula.y}`)
            expandiu = true
          }
        }
      }

      // Calcular bounds do grupo
      const xMin = Math.min(...grupo.map(c => c.x))
      const xMax = Math.max(...grupo.map(c => c.x))
      const yMin = Math.min(...grupo.map(c => c.y))
      const yMax = Math.max(...grupo.map(c => c.y))

      grupos.push({
        codigo,
        x: xMin,
        y: yMin,
        width: xMax - xMin + 1,
        height: yMax - yMin + 1,
        celulas: grupo
      })

      // Remover células processadas
      celulasNaoProcessadas.splice(0, celulasNaoProcessadas.length,
        ...celulasNaoProcessadas.filter(c => !processadas.has(`${c.x},${c.y}`))
      )
    }
  })

  return grupos
})

// Função para determinar se uma célula deve ser draggable
// Células ficam draggable quando Shift está pressionado no modo de edição
const isCellDraggable = (index: number) => {
  return editorStore.isEditMode && shiftPressed.value
}

// Dimensões responsivas do stage (ocupam toda a área disponível)
const stageWidth = ref(1300) // Valor inicial, será atualizado pelo ResizeObserver
const stageHeight = ref(800) // Valor inicial, será atualizado pelo ResizeObserver
const containerElement = ref<HTMLElement | null>(null)
const gridSize = 170 // Aumentado de 50px para 170px para suportar porta-pallets detalhados

// ========================================
// Pan e Zoom - Grid Infinito
// ========================================

// Estados de transformação do stage
// Zoom inicial ajustado para 0.3 devido ao gridSize aumentado (170px vs 50px)
const stageScale = ref(0.3)
const stageX = ref(0)
const stageY = ref(0)

// Limites de zoom
const MIN_ZOOM = 0.1
const MAX_ZOOM = 5

// Controle de teclas modificadoras
const ctrlPressed = ref(false)
const shiftPressed = ref(false)

// Chave para persistência (baseada no depositoId)
const storageKey = computed(() => `visualizacao-transform-${props.depositoId}`)

// Carregar transformação salva
const loadTransform = () => {
  try {
    const saved = localStorage.getItem(storageKey.value)
    if (saved) {
      const { scale, x, y } = JSON.parse(saved)
      stageScale.value = scale
      stageX.value = x
      stageY.value = y
    }
  } catch (e) {
  }
}

// Salvar transformação
const saveTransform = () => {
  try {
    localStorage.setItem(storageKey.value, JSON.stringify({
      scale: stageScale.value,
      x: stageX.value,
      y: stageY.value
    }))
  } catch (e) {
  }
}

// Resetar visualização
const resetView = () => {
  stageScale.value = 1
  stageX.value = 0
  stageY.value = 0
  saveTransform()
}

// Zoom programático
const zoomIn = () => {
  const newScale = Math.min(stageScale.value * 1.2, MAX_ZOOM)
  stageScale.value = newScale
  saveTransform()
}

const zoomOut = () => {
  const newScale = Math.max(stageScale.value / 1.2, MIN_ZOOM)
  stageScale.value = newScale
  saveTransform()
}

// Expor funções de zoom
defineExpose({
  clearPersistentSelection,
  resetView,
  zoomIn,
  zoomOut
})

// Calcular linhas visíveis do grid baseado no viewport
const visibleGridLines = computed(() => {
  const scale = stageScale.value
  const offsetX = -stageX.value / scale
  const offsetY = -stageY.value / scale

  const viewportWidth = stageWidth.value / scale
  const viewportHeight = stageHeight.value / scale

  const startX = Math.floor(offsetX / gridSize) - 2
  const endX = Math.ceil((offsetX + viewportWidth) / gridSize) + 2
  const startY = Math.floor(offsetY / gridSize) - 2
  const endY = Math.ceil((offsetY + viewportHeight) / gridSize) + 2

  const vertical: number[] = []
  const horizontal: number[] = []

  for (let x = startX; x <= endX; x++) {
    vertical.push(x)
  }

  for (let y = startY; y <= endY; y++) {
    horizontal.push(y)
  }

  return { vertical, horizontal, startY, endY, startX, endX }
})

// Handler de zoom com scroll
const handleWheel = (e: any) => {
  e.evt.preventDefault()

  const stage = e.target.getStage()
  const oldScale = stageScale.value
  const pointer = stage.getPointerPosition()

  const mousePointTo = {
    x: (pointer.x - stageX.value) / oldScale,
    y: (pointer.y - stageY.value) / oldScale
  }

  // Calcular novo scale
  const scaleBy = 1.05
  const direction = e.evt.deltaY > 0 ? -1 : 1
  const newScale = direction > 0
    ? Math.min(oldScale * scaleBy, MAX_ZOOM)
    : Math.max(oldScale / scaleBy, MIN_ZOOM)

  stageScale.value = newScale

  // Ajustar posição para zoom centrado no mouse
  stageX.value = pointer.x - mousePointTo.x * newScale
  stageY.value = pointer.y - mousePointTo.y * newScale

  saveTransform()
}

// Handler de pan do stage
const handleStageDragStart = (e: any) => {
  // Cancelar drag do stage se Ctrl pressionado ou arrastando célula
  if (isDragging.value || ctrlPressed.value) {
    e.target.stopDrag()
    return
  }

  // Se Shift está pressionado, permitir que células sejam arrastadas
  // (o stage não deve fazer pan nesse caso)
  if (shiftPressed.value && editorStore.isEditMode) {
    e.target.stopDrag()
    return
  }
}

const handleStageDragMove = (e: any) => {
  // Não atualizar posição se Shift/Ctrl pressionados ou arrastando célula
  if (isDragging.value || shiftPressed.value || ctrlPressed.value) {
    return
  }

  const stage = e.target
  stageX.value = stage.x()
  stageY.value = stage.y()
}

const handleStageDragEnd = () => {
  // Não salvar se estava arrastando célula
  if (isDragging.value) {
    return
  }
  saveTransform()
}

// Atualizar dimensões do stage baseado no container
const updateStageDimensions = () => {
  if (!containerElement.value) return

  const rect = containerElement.value.getBoundingClientRect()
  stageWidth.value = rect.width
  stageHeight.value = rect.height
}

// Listeners de teclado para Ctrl e Shift
onMounted(() => {
  loadTransform()

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Control' || e.key === 'Meta') {
      ctrlPressed.value = true
    }
    if (e.key === 'Shift') {
      shiftPressed.value = true
    }
  }

  const handleKeyUp = (e: KeyboardEvent) => {
    if (e.key === 'Control' || e.key === 'Meta') {
      ctrlPressed.value = false
    }
    if (e.key === 'Shift') {
      shiftPressed.value = false
      // NÃO cancelar o drag - deixar o usuário completar a movimentação
    }
  }

  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)

  // Atualizar dimensões iniciais
  nextTick(() => {
    updateStageDimensions()
  })

  // ResizeObserver para detectar mudanças de tamanho do container
  let resizeObserver: ResizeObserver | null = null

  if (containerElement.value) {
    resizeObserver = new ResizeObserver(() => {
      updateStageDimensions()
    })
    resizeObserver.observe(containerElement.value)
  }

  // Cleanup
  return () => {
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
    if (resizeObserver && containerElement.value) {
      resizeObserver.unobserve(containerElement.value)
      resizeObserver.disconnect()
    }
  }
})

// Estados para navegação hierárquica
const navigationClickCount = ref<{ [key: string]: number }>({})
const navigationTimeouts = ref<{ [key: string]: ReturnType<typeof setTimeout> }>({})

// Função para lidar com cliques nas células
const handleCellClick = (celula: typeof props.celulas[0], index: number) => {
  // Se está em modo de edição, usar lógica antiga
  if (editorStore.isEditMode) {
    // Limpar seleção de área ao clicar em uma célula
    selectedAreaPersistent.value = null
    emit('areaCleared')

    // Verificar se o elemento já está selecionado
    if (editorStore.isCellSelected(celula)) {
      // Se já está selecionado, segundo clique = abrir sidebar
      editorStore.openEditingSidebar()
    } else {
      // Primeiro clique em elemento não selecionado = selecionar
      if (editorStore.hasSelection) {
        editorStore.clearSelection()
      }
      editorStore.selectObject(celula, index)
    }
    return
  }

  // Modo de navegação hierárquica (quando não está editando)
  const elemento = getElementoFromCache(celula)

  if (!elemento) return

  const cellKey = elemento.id

  if (!navigationClickCount.value[cellKey]) {
    navigationClickCount.value[cellKey] = 0
  }

  navigationClickCount.value[cellKey]++

  // Limpar timeout anterior se existir
  if (navigationTimeouts.value[cellKey]) {
    clearTimeout(navigationTimeouts.value[cellKey])
  }

  if (navigationClickCount.value[cellKey] === 1) {
    // Primeiro clique - selecionar elemento completo
    navegacaoStore.setSelection({
      tipo: elemento.tipo,
      id: elemento.id,
      nome: elemento.nome
    })

    // Timeout para resetar contador se não houver segundo clique
    navigationTimeouts.value[cellKey] = setTimeout(() => {
      navigationClickCount.value[cellKey] = 0
    }, 500)

  } else if (navigationClickCount.value[cellKey] === 2) {
    // Segundo clique rápido - navegar
    clearTimeout(navigationTimeouts.value[cellKey])
    navigationClickCount.value[cellKey] = 0

    // Navegar para o próximo nível usando o ID do elemento
    if (elemento.tipo === 'rua') {
      navegacaoStore.navegarParaRuaComElementoId(
        elemento.id,
        elemento.nome,
        router
      )
    } else if (elemento.tipo === 'predio') {
      navegacaoStore.navegarParaPredioComElementoId(
        elemento.id,
        elemento.nome,
        router
      )
    }
  }
}

// Handler para mousedown nas células (Shift + Botão Esquerdo para arrastar)
const handleCellMouseDown = (e: any, celula: typeof props.celulas[0], index: number) => {
  const isLeftButton = e.evt.button === 0

  // Arrastar célula: Shift + Botão Esquerdo
  if (isLeftButton && shiftPressed.value && editorStore.isEditMode) {
    // Preparar os dados do drag
    isDraggingWithRightButton.value = true
    draggedCell.value = { index, originalX: celula.x, originalY: celula.y }

    // Atualizar estado no editor store
    editorStore.startDragging(index)
    editorStore.selectObject(celula, index)

    // O Konva vai disparar dragstart automaticamente pois draggable=true
  }
}

// Funções para drag and drop (com suporte a transformação do stage)
const handleDragStart = (e: any, index: number, originalX: number, originalY: number) => {
  // Se não foi preparado pelo mousedown, preparar agora
  if (!draggedCell.value) {
    const celula = props.celulas[index]
    draggedCell.value = { index, originalX: celula.x, originalY: celula.y }
    isDraggingWithRightButton.value = true
    editorStore.startDragging(index)
  }

  // Armazenar referência ao nó sendo arrastado
  draggingNodeRef.value = e.target

  // Marcar que o drag está em andamento
  isDragging.value = true
}

const handleDragMove = (e: any) => {
  if (!isDragging.value || !draggedCell.value) return

  // Obter posição atual do elemento
  const currentX = e.target.x()
  const currentY = e.target.y()

  // Snap to grid
  const snapX = Math.round(currentX / gridSize)
  const snapY = Math.round(currentY / gridSize)

  const snappedXPixels = snapX * gridSize
  const snappedYPixels = snapY * gridSize

  // Aplicar snap
  e.target.x(snappedXPixels)
  e.target.y(snappedYPixels)
}

const handleDragEnd = (e: any) => {
  if (!isDragging.value || !draggedCell.value) {
    // Limpar flags residuais
    isDraggingWithRightButton.value = false
    draggedCell.value = null
    editorStore.stopDragging()
    return
  }

  // A posição do target está em pixels absolutos do canvas
  // Precisamos converter para coordenadas de grid
  const targetXPixels = e.target.x()
  const targetYPixels = e.target.y()

  const newX = Math.round(targetXPixels / gridSize)
  const newY = Math.round(targetYPixels / gridSize)

  const { index, originalX, originalY } = draggedCell.value

  // Parar o drag no editor store
  editorStore.stopDragging()

  // Verificar se a posição mudou
  if (newX === originalX && newY === originalY) {
    // Posição não mudou, apenas limpar o estado
    draggingNodeRef.value = null
    isDragging.value = false
    isDraggingWithRightButton.value = false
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

    draggingNodeRef.value = null
    isDragging.value = false
    isDraggingWithRightButton.value = false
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

  // Limpar referências de drag
  draggingNodeRef.value = null
  isDragging.value = false
  isDraggingWithRightButton.value = false
  draggedCell.value = null
}

const validateDropPosition = (x: number, y: number, excludeIndex: number): { valid: boolean; error?: string } => {
  // Com grid infinito, não há limites de coordenadas - permitir positivos e negativos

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
  if (editorStore.isEditMode) {
    editorStore.setHoveredObject(celula)
  } else {
    // Modo de navegação - usar cache
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      navegacaoStore.setHover({
        tipo: elemento.tipo,
        id: elemento.id,
        nome: elemento.nome
      })
    }
  }
}

const handleCellMouseLeave = () => {
  if (editorStore.isEditMode) {
    editorStore.clearHover()
  } else {
    // Modo de navegação - usar store de navegação
    navegacaoStore.clearHover()
  }
}

// Computadas para estilos dinâmicos das células
const getCellFill = (celula: typeof props.celulas[0]) => {
  // Cor padrão baseada no tipo
  const defaultColor = celula.tipo === 'rua' ? '#BDBDBD' : '#F4DDB3' // Bege do pallet

  // MODO HISTÓRICO - prioridade máxima
  if (props.modoHistorico && celula.tipo === 'predio') {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      const predioId = elemento.id

      if (!isPredioDestacado(predioId)) {
        // Prédio não envolvido no rastreamento - cinza desbotado
        return '#BDBDBD'
      }

      // Prédio envolvido - cor baseada no tipo de movimentação
      if (isPredioAtual(predioId) && props.tipoMovimentacao) {
        // Prédio da movimentação atual - cores intensas
        switch (props.tipoMovimentacao) {
          case 'entrada':
            return '#C8E6C9' // Verde claro
          case 'transferencia':
            return '#BBDEFB' // Azul claro
          case 'saida':
            return '#FFCDD2' // Vermelho claro
          default:
            return '#E1BEE7' // Roxo claro (ajuste)
        }
      } else {
        // Prédio na cadeia mas não atual - cores mais suaves
        return '#E8F5E9' // Verde muito claro para qualquer movimento passado
      }
    }

    // Ruas no modo histórico ficam desbotadas também
    if (celula.tipo === 'rua') {
      return '#EEEEEE'
    }
  }

  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - cor mais transparente
      return celula.tipo === 'rua' ? '#BDBDBD80' : '#F4DDB380'
    }
  }

  // Estados de navegação hierárquica (quando não está editando)
  if (!editorStore.isEditMode) {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      if (navegacaoStore.isElementSelected(elemento.tipo, elemento.id)) {
        // Elemento selecionado para navegação - cor dourada (todas as posições)
        return celula.tipo === 'rua' ? '#FFA000' : '#FF6F00'
      }

      if (navegacaoStore.isElementHovered(elemento.tipo, elemento.id)) {
        // Elemento em hover para navegação - cor mais clara (todas as posições)
        return celula.tipo === 'rua' ? '#E0E0E0' : '#FFE082' // Amarelo claro para hover
      }
    }
  }

  // Estados de edição (quando está editando)
  if (editorStore.isEditMode) {
    if (editorStore.isCellSelected(celula)) {
      // Célula selecionada - destacar com borda (cor definida em getCellStroke)
      return celula.tipo === 'rua' ? '#757575' : '#E8C77D' // Tom mais escuro do bege
    }

    if (editorStore.isCellHovered(celula)) {
      // Célula em hover - cor ligeiramente mais clara
      return celula.tipo === 'rua' ? '#E0E0E0' : '#FFE082' // Amarelo claro
    }
  }

  return defaultColor
}

const getCellStroke = (celula: typeof props.celulas[0]) => {
  // MODO HISTÓRICO - bordas coloridas por tipo
  if (props.modoHistorico && celula.tipo === 'predio') {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      const predioId = elemento.id

      if (!isPredioDestacado(predioId)) {
        return '#9E9E9E' // Cinza para não envolvidos
      }

      if (isPredioAtual(predioId) && props.tipoMovimentacao) {
        // Borda do prédio atual - cores mais escuras e intensas
        switch (props.tipoMovimentacao) {
          case 'entrada':
            return '#388E3C' // Verde escuro
          case 'transferencia':
            return '#1976D2' // Azul escuro
          case 'saida':
            return '#D32F2F' // Vermelho escuro
          default:
            return '#7B1FA2' // Roxo escuro
        }
      } else {
        // Prédios passados - borda neutra
        return '#81C784' // Verde médio
      }
    }

    if (celula.tipo === 'rua') {
      return '#E0E0E0'
    }
  }

  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - borda mais destacada
      return '#4CAF50' // Verde para drag
    }
  }

  // Estados de navegação hierárquica (quando não está editando)
  if (!editorStore.isEditMode) {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      if (navegacaoStore.isElementSelected(elemento.tipo, elemento.id)) {
        return '#F57C00' // Laranja para elemento selecionado em navegação
      }

      if (navegacaoStore.isElementHovered(elemento.tipo, elemento.id)) {
        return '#2196F3' // Azul para elemento em hover em navegação
      }
    }
  }

  // Estados de edição (quando está editando)
  if (editorStore.isEditMode) {
    if (editorStore.isCellSelected(celula)) {
      return '#F44336' // Vermelho para selecionada
    }

    if (editorStore.isCellHovered(celula)) {
      return '#FF9800' // Laranja para hover
    }
  }

  return '#555' // Cor padrão
}

const getCellStrokeWidth = (celula: typeof props.celulas[0]) => {
  // MODO HISTÓRICO - bordas mais grossas para destaque
  if (props.modoHistorico && celula.tipo === 'predio') {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      const predioId = elemento.id

      if (isPredioAtual(predioId)) {
        return 6 // Prédio atual - borda extra grossa
      }

      if (isPredioDestacado(predioId)) {
        return 3 // Prédios na cadeia - borda média
      }

      return 1 // Prédios não envolvidos - borda fina
    }
  }

  // Verificar se esta célula está sendo arrastada
  if (isDragging.value && draggedCell.value) {
    const draggedIndex = draggedCell.value.index
    if (props.celulas[draggedIndex] === celula) {
      // Célula sendo arrastada - borda mais grossa
      return 4 // Borda extra grossa para drag
    }
  }

  // Estados de navegação hierárquica (quando não está editando)
  if (!editorStore.isEditMode) {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      if (navegacaoStore.isElementSelected(elemento.tipo, elemento.id)) {
        return 3 // Borda mais grossa para elemento selecionado em navegação
      }

      if (navegacaoStore.isElementHovered(elemento.tipo, elemento.id)) {
        return 2 // Borda média para elemento em hover em navegação
      }
    }
  }

  // Estados de edição (quando está editando)
  if (editorStore.isEditMode) {
    if (editorStore.isCellSelected(celula)) {
      return 3 // Borda mais grossa para selecionada
    }

    if (editorStore.isCellHovered(celula)) {
      return 2 // Borda média para hover
    }
  }

  return 1 // Espessura padrão
}

const getCellOpacity = (celula: typeof props.celulas[0]) => {
  // MODO HISTÓRICO - reduzir opacity de prédios não envolvidos
  if (props.modoHistorico && celula.tipo === 'predio') {
    const elemento = getElementoFromCache(celula)

    if (elemento) {
      const predioId = elemento.id

      if (!isPredioDestacado(predioId)) {
        return 0.2 // Prédios não envolvidos - muito transparente
      }

      return 1 // Prédios envolvidos - opacidade total
    }
  }

  if (props.modoHistorico && celula.tipo === 'rua') {
    return 0.3 // Ruas desbotadas no modo histórico
  }

  return 1 // Opacidade padrão
}

// ========================================
// Funções para Mapa de Calor
// ========================================

/**
 * Handler para hover em elemento do mapa de calor
 */
const handleHeatMapHover = (dado: DadoMapaCalor, event: any) => {
  hoverMapaCalor.value = dado
  // Atualizar posição do mouse para tooltip
  const stage = event.target.getStage()
  const pointerPosition = stage.getPointerPosition()
  mouseX.value = pointerPosition.x
  mouseY.value = pointerPosition.y
}

/**
 * Handler para sair do hover
 */
const handleHeatMapLeave = () => {
  hoverMapaCalor.value = null
}

/**
 * Handler para clique no círculo do mapa de calor
 * Passa o clique para o prédio abaixo
 */
const handleHeatMapClick = (dado: DadoMapaCalor) => {
  // Encontrar a célula do prédio correspondente
  const celula = props.celulas.find(c =>
    c.tipo === 'predio' &&
    c.x === dado.x &&
    c.y === dado.y
  )

  if (celula) {
    const index = props.celulas.indexOf(celula)
    handleCellClick(celula, index)
  }
}

// ========================================
// Funções para Badges de Alertas
// ========================================

/**
 * Handler para click em badge de alerta
 */
const handleBadgeClick = (badge: BadgeAlerta) => {
  // Abrir painel de detalhes do primeiro alerta
  if (badge.alertas && badge.alertas.length > 0) {
    alertasStore.abrirPainelDetalhes(badge.alertas[0])
  }
}

/**
 * Handler para hover em badge de alerta
 */
const handleBadgeHover = (badge: BadgeAlerta, event: any) => {
  hoverBadgeAlerta.value = badge
  // Atualizar posição do mouse para tooltip
  const stage = event.target.getStage()
  const pointerPosition = stage.getPointerPosition()
  mouseX.value = pointerPosition.x
  mouseY.value = pointerPosition.y
}

/**
 * Handler para sair do hover do badge
 */
const handleBadgeLeave = () => {
  hoverBadgeAlerta.value = null
}

// Funções para seleção de área (agora requer Ctrl no modo edição)
const handleStageMouseDown = (e: any) => {
  // Se está em modo edição e Ctrl não está pressionado, não permitir seleção de área
  if (editorStore.isEditMode && !ctrlPressed.value) return

  // Se não está em modo edição, também não permitir seleção de área
  if (!editorStore.isEditMode) return

  // Se clicou em uma célula, não iniciar seleção de área
  if (e.target !== e.target.getStage()) return

  // Limpar seleção de célula ao clicar em área vazia
  editorStore.clearSelection()

  const stage = e.target.getStage()
  const pos = stage.getPointerPosition()

  // Converter posição da tela para coordenadas do grid considerando transformação
  const transform = stage.getAbsoluteTransform().copy().invert()
  const worldPos = transform.point(pos)

  const gridX = Math.floor(worldPos.x / gridSize)
  const gridY = Math.floor(worldPos.y / gridSize)

  isSelectingArea.value = true
  areaSelectionStart.value = { x: gridX, y: gridY }
  areaSelectionCurrent.value = { x: gridX, y: gridY }
}

const handleStageMouseMove = (e: any) => {
  const stage = e.target.getStage()
  const pos = stage.getPointerPosition()

  // SEMPRE atualizar posição do mouse para tooltips (mapa de calor, alertas, etc)
  mouseX.value = pos.x
  mouseY.value = pos.y

  // Se não está selecionando área, não precisa fazer mais nada
  if (!isSelectingArea.value || !areaSelectionStart.value) return

  // Converter posição da tela para coordenadas do grid considerando transformação
  const transform = stage.getAbsoluteTransform().copy().invert()
  const worldPos = transform.point(pos)

  const gridX = Math.floor(worldPos.x / gridSize)
  const gridY = Math.floor(worldPos.y / gridSize)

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
  <div ref="containerElement" style="position: relative; width: 100%; height: 100%;">
    <v-sheet height="100%" width="100%" color="grey-lighten-4">
      <v-stage
        :config="{
          width: stageWidth,
          height: stageHeight,
          scaleX: stageScale,
          scaleY: stageScale,
          x: stageX,
          y: stageY,
          draggable: !isDragging && !ctrlPressed && !shiftPressed
        }"
        @mousedown="handleStageMouseDown"
        @mousemove="handleStageMouseMove"
        @mouseup="handleStageMouseUp"
        @wheel="handleWheel"
        @dragmove="handleStageDragMove"
        @dragend="handleStageDragEnd"
      >
        <v-layer>
          <!-- GRID DINÂMICO: verticais -->
          <v-line
            v-for="x in visibleGridLines.vertical"
            :key="'v' + x"
            :config="{
              points: [x * gridSize, visibleGridLines.startY * gridSize, x * gridSize, visibleGridLines.endY * gridSize],
              stroke: '#e0e0e0',
              strokeWidth: 1,
              listening: false
            }"
          />

          <!-- GRID DINÂMICO: horizontais -->
          <v-line
            v-for="y in visibleGridLines.horizontal"
            :key="'h' + y"
            :config="{
              points: [visibleGridLines.startX * gridSize, y * gridSize, visibleGridLines.endX * gridSize, y * gridSize],
              stroke: '#e0e0e0',
              strokeWidth: 1,
              listening: false
            }"
          />

          <!-- SETAS DE TRANSFERÊNCIA (modo histórico) -->
          <v-arrow
            v-if="modoHistorico && setasTransferencia"
            v-for="(seta, index) in setasTransferencia"
            :key="'seta-' + index"
            :config="{
              points: [
                seta.origemX * gridSize + gridSize / 2,
                seta.origemY * gridSize + gridSize / 2,
                seta.destinoX * gridSize + gridSize / 2,
                seta.destinoY * gridSize + gridSize / 2
              ],
              stroke: '#1976D2',
              strokeWidth: 3,
              dash: [15, 10],
              pointerLength: 15,
              pointerWidth: 15,
              opacity: 0.8,
              listening: false
            }"
          />

          <!-- RUAS - Renderizadas como blocos cinzas com texto centralizado -->
          <RuaKonva
            v-for="(grupo, index) in gruposRuas"
            :key="'rua-' + index"
            :x="grupo.x * gridSize"
            :y="grupo.y * gridSize"
            :width="grupo.width * gridSize"
            :height="grupo.height * gridSize"
            :codigo="grupo.codigo"
            :fill="getCellFill(grupo.celulas[0])"
            :stroke="getCellStroke(grupo.celulas[0])"
            :strokeWidth="getCellStrokeWidth(grupo.celulas[0])"
            :opacity="getCellOpacity(grupo.celulas[0])"
            :cursor="editorStore.isEditMode ? 'grab' : 'pointer'"
            @mousedown="(e: any) => handleCellMouseDown(e, grupo.celulas[0], props.celulas.indexOf(grupo.celulas[0]))"
            @click="() => handleCellClick(grupo.celulas[0], props.celulas.indexOf(grupo.celulas[0]))"
            @mouseenter="() => handleCellMouseEnter(grupo.celulas[0])"
            @mouseleave="handleCellMouseLeave"
          />

          <!-- PRÉDIOS - Renderizados como Porta-Pallets 3D -->
          <PortaPalletKonva
            v-for="(celula, idx) in prediosFiltrados"
            :key="'pallet-' + idx"
            :x="getCellPosition(celula, props.celulas.indexOf(celula)).x"
            :y="getCellPosition(celula, props.celulas.indexOf(celula)).y"
            :width="170"
            :height="160"
            :codigo="celula.nome"
            :ocupado="true"
            :fill="getCellFill(celula)"
            :stroke="getCellStroke(celula)"
            :strokeWidth="getCellStrokeWidth(celula)"
            :opacity="getCellOpacity(celula)"
            :draggable="isCellDraggable(props.celulas.indexOf(celula))"
            :cursor="editorStore.isEditMode ? 'grab' : 'pointer'"
            @mousedown="(e: any) => handleCellMouseDown(e, celula, props.celulas.indexOf(celula))"
            @click="() => handleCellClick(celula, props.celulas.indexOf(celula))"
            @mouseenter="() => handleCellMouseEnter(celula)"
            @mouseleave="handleCellMouseLeave"
            @dragstart="(e: any) => handleDragStart(e, props.celulas.indexOf(celula), celula.x, celula.y)"
            @dragmove="(e: any) => handleDragMove(e)"
            @dragend="(e: any) => handleDragEnd(e)"
          />

          <!-- TEXTOS removidos - já renderizados no PortaPalletKonva -->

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

        <!-- LAYER: Mapa de Calor (Overlay) -->
        <v-layer>
          <!-- Círculos BRANCOS para prédios SEM dados -->
          <v-circle
            v-if="mapaCalorAtivo"
            v-for="(predio, idx) in prediosSemDados"
            :key="'heat-empty-' + idx"
            :config="{
              x: predio.x * gridSize + gridSize / 2,
              y: predio.y * gridSize + gridSize / 2,
              radius: gridSize * 0.65,
              fillRadialGradientStartPoint: { x: 0, y: 0 },
              fillRadialGradientStartRadius: 0,
              fillRadialGradientEndPoint: { x: 0, y: 0 },
              fillRadialGradientEndRadius: gridSize * 0.65,
              fillRadialGradientColorStops: [
                0, '#FFFFFF',
                0.5, '#FFFFFF',
                0.8, '#FFFFFF80',
                1, '#FFFFFF00'
              ],
              opacity: 0.5,
              listening: false
            }"
          />

          <!-- Círculos de calor sobre cada prédio COM dados -->
          <v-circle
            v-if="mapaCalorAtivo && dadosMapaCalor && dadosMapaCalor.length > 0"
            v-for="dado in dadosMapaCalor"
            :key="'heat-' + dado.predio_id"
            :config="{
              x: dado.x * gridSize + gridSize / 2,
              y: dado.y * gridSize + gridSize / 2,
              radius: gridSize * 0.65,
              fillRadialGradientStartPoint: { x: 0, y: 0 },
              fillRadialGradientStartRadius: 0,
              fillRadialGradientEndPoint: { x: 0, y: 0 },
              fillRadialGradientEndRadius: gridSize * 0.65,
              fillRadialGradientColorStops: [
                0, calcularCor(dado.intensidade_normalizada),
                0.5, calcularCor(dado.intensidade_normalizada),
                0.8, calcularCor(dado.intensidade_normalizada) + '80',
                1, calcularCor(dado.intensidade_normalizada) + '00'
              ],
              opacity: 0.5,
              listening: true,
              cursor: 'pointer'
            }"
            @mouseenter="(e: any) => handleHeatMapHover(dado, e)"
            @mouseleave="handleHeatMapLeave"
            @click="() => handleHeatMapClick(dado)"
          />
        </v-layer>

        <!-- LAYER: Legenda do Mapa de Calor (Fixo no viewport) -->
        <v-layer :config="{ listening: false }">
          <v-group
            v-if="mapaCalorAtivo"
            :config="{
              x: (stageWidth - 200 - stageX) / stageScale,
              y: (20 - stageY) / stageScale,
              scaleX: 1 / stageScale,
              scaleY: 1 / stageScale
            }">
            <!-- Background da legenda -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: 180,
                height: legendaExpandida ? 220 : 45,
                fill: 'white',
                stroke: '#ccc',
                strokeWidth: 2,
                cornerRadius: 8,
                shadowBlur: 10,
                shadowOpacity: 0.3
              }"
            />

            <!-- Título -->
            <v-text
              :config="{
                x: 15,
                y: 15,
                text: 'Legenda',
                fontSize: 15,
                fontStyle: 'bold',
                fill: '#333'
              }"
            />

            <!-- Toggle -->
            <v-text
              :config="{
                x: 150,
                y: 15,
                text: legendaExpandida ? '▲' : '▼',
                fontSize: 14,
                fill: '#666'
              }"
            />
            <!-- Área clicável do header inteiro -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: 180,
                height: 40,
                fill: 'transparent',
                cursor: 'pointer'
              }"
              @click="legendaExpandida = !legendaExpandida"
            />

            <!-- Conteúdo expandido -->
            <template v-if="legendaExpandida">
              <!-- Items da legenda -->
              <v-circle
                v-for="(item, i) in escalaLegenda"
                :key="'legend-circle-' + i"
                :config="{
                  x: 25,
                  y: 60 + i * 32,
                  radius: 10,
                  fill: item.cor,
                  stroke: '#000',
                  strokeWidth: 1
                }"
              />
              <v-text
                v-for="(item, i) in escalaLegenda"
                :key="'legend-text-' + i"
                :config="{
                  x: 40,
                  y: 54 + i * 32,
                  text: `${item.faixa}`,
                  fontSize: 11,
                  fontStyle: 'bold',
                  fill: '#333'
                }"
              />
              <v-text
                v-for="(item, i) in escalaLegenda"
                :key="'legend-desc-' + i"
                :config="{
                  x: 40,
                  y: 66 + i * 32,
                  text: item.descricao,
                  fontSize: 9,
                  fill: '#666'
                }"
              />
            </template>
          </v-group>
        </v-layer>

        <!-- LAYER: Tooltip do Mapa de Calor (Fixo no viewport) -->
        <v-layer :config="{ listening: false }">
          <v-group
            v-if="hoverMapaCalor && mapaCalorAtivo"
            :config="{
              x: (mouseX + 15 - stageX) / stageScale,
              y: (mouseY + 15 - stageY) / stageScale,
              scaleX: 1 / stageScale,
              scaleY: 1 / stageScale
            }">
            <!-- Background do tooltip -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: 200,
                height: 80,
                fill: 'rgba(0, 0, 0, 0.85)',
                cornerRadius: 5,
                shadowBlur: 8,
                shadowOpacity: 0.4
              }"
            />
            <!-- Nome do prédio -->
            <v-text
              :config="{
                x: 10,
                y: 10,
                text: hoverMapaCalor.predio_nome || 'Prédio',
                fontSize: 13,
                fontStyle: 'bold',
                fill: 'white'
              }"
            />
            <!-- Valor -->
            <v-text
              :config="{
                x: 10,
                y: 30,
                text: 'Valor: ' + formatarNumero(hoverMapaCalor.valor_bruto),
                fontSize: 11,
                fill: 'white'
              }"
            />
            <!-- Intensidade -->
            <v-text
              :config="{
                x: 10,
                y: 50,
                text: getDescricaoIntensidade(hoverMapaCalor.intensidade_normalizada),
                fontSize: 11,
                fill: calcularCor(hoverMapaCalor.intensidade_normalizada)
              }"
            />
          </v-group>
        </v-layer>

        <!-- LAYER: Badges de Alertas -->
        <!-- IMPORTANTE: Sempre renderizar o layer (v-show), nunca destruir/recriar (v-if) -->
        <!-- Isso evita o erro "bufferCanvas is null" do Konva durante criação do layer -->
        <v-layer
          v-show="badgesAlertas.length > 0"
          key="alertas-layer"
          :config="{
            listening: badgesAlertas.length > 0,
            visible: badgesAlertas.length > 0
          }"
        >
          <AlertaBadgeKonva
            v-for="badge in badgesAlertas"
            :key="`badge-${badge.predio_id}`"
            :badge="badge"
            :cellSize="gridSize"
            :stageScale="stageScale"
            @click="handleBadgeClick"
            @mouseenter="handleBadgeHover"
            @mouseleave="handleBadgeLeave"
          />
        </v-layer>

        <!-- LAYER: Tooltip de Badge de Alerta (Fixo no viewport) -->
        <v-layer :config="{ listening: false }">
          <v-group
            v-if="hoverBadgeAlerta && alertasStore.isAlertasAtivo"
            :config="{
              x: (mouseX + 15 - stageX) / stageScale,
              y: (mouseY + 15 - stageY) / stageScale,
              scaleX: 1 / stageScale,
              scaleY: 1 / stageScale
            }">
            <!-- Background do tooltip -->
            <v-rect
              :config="{
                x: 0,
                y: 0,
                width: 220,
                height: 90,
                fill: 'rgba(0, 0, 0, 0.9)',
                cornerRadius: 6,
                shadowBlur: 10,
                shadowOpacity: 0.5,
                stroke: hoverBadgeAlerta.severidade_maxima === 'critica' ? '#DC2626' :
                        hoverBadgeAlerta.severidade_maxima === 'alta' ? '#EA580C' : '#F59E0B',
                strokeWidth: 2
              }"
            />
            <!-- Título -->
            <v-text
              :config="{
                x: 12,
                y: 12,
                text: `Prédio: ${hoverBadgeAlerta.alertas[0]?.predio_nome || ''}`,
                fontSize: 13,
                fontStyle: 'bold',
                fill: 'white'
              }"
            />
            <!-- Total de alertas -->
            <v-text
              :config="{
                x: 12,
                y: 32,
                text: `${hoverBadgeAlerta.total_alertas} alerta${hoverBadgeAlerta.total_alertas > 1 ? 's' : ''}`,
                fontSize: 12,
                fill: '#E5E7EB'
              }"
            />
            <!-- Severidade -->
            <v-text
              :config="{
                x: 12,
                y: 52,
                text: `Severidade: ${hoverBadgeAlerta.severidade_maxima === 'critica' ? 'Crítica' :
                                    hoverBadgeAlerta.severidade_maxima === 'alta' ? 'Alta' : 'Atenção'}`,
                fontSize: 11,
                fill: hoverBadgeAlerta.severidade_maxima === 'critica' ? '#FCA5A5' :
                      hoverBadgeAlerta.severidade_maxima === 'alta' ? '#FDBA74' : '#FCD34D'
              }"
            />
            <!-- Instrução -->
            <v-text
              :config="{
                x: 12,
                y: 70,
                text: 'Clique para ver detalhes',
                fontSize: 10,
                fontStyle: 'italic',
                fill: '#9CA3AF'
              }"
            />
          </v-group>
        </v-layer>

      </v-stage>
    </v-sheet>

    <!-- Zoom Controls -->
    <ZoomControls
      :scale="stageScale"
      @zoomIn="zoomIn"
      @zoomOut="zoomOut"
      @reset="resetView"
    />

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
