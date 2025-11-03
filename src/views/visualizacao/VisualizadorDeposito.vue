<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import VisualPlantaKonva from './components/VisualPlantaKonva.vue'
import DialogImportarLayout from './components/DialogImportarLayout.vue'
import EditingSidebar from './components/EditingSidebar.vue'
import NavigationBreadcrumb from './components/NavigationBreadcrumb.vue'
import ObjectDeletionDialog from './components/ObjectDeletionDialog.vue'
import TimelineHistoricoDrawer from './components/TimelineHistoricoDrawer.vue'
import TimelineHistoricoDropdown from './components/TimelineHistoricoDropdown.vue'
import MapaCalorDrawer from './components/MapaCalorDrawer.vue'
import AlertasDrawer from './components/AlertasDrawer.vue'
import { useEditorStore } from './stores/editorStore'
import { useNavegacaoStore } from './stores/navegacaoStore'
import { useMapaCalorStore } from './stores/mapaCalorStore'
import { useAlertasStore } from './stores/alertasStore'
import { useHistoricoStore } from './stores/historicoStore'
import { useCustomizerStore } from '@/stores/customizer'
import { useWarehouseData } from './composables/useWarehouseData'
import { useLayoutManagement } from './composables/useLayoutManagement'
import { useAreaSelection } from './composables/useAreaSelection'
import { useObjectManagement } from './composables/useObjectManagement'
import { useAlertas } from './composables/useAlertas'
import type { MovimentacaoRastreamento } from '@/types/rastreamento'

// Rota e ID do depósito
const route = useRoute()
const id = route.params.id

// Stores
const editorStore = useEditorStore()
const navegacaoStore = useNavegacaoStore()
const mapaCalorStore = useMapaCalorStore()
const alertasStore = useAlertasStore()
const historicoStore = useHistoricoStore()
const customizerStore = useCustomizerStore()

// Composables
const { nomeDeposito, celulas, celulasOriginais, mapaElementos, carregando, erro, recarregarEstrutura, encontrarElementoPorPosicao, encontrarElementoPorId } = useWarehouseData(id)
const { dialogImportar, processarCSV, cancelarImportacao, confirmarImportacao, exportarCSV } = useLayoutManagement(id, celulas, celulasOriginais)
const { buscarOcorrencias } = useAlertas(id as string)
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
  getSelectedAreaPositions,
  handleCellSelection,
  clearCellSelection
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

// Estados do mapa de calor
const mapaCalorAtivo = computed(() => mapaCalorStore.isMapaCalorAtivo)
const dadosMapaCalor = computed(() => mapaCalorStore.dadosMapaCalor)
// Estados dos alertas
const alertasAtivo = computed(() => alertasStore.isAlertasAtivo)
const totalAlertas = computed(() => alertasStore.agregacao.total_ocorrencias)

// Computed properties
const celulasVisiveis = computed(() => celulas.value.filter(c => c.tipo !== 'vazio'))
const hasData = computed(() => celulas.value.length > 0)
const canCreateObjects = computed(() => areaSelectionActive.value && isAreaSelectionValid.value)
const canDeleteObjects = computed(() => {
  // Habilitar exclusão se:
  // 1. Área selecionada com objetos OU
  // 2. Célula selecionada diretamente
  return (areaSelectionActive.value && hasObjectsInSelectedArea.value) ||
         (editorStore.hasSelection && hasObjectsInSelectedArea.value)
})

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
    clearAreaSelectionWithKonva()
  }
})

