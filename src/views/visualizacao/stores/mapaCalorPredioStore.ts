import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

/**
 * Interface para um dado do mapa de calor (nível apartamento)
 */
export interface DadoMapaCalorApartamento {
  apartamento_id: number
  apartamento_nome: string
  apartamento_codigo: string
  andar_numero: number
  predio_id: number
  predio_nome: string
  predio_codigo: string
  rua_id: number
  rua_nome: string
  rua_codigo: string
  total_movimentacoes?: string
  total_volumes?: string
  valor_bruto: number
  intensidade_normalizada: number
  percentual: number
}

/**
 * Interface para filtros do mapa de calor (prédio fixo)
 */
export interface FiltrosMapaCalorPredio {
  produto_id: number | null
  predio_id: number  // OBRIGATÓRIO e READONLY
  andar_numero: number | null
  data_inicio: string | null
  data_fim: string | null
}

/**
 * Interface para escala de intensidades
 */
export interface EscalaMapaCalor {
  min_valor: number
  max_valor: number
  tipo: string
}

/**
 * Interface para produtos disponíveis
 */
export interface ProdutoDisponivel {
  id: number
  nome: string
  codigo: string
}

/**
 * Store do Mapa de Calor para contexto de Prédio
 */
export const useMapaCalorPredioStore = defineStore('mapaCalorPredio', () => {
  // ========================================
  // Estados
  // ========================================

  const isMapaCalorAtivo = ref(false)
  const isDrawerAberto = ref(false)
  const dadosMapaCalor = ref<DadoMapaCalorApartamento[]>([])
  const escalaAtual = ref<EscalaMapaCalor | null>(null)
  const carregando = ref(false)
  const erro = ref<string | null>(null)

  // Métrica selecionada
  const metricaSelecionada = ref<'movimentacoes' | 'volumes'>('movimentacoes')

  // Filtros (predio_id é obrigatório e fixo)
  const filtros = ref<FiltrosMapaCalorPredio>({
    produto_id: null,
    predio_id: 0,  // Será setado ao abrir o drawer
    andar_numero: null,
    data_inicio: null,
    data_fim: null
  })

  // Listas de opções para os filtros
  const produtosDisponiveis = ref<ProdutoDisponivel[]>([])
  const andaresDisponiveis = ref<number[]>([])

  // ========================================
  // Getters
  // ========================================

  const temFiltrosAtivos = computed(() => {
    return !!(
      filtros.value.produto_id ||
      filtros.value.andar_numero ||
      filtros.value.data_inicio ||
      filtros.value.data_fim
    )
  })

  const predioFixo = computed(() => filtros.value.predio_id)

  // ========================================
  // Actions
  // ========================================

  /**
   * Definir prédio fixo (obrigatório antes de usar o mapa de calor)
   */
  const setPredioFixo = (predioId: number) => {
    filtros.value.predio_id = predioId
  }

  /**
   * Ativar/desativar mapa de calor
   */
  const toggleMapaCalor = () => {
    if (isMapaCalorAtivo.value) {
      desativarMapaCalor()
    } else {
      ativarMapaCalor()
    }
  }

  const ativarMapaCalor = () => {
    isMapaCalorAtivo.value = true
    abrirDrawer()
  }

  const desativarMapaCalor = () => {
    isMapaCalorAtivo.value = false
    limparDados()
  }

  /**
   * Abrir/fechar drawer
   */
  const abrirDrawer = () => {
    isDrawerAberto.value = true
  }

  const fecharDrawer = () => {
    isDrawerAberto.value = false
  }

  /**
   * Setar métrica selecionada
   */
  const setMetrica = (metrica: 'movimentacoes' | 'volumes') => {
    metricaSelecionada.value = metrica
  }

  /**
   * Setar produtos disponíveis
   */
  const setProdutosDisponiveis = (produtos: ProdutoDisponivel[]) => {
    produtosDisponiveis.value = produtos
  }

  /**
   * Setar andares disponíveis
   */
  const setAndaresDisponiveis = (andares: number[]) => {
    andaresDisponiveis.value = andares
  }

  /**
   * Setar dados do mapa de calor
   */
  const setDadosMapaCalor = (dados: DadoMapaCalorApartamento[], escalaData: EscalaMapaCalor) => {
    // Recalcular normalização baseada nos valores brutos retornados
    if (dados.length > 0) {
      const valores = dados.map(d => d.valor_bruto)
      const maxValor = Math.max(...valores)
      const minValor = Math.min(...valores)

      // Renormalizar intensidade_normalizada para usar o máximo real
      dados = dados.map(dado => {
        const intensidade = maxValor > 0 ? dado.valor_bruto / maxValor : 0
        return {
          ...dado,
          intensidade_normalizada: intensidade
        }
      })
    }

    dadosMapaCalor.value = dados
    escalaAtual.value = escalaData

    // Ativar mapa após carregar dados com sucesso
    if (dados.length > 0) {
      isMapaCalorAtivo.value = true
    }
  }

  /**
   * Limpar dados do mapa de calor
   */
  const limparDados = () => {
    dadosMapaCalor.value = []
    escalaAtual.value = null
  }

  /**
   * Limpar filtros opcionais
   */
  const limparFiltros = () => {
    filtros.value.produto_id = null
    filtros.value.andar_numero = null
    filtros.value.data_inicio = null
    filtros.value.data_fim = null
  }

  /**
   * Setar estado de carregamento
   */
  const setCarregando = (estado: boolean) => {
    carregando.value = estado
  }

  /**
   * Setar mensagem de erro
   */
  const setErro = (mensagem: string | null) => {
    erro.value = mensagem
  }

  /**
   * Limpar erro
   */
  const limparErro = () => {
    erro.value = null
  }

  /**
   * Resetar todo o estado
   */
  const resetar = () => {
    isMapaCalorAtivo.value = false
    isDrawerAberto.value = false
    dadosMapaCalor.value = []
    escalaAtual.value = null
    carregando.value = false
    erro.value = null
    metricaSelecionada.value = 'movimentacoes'
    filtros.value = {
      produto_id: null,
      predio_id: 0,
      andar_numero: null,
      data_inicio: null,
      data_fim: null
    }
    produtosDisponiveis.value = []
    andaresDisponiveis.value = []
  }

  // ========================================
  // Retornar API pública
  // ========================================

  return {
    // Estados
    isMapaCalorAtivo,
    isDrawerAberto,
    dadosMapaCalor,
    escalaAtual,
    carregando,
    erro,
    metricaSelecionada,
    filtros,
    produtosDisponiveis,
    andaresDisponiveis,

    // Getters
    temFiltrosAtivos,
    predioFixo,

    // Actions
    setPredioFixo,
    toggleMapaCalor,
    ativarMapaCalor,
    desativarMapaCalor,
    abrirDrawer,
    fecharDrawer,
    setMetrica,
    setProdutosDisponiveis,
    setAndaresDisponiveis,
    setDadosMapaCalor,
    limparDados,
    limparFiltros,
    setCarregando,
    setErro,
    limparErro,
    resetar
  }
})
