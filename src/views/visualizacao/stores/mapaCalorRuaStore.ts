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
 * Interface para filtros do mapa de calor (rua fixa)
 */
export interface FiltrosMapaCalorRua {
  produto_id: number | null
  rua_id: number  // OBRIGATÓRIO e READONLY
  predio_id: number | null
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
 * Interface para prédios disponíveis
 */
export interface PredioDisponivel {
  id: number
  nome: string
  codigo: string
  rua_id: number
}

/**
 * Store Pinia para gerenciar estado do Mapa de Calor no contexto de Rua
 * Especializada para nível 'apartamento' com rua fixa
 */
export const useMapaCalorRuaStore = defineStore('mapaCalorRua', () => {
  // ========================================
  // Estados de Ativação
  // ========================================

  const isMapaCalorAtivo = ref(false)
  const isDrawerAberto = ref(false)

  // ========================================
  // Configuração
  // ========================================

  const metricaSelecionada = ref<'movimentacoes' | 'volumes' | null>(null)

  // Filtros com rua_id obrigatório (será definido ao inicializar)
  const filtros = ref<FiltrosMapaCalorRua>({
    produto_id: null,
    rua_id: 0, // Será definido ao abrir drawer
    predio_id: null,
    andar_numero: null,
    data_inicio: null,
    data_fim: null
  })

  // ========================================
  // Dados da API
  // ========================================

  const dadosMapaCalor = ref<DadoMapaCalorApartamento[]>([])

  const escala = ref<EscalaMapaCalor>({
    min_valor: 0,
    max_valor: 0,
    tipo: ''
  })

  // ========================================
  // Estados de UI
  // ========================================

  const carregando = ref(false)
  const erro = ref<string | null>(null)
  const ultimaAtualizacao = ref<Date | null>(null)

  // ========================================
  // Dados Auxiliares para Filtros
  // ========================================

  const produtosDisponiveis = ref<ProdutoDisponivel[]>([])
  const prediosDisponiveis = ref<PredioDisponivel[]>([])

  // ========================================
  // Computadas
  // ========================================

  const temDados = computed(() => dadosMapaCalor.value.length > 0)

  const metricaAtiva = computed(() => metricaSelecionada.value)

  const filtrosAtivos = computed(() => {
    const ativos = []
    if (filtros.value.produto_id) ativos.push('produto')
    // Não incluir rua pois é fixo
    if (filtros.value.predio_id) ativos.push('prédio')
    if (filtros.value.andar_numero) ativos.push('andar')
    if (filtros.value.data_inicio || filtros.value.data_fim) ativos.push('período')
    return ativos
  })

  const temFiltrosAtivos = computed(() => filtrosAtivos.value.length > 0)

  // Prédios disponíveis já vem filtrados pela rua
  const prediosDisponiveisFiltrados = computed(() => prediosDisponiveis.value)

  // Nome da rua (para exibir no chip)
  const ruaNome = computed(() => {
    if (dadosMapaCalor.value.length > 0) {
      return dadosMapaCalor.value[0].rua_nome
    }
    return ''
  })

  // ========================================
  // Actions - Ativação/Desativação
  // ========================================

  const ativarMapaCalor = () => {
    isMapaCalorAtivo.value = true
    isDrawerAberto.value = true
  }

  const desativarMapaCalor = () => {
    isMapaCalorAtivo.value = false
    isDrawerAberto.value = false
  }

  const toggleMapaCalor = () => {
    if (isMapaCalorAtivo.value) {
      desativarMapaCalor()
    } else if (isDrawerAberto.value) {
      fecharDrawer()
    } else {
      abrirDrawer()
    }
  }

  const abrirDrawer = () => {
    isDrawerAberto.value = true
  }

  const fecharDrawer = () => {
    isDrawerAberto.value = false
  }

  // ========================================
  // Actions - Configuração
  // ========================================

  const setMetrica = (metrica: 'movimentacoes' | 'volumes' | null) => {
    metricaSelecionada.value = metrica

    // Limpar filtros de data se métrica não for movimentações
    if (metrica !== 'movimentacoes') {
      filtros.value.data_inicio = null
      filtros.value.data_fim = null
    }
  }

  const setFiltro = <K extends keyof FiltrosMapaCalorRua>(
    campo: K,
    valor: FiltrosMapaCalorRua[K]
  ) => {
    filtros.value[campo] = valor
  }

  /**
   * Inicializa a rua fixa (chamado ao abrir drawer)
   */
  const setRuaFixa = (ruaId: number) => {
    filtros.value.rua_id = ruaId
  }

  const limparFiltros = () => {
    const ruaIdAtual = filtros.value.rua_id // Preservar rua
    filtros.value = {
      produto_id: null,
      rua_id: ruaIdAtual, // Manter rua fixa
      predio_id: null,
      andar_numero: null,
      data_inicio: null,
      data_fim: null
    }
  }

  // ========================================
  // Actions - Dados
  // ========================================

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
    escala.value = escalaData
    ultimaAtualizacao.value = new Date()
    erro.value = null

    // Ativar mapa após carregar dados com sucesso
    if (dados.length > 0) {
      isMapaCalorAtivo.value = true
    }
  }

  const setCarregando = (valor: boolean) => {
    carregando.value = valor
  }

  const setErro = (mensagem: string) => {
    erro.value = mensagem
    carregando.value = false
  }

  const limparErro = () => {
    erro.value = null
  }

  const limparDados = () => {
    dadosMapaCalor.value = []
    escala.value = { min_valor: 0, max_valor: 0, tipo: '' }
    erro.value = null
    ultimaAtualizacao.value = null
  }

  // ========================================
  // Actions - Dados Auxiliares
  // ========================================

  const setProdutosDisponiveis = (produtos: ProdutoDisponivel[]) => {
    produtosDisponiveis.value = produtos
  }

  const setPrediosDisponiveis = (predios: PredioDisponivel[]) => {
    prediosDisponiveis.value = predios
  }

  // ========================================
  // Actions - Reset
  // ========================================

  const reset = () => {
    isMapaCalorAtivo.value = false
    isDrawerAberto.value = false
    metricaSelecionada.value = null
    filtros.value = {
      produto_id: null,
      rua_id: 0,
      predio_id: null,
      andar_numero: null,
      data_inicio: null,
      data_fim: null
    }
    limparDados()
    produtosDisponiveis.value = []
    prediosDisponiveis.value = []
  }

  return {
    // Estado
    isMapaCalorAtivo,
    isDrawerAberto,
    metricaSelecionada,
    filtros,
    dadosMapaCalor,
    escala,
    carregando,
    erro,
    ultimaAtualizacao,
    produtosDisponiveis,
    prediosDisponiveis,

    // Computadas
    temDados,
    metricaAtiva,
    filtrosAtivos,
    temFiltrosAtivos,
    prediosDisponiveisFiltrados,
    ruaNome,

    // Actions - Ativação
    ativarMapaCalor,
    desativarMapaCalor,
    toggleMapaCalor,
    abrirDrawer,
    fecharDrawer,

    // Actions - Configuração
    setMetrica,
    setFiltro,
    setRuaFixa,
    limparFiltros,

    // Actions - Dados
    setDadosMapaCalor,
    setCarregando,
    setErro,
    limparErro,
    limparDados,

    // Actions - Dados Auxiliares
    setProdutosDisponiveis,
    setPrediosDisponiveis,

    // Actions - Reset
    reset
  }
})
