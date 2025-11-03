import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type {
  RegraAlerta,
  OcorrenciaAlerta,
  BadgeAlerta,
  AgregacaoAlertas,
  FiltrosAlertas,
  SeveridadeAlerta
} from '@/types/alertas'

export const useAlertasStore = defineStore('alertas', () => {
  // ========================================
  // Estados de Ativação/Visualização
  // ========================================

  const isAlertasAtivo = ref(false)
  const isDrawerAberto = ref(false)
  const isPainelDetalhesAberto = ref(false)

  // ========================================
  // Dados das Regras
  // ========================================

  const regras = ref<RegraAlerta[]>([])
  const carregandoRegras = ref(false)
  const erroRegras = ref<string | null>(null)

  // ========================================
  // Dados das Ocorrências
  // ========================================

  const ocorrencias = ref<OcorrenciaAlerta[]>([])
  const agregacao = ref<AgregacaoAlertas>({
    total_ocorrencias: 0,
    por_severidade: { atencao: 0, alta: 0, critica: 0 },
    por_tipo: {}
  })

  // ========================================
  // Filtros
  // ========================================

  const filtros = ref<FiltrosAlertas>({
    severidade: null,
    tipo_alerta: null,
    resolvido: false, // Padrão: mostrar apenas não resolvidos
    numero_andar: null
  })

  // ========================================
  // Estados de UI
  // ========================================

  const carregandoOcorrencias = ref(false)
  const erroOcorrencias = ref<string | null>(null)
  const ultimaAtualizacao = ref<Date | null>(null)

  // Alerta selecionado para exibir detalhes
  const alertaSelecionado = ref<OcorrenciaAlerta | null>(null)

  // Badges para renderização no canvas
  const badges = ref<BadgeAlerta[]>([])

  // ========================================
  // Computadas
  // ========================================

  const regrasAtivas = computed(() =>
    regras.value.filter(r => r.ativo)
  )

  const regrasInativas = computed(() =>
    regras.value.filter(r => !r.ativo)
  )

  // Ocorrências agrupadas por prédio (para renderização eficiente)
  const ocorrenciasPorPredio = computed(() => {
    const mapa = new Map<number, OcorrenciaAlerta[]>()

    ocorrencias.value.forEach(ocorrencia => {
      if (!ocorrencia.predio_id) return

      const predioId = ocorrencia.predio_id
      if (!mapa.has(predioId)) {
        mapa.set(predioId, [])
      }
      mapa.get(predioId)!.push(ocorrencia)
    })

    return mapa
  })

  // Badges para renderização no canvas (posições únicas com severidade mais alta)
  const badgesParaCanvas = computed(() => {
    const badgesArray: BadgeAlerta[] = []


    ocorrenciasPorPredio.value.forEach((alertas, predioId) => {
      // Pegar posições do primeiro alerta (todos do mesmo prédio têm mesmas posições)
      const posicoes = alertas[0]?.predio_posicoes
      if (!posicoes || posicoes.length === 0) {
        return
      }

      // Determinar severidade máxima
      const severidades: Record<SeveridadeAlerta, number> = { critica: 3, alta: 2, atencao: 1 }
      const severidadeMaxima = alertas.reduce((max, alerta) => {
        return severidades[alerta.severidade] > severidades[max]
          ? alerta.severidade
          : max
      }, 'atencao' as SeveridadeAlerta)

      badgesArray.push({
        predio_id: predioId,
        posicoes,
        severidade_maxima: severidadeMaxima,
        total_alertas: alertas.length,
        alertas
      })
    })

    return badgesArray
  })

  const temDados = computed(() => ocorrencias.value.length > 0)

  const temFiltrosAtivos = computed(() => {
    return filtros.value.severidade !== null ||
           filtros.value.tipo_alerta !== null ||
           filtros.value.resolvido !== null ||
           filtros.value.numero_andar !== null
  })

  const totalOcorrencias = computed(() => agregacao.value.total_ocorrencias)

  const ocorrenciasPorSeveridade = computed(() => agregacao.value.por_severidade)

  const temOcorrenciasCriticas = computed(() =>
    ocorrenciasPorSeveridade.value.critica > 0
  )

  // ========================================
  // Actions - Ativação/Desativação
  // ========================================

  const ativarAlertas = () => {
    isAlertasAtivo.value = true
    isDrawerAberto.value = true
  }

  const desativarAlertas = () => {
    isAlertasAtivo.value = false
    isDrawerAberto.value = false
    isPainelDetalhesAberto.value = false
    alertaSelecionado.value = null
  }

  const toggleAlertas = () => {
    if (isAlertasAtivo.value || isDrawerAberto.value) {
      desativarAlertas()
    } else {
      ativarAlertas()
    }
  }

  const abrirDrawer = () => {
    isDrawerAberto.value = true
  }

  const fecharDrawer = () => {
    isDrawerAberto.value = false
  }

  const abrirPainelDetalhes = (alerta: OcorrenciaAlerta) => {
    alertaSelecionado.value = alerta
    isPainelDetalhesAberto.value = true
  }

  const fecharPainelDetalhes = () => {
    isPainelDetalhesAberto.value = false
    alertaSelecionado.value = null
  }

  // ========================================
  // Actions - Filtros
  // ========================================

  const setFiltro = <K extends keyof FiltrosAlertas>(
    campo: K,
    valor: FiltrosAlertas[K]
  ) => {
    filtros.value[campo] = valor
  }

  const limparFiltros = () => {
    filtros.value = {
      severidade: null,
      tipo_alerta: null,
      resolvido: false,
      numero_andar: null
    }
  }

  // ========================================
  // Actions - Regras
  // ========================================

  const setRegras = (novasRegras: RegraAlerta[]) => {
    regras.value = novasRegras
    erroRegras.value = null
  }

  const adicionarRegra = (regra: RegraAlerta) => {
    regras.value.push(regra)
  }

  const atualizarRegra = (id: number, dadosAtualizados: Partial<RegraAlerta>) => {
    const index = regras.value.findIndex(r => r.id === id)
    if (index !== -1) {
      regras.value[index] = { ...regras.value[index], ...dadosAtualizados }
    }
  }

  const removerRegra = (id: number) => {
    regras.value = regras.value.filter(r => r.id !== id)
  }

  const setErroRegras = (erro: string) => {
    erroRegras.value = erro
  }

  const setCarregandoRegras = (valor: boolean) => {
    carregandoRegras.value = valor
  }

  // ========================================
  // Actions - Ocorrências
  // ========================================

  const setDadosAlertas = (
    dados: OcorrenciaAlerta[],
    agregacaoData: AgregacaoAlertas
  ) => {

    ocorrencias.value = dados
    agregacao.value = agregacaoData
    ultimaAtualizacao.value = new Date()
    erroOcorrencias.value = null


    // NÃO ativar automaticamente aqui - deixar o controle para quem chamou
    // Isso evita race condition com múltiplas atualizações reativas simultâneas
  }

  const setCarregandoOcorrencias = (valor: boolean) => {
    carregandoOcorrencias.value = valor
  }

  const setErroOcorrencias = (erro: string) => {
    erroOcorrencias.value = erro
    carregandoOcorrencias.value = false
  }

  const limparErro = () => {
    erroOcorrencias.value = null
    erroRegras.value = null
  }

  const limparDados = () => {
    ocorrencias.value = []
    agregacao.value = {
      total_ocorrencias: 0,
      por_severidade: { atencao: 0, alta: 0, critica: 0 },
      por_tipo: {}
    }
    erroOcorrencias.value = null
    ultimaAtualizacao.value = null
  }

  // ========================================
  // Actions - Resolver Alertas
  // ========================================

  const marcarComoResolvido = (alertaId: number) => {
    const index = ocorrencias.value.findIndex(a => a.id === alertaId)
    if (index !== -1) {
      ocorrencias.value[index].resolvido = true
      ocorrencias.value[index].resolvido_em = new Date().toISOString()

      // Atualizar agregação
      agregacao.value.total_ocorrencias--
      agregacao.value.por_severidade[ocorrencias.value[index].severidade]--
    }
  }

  // ========================================
  // Actions - Badges
  // ========================================

  const setBadges = (novosBadges: BadgeAlerta[]) => {
    badges.value = novosBadges
  }

  const limparBadges = () => {
    badges.value = []
  }

  // ========================================
  // Actions - Reset
  // ========================================

  const reset = () => {
    isAlertasAtivo.value = false
    isDrawerAberto.value = false
    isPainelDetalhesAberto.value = false
    alertaSelecionado.value = null
    limparFiltros()
    limparDados()
    regras.value = []
    badges.value = []
    ultimaAtualizacao.value = null
    erroRegras.value = null
    erroOcorrencias.value = null
  }

  return {
    // Estado
    isAlertasAtivo,
    isDrawerAberto,
    isPainelDetalhesAberto,
    regras,
    carregandoRegras,
    erroRegras,
    ocorrencias,
    agregacao,
    filtros,
    carregandoOcorrencias,
    erroOcorrencias,
    ultimaAtualizacao,
    alertaSelecionado,
    badges,

    // Computadas
    regrasAtivas,
    regrasInativas,
    ocorrenciasPorPredio,
    badgesParaCanvas,
    temDados,
    temFiltrosAtivos,
    totalOcorrencias,
    ocorrenciasPorSeveridade,
    temOcorrenciasCriticas,

    // Actions - Ativação
    ativarAlertas,
    desativarAlertas,
    toggleAlertas,
    abrirDrawer,
    fecharDrawer,
    abrirPainelDetalhes,
    fecharPainelDetalhes,

    // Actions - Filtros
    setFiltro,
    limparFiltros,

    // Actions - Regras
    setRegras,
    adicionarRegra,
    atualizarRegra,
    removerRegra,
    setErroRegras,
    setCarregandoRegras,

    // Actions - Dados
    setDadosAlertas,
    setCarregandoOcorrencias,
    setErroOcorrencias,
    limparErro,
    limparDados,
    marcarComoResolvido,

    // Actions - Badges
    setBadges,
    limparBadges,

    // Actions - Reset
    reset
  }
})