// Sincronizar seleção de célula com objetosParaExcluir
watch(() => editorStore.selectedObject, (selectedObj) => {
  if (selectedObj && selectedObj.celula.elementoId) {
    // Célula selecionada - popular apenas a posição específica para excluir
    handleCellSelection(selectedObj.celula.elementoId, selectedObj.celula.x, selectedObj.celula.y)
  } else {
    // Nenhuma célula selecionada - limpar
    clearCellSelection()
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

// Funções do modo histórico
const toggleModoHistorico = () => {
  if (historicoStore.isHistoricoAtivo) {
    // Desativar histórico
    historicoStore.desativarHistorico()
  } else {
    // Ativar histórico
    historicoStore.ativarHistorico()

    // Se não tem rastreamento, abrir drawer para seleção
    if (!historicoStore.temRastreamento) {
      historicoStore.abrirDrawer()
    }

    // Desativar modo edição
    if (editMode.value) {
      editMode.value = false
      editorStore.setEditMode(false)
    }
  }
}

// Funções do mapa de calor
const toggleMapaCalor = () => {
  mapaCalorStore.toggleMapaCalor()
}

// Funções dos alertas
const toggleAlertas = async () => {
  const estaAtivo = alertasStore.isAlertasAtivo

  if (estaAtivo) {
    // Se está ativo, desativar e fechar drawer
    alertasStore.isAlertasAtivo = false
    alertasStore.fecharDrawer()
  } else {
    // Se está desativado, PRIMEIRO buscar dados, DEPOIS ativar e abrir filtro
    await buscarOcorrencias()

    // CRÍTICO: Aguardar nextTick para garantir que todas as atualizações reativas
    // do carregamento de dados foram processadas ANTES de ativar a renderização
    await nextTick()

    alertasStore.isAlertasAtivo = true
    alertasStore.abrirDrawer() // Auto-abrir filtro quando ativar alertas
  }
}







// Desativar outros modos quando mapa de calor é ativado
watch(mapaCalorAtivo, (ativo) => {
  if (ativo) {
    // Desativar modo edição e histórico
    if (editMode.value) {
      alternarModoEdicao()
    }
    if (historicoStore.isHistoricoAtivo) {
      historicoStore.desativarHistorico()
    }
  }
})

// Desativar mapa de calor quando outros modos são ativados
watch([editMode, () => historicoStore.isHistoricoAtivo], ([novoEdit, novoHistorico]) => {
  if ((novoEdit || novoHistorico) && mapaCalorAtivo.value) {
    mapaCalorStore.desativarMapaCalor()
  }
})

// ========================================
// CACHE OTIMIZADO PARA MODO HISTÓRICO
// ========================================

// Cache de mapeamento predioId → elementoId (invalidado quando células mudam)
const cachePredioIds = computed(() => {
  const cache = new Map<number, string>()

  celulas.value.forEach(c => {
    if (c.elementoId?.startsWith('predio-')) {
      const dbId = parseInt(c.elementoId.replace('predio-', ''))
      if (!isNaN(dbId)) {
        cache.set(dbId, c.elementoId)
      }
    }
  })

  return cache
})

// Cache de posições de prédios (elementoId → {x, y})
const cachePosicoesPredios = computed(() => {
  const cache = new Map<string, {x: number, y: number}>()

  celulas.value.forEach(c => {
    if (c.elementoId?.startsWith('predio-')) {
      cache.set(c.elementoId, { x: c.x, y: c.y })
    }
  })

  return cache
})

// Função auxiliar OTIMIZADA - usa cache ao invés de find()
const encontrarPredioId = (predioId: number): string | undefined => {
  return predioId ? cachePredioIds.value.get(predioId) : undefined
}

// Dados de histórico MEMOIZADOS - recalcula SOMENTE quando indiceAtual muda
const dadosHistoricoMemoizados = computed(() => {
  if (!historicoStore.isHistoricoAtivo || !historicoStore.movimentacaoAtual) {
    return {
      prediosDestacados: [],
      predioAtual: undefined,
      tipoMovimentacao: undefined,
      setasTransferencia: []
    }
  }

  const movimentacoesVisiveis = historicoStore.cadeiaMovimentacoes.slice(0, historicoStore.indiceAtual + 1)

  // Prédios destacados
  const predioIds = new Set<string>()
  movimentacoesVisiveis.forEach(mov => {
    const predioId = encontrarPredioId(mov.predio_id)
    if (predioId) predioIds.add(predioId)
  })

  // Prédio atual
  const predioAtual = encontrarPredioId(historicoStore.movimentacaoAtual.predio_id)

  // Setas de transferência
  const setas: Array<{
    origemX: number
    origemY: number
    destinoX: number
    destinoY: number
  }> = []

  for (let i = 1; i < movimentacoesVisiveis.length; i++) {
    const movAnterior = movimentacoesVisiveis[i - 1]
    const movAtual = movimentacoesVisiveis[i]

    if (movAtual.tipo_movimentacao === 'transferencia') {
      const predioOrigemId = encontrarPredioId(movAnterior.predio_id)
      const predioDestinoId = encontrarPredioId(movAtual.predio_id)

      if (predioOrigemId && predioDestinoId) {
        const posOrigem = cachePosicoesPredios.value.get(predioOrigemId)
        const posDestino = cachePosicoesPredios.value.get(predioDestinoId)

        if (posOrigem && posDestino) {
          setas.push({
            origemX: posOrigem.x,
            origemY: posOrigem.y,
            destinoX: posDestino.x,
            destinoY: posDestino.y
          })
        }
      }
    }
  }

  return {
    prediosDestacados: Array.from(predioIds),
    predioAtual,
    tipoMovimentacao: historicoStore.movimentacaoAtual.tipo_movimentacao,
    setasTransferencia: setas
  }
})

// Extrair propriedades individuais para compatibilidade com template
const prediosDestacados = computed(() => dadosHistoricoMemoizados.value.prediosDestacados)
const predioAtualId = computed(() => dadosHistoricoMemoizados.value.predioAtual)
const tipoMovimentacaoAtual = computed(() => dadosHistoricoMemoizados.value.tipoMovimentacao)
const setasTransferencia = computed(() => dadosHistoricoMemoizados.value.setasTransferencia)

// Inicializar navegação quando componente for montado
onMounted(async () => {
  if (id && nomeDeposito.value) {
    navegacaoStore.inicializarDeposito(id as string, nomeDeposito.value)
  }

  // Verificar se deve ativar modo rastreamento automaticamente
  const rastreamento = route.query.rastreamento
  const movimentacaoId = route.query.movimentacaoId

  if (rastreamento === 'true' && movimentacaoId) {
    // Ativar modo histórico (sem abrir drawer)
    historicoStore.ativarHistorico()

    // Carregar automaticamente a movimentação
    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token

      // Buscar detalhes da movimentação
      const responseMovimentacao = await axios.get(
        `http://localhost:3000/api/movimentacoes/${movimentacaoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      const movimentacao = responseMovimentacao.data

      // Buscar cadeia de rastreamento
      const responseCadeia = await axios.get(
        `http://localhost:3000/api/movimentacoes/${movimentacaoId}/rastrear`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      const cadeia = responseCadeia.data.cadeia_completa || []

      // Ordenar por nível (do maior para o menor = da raiz até a movimentação selecionada)
      cadeia.sort((a: any, b: any) => b.nivel - a.nivel)

      // Montar objeto do produto
      const produto = {
        id: movimentacao.produto_id,
        nome: movimentacao.produto_nome,
        codigo: movimentacao.produto_codigo
      }

      // Carregar cadeia na store (isso fecha o drawer automaticamente)
      historicoStore.carregarCadeia(cadeia, produto)
    } catch (error) {
      console.error('Erro ao carregar rastreamento automático:', error)
      // Em caso de erro, abrir drawer para seleção manual
      historicoStore.abrirDrawer()
    }
  }

  // Buscar alertas se o switch estiver ligado ao entrar no depósito
  if (alertasStore.isAlertasAtivo) {
    await buscarOcorrencias()
  }
})

// Observar mudanças no nome do depósito para atualizar navegação
watch(nomeDeposito, (newName) => {
  if (id && newName) {
    navegacaoStore.inicializarDeposito(id as string, newName)
  }
})

// Desativar modo de edição ao sair da página
onUnmounted(() => {
  editorStore.setEditMode(false)
  clearAreaSelectionWithKonva()
})

</script>

<template>
  <div
    class="visualizador-deposito"
    :class="{ 'sidebar-mini': customizerStore.mini_sidebar }"
  >
    <!-- Breadcrumb de Navegação com Toolbar Integrado -->
    <NavigationBreadcrumb
      showToolbar
      :show-file-menu="true"
      :show-historico="true"
      :show-mapa-calor="true"
      :show-alertas="true"
      :show-edit-mode="true"
      :show-create-buttons="true"
      :hasData="hasData"
      :editMode="editMode"
      :modoHistorico="historicoStore.isHistoricoAtivo"
      :mapaCalorAtivo="mapaCalorAtivo"
      :alertasAtivo="alertasAtivo"
      :totalAlertas="totalAlertas"
      :canCreateObjects="canCreateObjects"
      :canDeleteObjects="canDeleteObjects"
      :areaSelectionActive="areaSelectionActive"
      :selectedArea="selectedArea"
      :isAreaSelectionValid="isAreaSelectionValid"
      :hasObjectsInSelectedArea="hasObjectsInSelectedArea"
      :objectsCount="objetosParaExcluir.length"
      :salvandoPosicao="salvandoPosicao"
      @openImportDialog="dialogImportar = true"
      @cancelImport="cancelarImportacao"
      @confirmImport="confirmarImportacao"
      @exportLayout="exportarCSV"
      @toggleEditMode="alternarModoEdicao"
      @toggleHistorico="toggleModoHistorico"
      @toggleMapaCalor="toggleMapaCalor"
      @toggleAlertas="toggleAlertas"
      @createStreet="iniciarCriacaoRua"
      @createBuilding="iniciarCriacaoPredio"
      @deleteObjects="iniciarExclusao"
      @clearAreaSelection="clearAreaSelectionWithKonva"
    />

    <!-- Canvas Konva - Ocupa todo o espaço restante -->
    <div style="flex: 1; min-height: 0; overflow: hidden;">
      <VisualPlantaKonva
      ref="visualPlantaKonvaRef"
      v-if="celulas.length > 0"
      :celulas="celulas"
      :mapaElementos="mapaElementos"
      :hasObjectsInSelectedArea="hasObjectsInSelectedArea"
      :encontrarElementoPorPosicao="encontrarElementoPorPosicao"
      :encontrarElementoPorId="encontrarElementoPorId"
      :modoHistorico="historicoStore.isHistoricoAtivo"
      :prediosDestacados="prediosDestacados"
      :predioAtual="predioAtualId"
      :tipoMovimentacao="tipoMovimentacaoAtual"
      :setasTransferencia="setasTransferencia"
      :mapaCalorAtivo="mapaCalorAtivo"
      :dadosMapaCalor="dadosMapaCalor"
      :depositoId="id as string"
      @cellMoved="handleCellMoved"
      @areaSelected="handleAreaSelection"
      @areaCleared="clearAreaSelectionWithKonva"
    />
    </div>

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

    <!-- Drawer de Mapa de Calor -->
    <MapaCalorDrawer
      v-model="mapaCalorStore.isDrawerAberto"
      :depositoId="id as string"
      @aplicar="() => {}"
      @fechar="mapaCalorStore.fecharDrawer()"
    />

    <!-- Drawer de Alertas -->
    <AlertasDrawer
      v-model="alertasStore.isDrawerAberto"
      :depositoId="id as string"
      @fechar="alertasStore.fecharDrawer()"
    />

    <!-- Drawer de Histórico -->
    <TimelineHistoricoDrawer />

    <!-- Dropdown de Histórico (sobreposto) -->
    <TimelineHistoricoDropdown />
  </div>
</template>

<style scoped>
.visualizador-deposito {
  position: fixed;
  top: 80px; /* Altura do v-app-bar */
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: left 0.2s ease-in-out;
  margin: 0 !important;
  padding: 0 !important;
  border-radius: 0 !important;
}

/* Mobile: sem sidebar fixa */
@media (max-width: 959px) {
  .visualizador-deposito {
    left: 0 !important;
  }
}

/* Desktop: ajustar para largura da sidebar */
@media (min-width: 960px) {
  .visualizador-deposito {
    left: 270px; /* Largura padrão da sidebar */
  }

  .visualizador-deposito.sidebar-mini {
    left: 80px; /* Largura da sidebar mini */
  }
}
</style>

<style>
/* Remover padding e margin do container pai quando estiver na visualização */
.visualizador-deposito .v-container.page-wrapper {
  padding: 0 !important;
  margin: 0 !important;
  min-height: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
}

.v-application .v-main {
  margin-right: 0 !important;
}

/* Garantir que não há overflow no body/html */
html, body {
  overflow: hidden !important;
}
</style>

