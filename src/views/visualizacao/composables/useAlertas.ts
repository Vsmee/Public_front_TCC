import { computed } from 'vue'
import axios from 'axios'
import { useAlertasStore } from '../stores/alertasStore'
import type {
  RegraAlerta,
  OcorrenciaAlerta,
  TipoAlerta,
  SeveridadeAlerta
} from '@/types/alertas'

const BASE_URL = 'http://localhost:3000/api'

export function useAlertas(depositoId?: string) {
  const alertasStore = useAlertasStore()

  // Helper para obter token
  const getToken = (): string => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    return user.token || ''
  }

  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`
  })

  // ===========================================
  // Funções de API - Regras
  // ===========================================

  const buscarRegras = async (): Promise<void> => {
    try {
      alertasStore.setCarregandoRegras(true)
      const response = await axios.get(
        `${BASE_URL}/alertas/regras`,
        { headers: getHeaders() }
      )
      alertasStore.setRegras(response.data)
    } catch (error: any) {
      // Se for erro 400/404, significa que o endpoint não existe ainda - retornar array vazio
      if (error.response?.status === 400 || error.response?.status === 404) {
        alertasStore.setRegras([])
      } else {
        alertasStore.setErroRegras(error.response?.data?.error || 'Erro ao carregar regras')
      }
    } finally {
      alertasStore.setCarregandoRegras(false)
    }
  }

  const criarRegra = async (regra: Omit<RegraAlerta, 'id' | 'criado_em' | 'atualizado_em' | 'usuario_id'>): Promise<void> => {
    try {
      const response = await axios.post(
        `${BASE_URL}/alertas/regras`,
        regra,
        { headers: getHeaders() }
      )
      alertasStore.adicionarRegra(response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Erro ao criar regra')
    }
  }

  const atualizarRegra = async (id: number, dadosAtualizados: Partial<RegraAlerta>): Promise<void> => {
    try {
      const response = await axios.put(
        `${BASE_URL}/alertas/regras/${id}`,
        dadosAtualizados,
        { headers: getHeaders() }
      )
      alertasStore.atualizarRegra(id, response.data)
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Erro ao atualizar regra')
    }
  }

  const excluirRegra = async (id: number): Promise<void> => {
    try {
      await axios.delete(
        `${BASE_URL}/alertas/regras/${id}`,
        { headers: getHeaders() }
      )
      alertasStore.removerRegra(id)
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Erro ao excluir regra')
    }
  }

  const toggleStatusRegra = async (id: number, novoStatus: boolean): Promise<void> => {
    await atualizarRegra(id, { ativo: novoStatus })
  }

  // ===========================================
  // Funções de API - Ocorrências
  // ===========================================

  const processarAlertas = async (depId?: string): Promise<void> => {
    const idDeposito = depId || depositoId
    if (!idDeposito) {
      return
    }

    try {

      const response = await axios.post(
        `${BASE_URL}/alertas/processar/${idDeposito}`,
        {},
        { headers: getHeaders() }
      )

    } catch (error: any) {
      // Não lançar erro - continuar para buscar ocorrências existentes
    }
  }

  const buscarOcorrencias = async (depId?: string): Promise<void> => {
    const idDeposito = depId || depositoId
    if (!idDeposito) {
      alertasStore.setErroOcorrencias('ID do depósito não fornecido')
      return
    }

    try {
      alertasStore.setCarregandoOcorrencias(true)

      // Primeiro, processar alertas para gerar/atualizar ocorrências
      await processarAlertas(idDeposito)

      const params: Record<string, any> = {
        deposito_id: idDeposito
      }

      // Adicionar filtros se ativos
      if (alertasStore.filtros.severidade) {
        params.severidade = alertasStore.filtros.severidade
      }
      if (alertasStore.filtros.tipo_alerta) {
        params.tipo_alerta = alertasStore.filtros.tipo_alerta
      }
      if (alertasStore.filtros.resolvido !== null) {
        params.resolvido = alertasStore.filtros.resolvido
      }
      if (alertasStore.filtros.numero_andar !== null) {
        params.numero_andar = alertasStore.filtros.numero_andar
      }

      const response = await axios.get(
        `${BASE_URL}/alertas/ocorrencias`,
        {
          params,
          headers: getHeaders()
        }
      )

      const { alertas, ...agregacao } = response.data

      alertasStore.setDadosAlertas(alertas, {
        total_ocorrencias: agregacao.total_ocorrencias,
        por_severidade: agregacao.por_severidade,
        por_tipo: agregacao.por_tipo
      })


    } catch (error: any) {
      alertasStore.setErroOcorrencias(
        error.response?.data || 'Erro ao carregar alertas'
      )
    } finally {
      alertasStore.setCarregandoOcorrencias(false)
    }
  }

  const resolverOcorrencia = async (alertaId: number): Promise<void> => {
    try {
      await axios.put(
        `${BASE_URL}/alertas/ocorrencias/${alertaId}/resolver`,
        {},
        {
          headers: getHeaders()
        }
      )

      // Atualizar store localmente
      alertasStore.marcarComoResolvido(alertaId)


    } catch (error: any) {
      throw error
    }
  }

  // ===========================================
  // Cores e Ícones por Severidade
  // ===========================================

  const getCor = (severidade: SeveridadeAlerta): string => {
    const cores: Record<SeveridadeAlerta, string> = {
      atencao: '#FFA726',  // Laranja (material orange 400)
      alta: '#FF7043',     // Laranja escuro (material deep-orange 400)
      critica: '#F44336'   // Vermelho (material red 500)
    }
    return cores[severidade]
  }

  const getCorBorda = (severidade: SeveridadeAlerta): string => {
    const cores: Record<SeveridadeAlerta, string> = {
      atencao: '#F57C00',  // Laranja escuro (orange 800)
      alta: '#E64A19',     // Laranja muito escuro (deep-orange 800)
      critica: '#C62828'   // Vermelho escuro (red 800)
    }
    return cores[severidade]
  }

  const getIcone = (tipo: TipoAlerta): string => {
    const icones: Record<TipoAlerta, string> = {
      validade: 'mdi-calendar-alert',
      lotacao: 'mdi-package-variant-closed',
      dwell_estoque: 'mdi-clock-alert',
      dwell_endereco: 'mdi-map-marker-alert',
      movimentacoes: 'mdi-swap-vertical'
    }
    return icones[tipo]
  }

  const getRotulo = (tipo: TipoAlerta): string => {
    const rotulos: Record<TipoAlerta, string> = {
      validade: 'Validade',
      lotacao: 'Lotação',
      dwell_estoque: 'Tempo no Estoque',
      dwell_endereco: 'Tempo no Endereço',
      movimentacoes: 'Movimentações'
    }
    return rotulos[tipo]
  }

  const getSeveridadeRotulo = (severidade: SeveridadeAlerta): string => {
    const rotulos: Record<SeveridadeAlerta, string> = {
      atencao: 'Atenção',
      alta: 'Alta',
      critica: 'Crítica'
    }
    return rotulos[severidade]
  }

  const getSeveridadeColor = (severidade: SeveridadeAlerta): string => {
    const colors: Record<SeveridadeAlerta, string> = {
      atencao: 'orange',
      alta: 'deep-orange',
      critica: 'red'
    }
    return colors[severidade]
  }

  const getTipoColor = (tipo: TipoAlerta): string => {
    const colors: Record<TipoAlerta, string> = {
      validade: 'blue',
      lotacao: 'purple',
      dwell_estoque: 'cyan',
      dwell_endereco: 'teal',
      movimentacoes: 'indigo'
    }
    return colors[tipo]
  }

  // ===========================================
  // Formatação de Dados
  // ===========================================

  const formatarData = (data: string | Date): string => {
    const d = typeof data === 'string' ? new Date(data) : data
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatarDataRelativa = (data: string): string => {
    const agora = new Date()
    const dataAlerta = new Date(data)
    const diffMs = agora.getTime() - dataAlerta.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHoras = Math.floor(diffMs / 3600000)
    const diffDias = Math.floor(diffMs / 86400000)

    if (diffMins < 60) {
      return `${diffMins} min atrás`
    } else if (diffHoras < 24) {
      return `${diffHoras}h atrás`
    } else if (diffDias < 7) {
      return `${diffDias}d atrás`
    } else {
      return formatarData(data)
    }
  }

  // ===========================================
  // Computadas
  // ===========================================

  const alertasPorSeveridade = computed(() => {
    return {
      critica: alertasStore.ocorrencias.filter(a => a.severidade === 'critica'),
      alta: alertasStore.ocorrencias.filter(a => a.severidade === 'alta'),
      atencao: alertasStore.ocorrencias.filter(a => a.severidade === 'atencao')
    }
  })

  return {
    // API - Regras
    buscarRegras,
    criarRegra,
    atualizarRegra,
    excluirRegra,
    toggleStatusRegra,

    // API - Ocorrências
    processarAlertas,
    buscarOcorrencias,
    resolverOcorrencia,

    // Cores e Ícones
    getCor,
    getCorBorda,
    getIcone,
    getRotulo,
    getSeveridadeRotulo,
    getSeveridadeColor,
    getTipoColor,

    // Formatação
    formatarData,
    formatarDataRelativa,

    // Computadas
    alertasPorSeveridade
  }
}
