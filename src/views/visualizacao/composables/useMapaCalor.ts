import { ref } from 'vue'
import axios from 'axios'
import { useMapaCalorStore } from '../stores/mapaCalorStore'
import type { DadoMapaCalor } from '../stores/mapaCalorStore'

/**
 * Composable para lógica de negócio do Mapa de Calor
 * @param depositoId - ID do depósito
 * @param nivel - Nível hierárquico ('apartamento', 'predio', 'rua')
 * @param store - Store opcional (para compatibilidade com mapaCalorRuaStore)
 */
export function useMapaCalor(
  depositoId: string,
  nivel: 'apartamento' | 'predio' | 'rua' = 'predio',
  store?: any
) {
  const mapaCalorStore = store || useMapaCalorStore()
  const baseURL = 'http://localhost:3000/api'

  // ========================================
  // Helpers
  // ========================================

  /**
   * Obtém token JWT do localStorage
   */
  const getToken = (): string => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    return user.token || ''
  }

  /**
   * Headers padrão com autenticação
   */
  const getHeaders = () => ({
    Authorization: `Bearer ${getToken()}`
  })

  // ========================================
  // API Calls
  // ========================================

  /**
   * Busca dados do mapa de calor do backend
   */
  const buscarDadosMapaCalor = async (): Promise<void> => {
    // Validar configuração
    const validacao = validarConfiguracao()
    if (!validacao.valido) {
      mapaCalorStore.setErro(validacao.erro || 'Configuração inválida')
      return
    }

    try {
      mapaCalorStore.setCarregando(true)
      mapaCalorStore.limparErro()

      // Construir query params
      const params: any = {
        metrica: mapaCalorStore.metricaSelecionada,
        nivel: nivel
      }

      // Adicionar filtros opcionais
      const filtros = mapaCalorStore.filtros
      if (filtros.produto_id) params.produto_id = filtros.produto_id
      if (filtros.rua_id) params.rua_id = filtros.rua_id
      if (filtros.predio_id) params.predio_id = filtros.predio_id
      if (filtros.andar_numero) params.andar_numero = filtros.andar_numero
      if (filtros.data_inicio) params.data_inicio = filtros.data_inicio
      if (filtros.data_fim) params.data_fim = filtros.data_fim

      // Request
      const response = await axios.get(`${baseURL}/mapa-calor/${depositoId}`, {
        params,
        headers: getHeaders()
      })

      const { dados, escala } = response.data

      // Salvar no store
      mapaCalorStore.setDadosMapaCalor(dados, escala)
    } catch (error: any) {

      let mensagem = 'Erro ao carregar mapa de calor'
      if (error.response?.status === 401) {
        mensagem = 'Sessão expirada. Faça login novamente.'
      } else if (error.response?.status === 404) {
        mensagem = 'Depósito não encontrado'
      } else if (error.response?.data?.erro) {
        mensagem = error.response.data.erro
      }

      mapaCalorStore.setErro(mensagem)
    } finally {
      mapaCalorStore.setCarregando(false)
    }
  }

  /**
   * Busca produtos disponíveis para filtro
   */
  const buscarProdutosDisponiveis = async (): Promise<void> => {
    try {
      const response = await axios.get(`${baseURL}/produtos`, {
        headers: getHeaders()
      })
      mapaCalorStore.setProdutosDisponiveis(response.data)
    } catch (error) {
    }
  }

  /**
   * Busca ruas do depósito para filtro
   */
  const buscarRuasDisponiveis = async (): Promise<void> => {
    try {
      const response = await axios.get(`${baseURL}/ruas/por-deposito/${depositoId}`, {
        headers: getHeaders()
      })
      mapaCalorStore.setRuasDisponiveis(response.data)
    } catch (error) {
    }
  }

  /**
   * Busca prédios (opcionalmente filtrados por rua)
   */
  const buscarPrediosDisponiveis = async (ruaId?: number): Promise<void> => {
    try {
      let url = `${baseURL}/predios`

      if (ruaId) {
        url = `${baseURL}/predios/por-rua/${ruaId}`
      } else {
        // Buscar todos os prédios do depósito
        url = `${baseURL}/predios/por-deposito/${depositoId}`
      }

      const response = await axios.get(url, {
        headers: getHeaders()
      })
      mapaCalorStore.setPrediosDisponiveis(response.data)
    } catch (error) {
    }
  }

  // ========================================
  // Validações
  // ========================================

  /**
   * Valida configuração antes de aplicar mapa de calor
   */
  const validarConfiguracao = (): { valido: boolean; erro?: string } => {
    if (!mapaCalorStore.metricaSelecionada) {
      return { valido: false, erro: 'Selecione uma métrica' }
    }

    // Validar datas se métrica for movimentações
    if (mapaCalorStore.metricaSelecionada === 'movimentacoes') {
      const { data_inicio, data_fim } = mapaCalorStore.filtros

      if (data_inicio && data_fim) {
        const inicio = new Date(data_inicio)
        const fim = new Date(data_fim)

        if (inicio > fim) {
          return {
            valido: false,
            erro: 'Data início deve ser anterior à data fim'
          }
        }
      }
    }

    return { valido: true }
  }

  // ========================================
  // Utilidades de Cores
  // ========================================

  /**
   * Interpola entre duas cores RGB
   */
  const interpolateColor = (color1: string, color2: string, factor: number): string => {
    // Converter hex para RGB
    const hex2rgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16)
      const g = parseInt(hex.slice(3, 5), 16)
      const b = parseInt(hex.slice(5, 7), 16)
      return { r, g, b }
    }

    // Converter RGB para hex
    const rgb2hex = (r: number, g: number, b: number) => {
      return '#' + [r, g, b].map(x => {
        const hex = Math.round(x).toString(16)
        return hex.length === 1 ? '0' + hex : hex
      }).join('')
    }

    const c1 = hex2rgb(color1)
    const c2 = hex2rgb(color2)

    // Interpolar cada canal
    const r = c1.r + factor * (c2.r - c1.r)
    const g = c1.g + factor * (c2.g - c1.g)
    const b = c1.b + factor * (c2.b - c1.b)

    return rgb2hex(r, g, b)
  }

  /**
   * Calcula cor baseada em intensidade normalizada (0-1) com gradiente contínuo
   */
  const calcularCor = (intensidade: number): string => {
    // Pontos de cor na escala (incluindo 100% como ponto final)
    const escala = [
      { valor: 0.0, cor: '#43A047' },   // Verde (0%)
      { valor: 0.25, cor: '#FDD835' },  // Amarelo (25%)
      { valor: 0.5, cor: '#FB8C00' },   // Laranja (50%)
      { valor: 0.75, cor: '#E53935' },  // Vermelho (75%)
      { valor: 1.0, cor: '#D32F2F' }    // Vermelho escuro (100%)
    ]

    // Garantir que intensidade está no intervalo [0, 1]
    intensidade = Math.max(0, Math.min(1, intensidade))

    // Encontrar o segmento correto
    for (let i = 0; i < escala.length - 1; i++) {
      const inicio = escala[i]
      const fim = escala[i + 1]

      if (intensidade >= inicio.valor && intensidade <= fim.valor) {
        // Calcular fator de interpolação dentro do segmento (0 a 1)
        const segmentoRange = fim.valor - inicio.valor
        const posicaoNoSegmento = intensidade - inicio.valor
        const fator = posicaoNoSegmento / segmentoRange

        // Interpolar entre as duas cores
        const cor = interpolateColor(inicio.cor, fim.cor, fator)
        return cor
      }
    }

    // Fallback (não deve acontecer)
    return escala[0].cor
  }

  /**
   * Retorna descrição textual da intensidade
   */
  const getDescricaoIntensidade = (intensidade: number): string => {
    if (intensidade >= 0.75) return 'Sobrecarga'
    if (intensidade >= 0.5) return 'Alta movimentação'
    if (intensidade >= 0.25) return 'Atividade média'
    return 'Baixa atividade'
  }

  /**
   * Escala de cores para legenda
   */
  const escalaLegenda = [
    {
      cor: '#E53935',
      faixa: '75-100%',
      descricao: 'Sobrecarga',
      intensidadeMin: 0.75
    },
    {
      cor: '#FB8C00',
      faixa: '50-75%',
      descricao: 'Alta movimentação',
      intensidadeMin: 0.5
    },
    {
      cor: '#FDD835',
      faixa: '25-50%',
      descricao: 'Zona ativa',
      intensidadeMin: 0.25
    },
    {
      cor: '#43A047',
      faixa: '0-25%',
      descricao: 'Baixa atividade',
      intensidadeMin: 0.0
    },
    {
      cor: '#FFFFFF',
      faixa: 'Sem dados',
      descricao: 'Sem atividade',
      intensidadeMin: -1
    }
  ]

  // ========================================
  // Formatação
  // ========================================

  /**
   * Formata data para exibição
   */
  const formatarData = (data: Date | null): string => {
    if (!data) return ''
    return new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(data)
  }

  /**
   * Formata número com separador de milhares
   */
  const formatarNumero = (num: number): string => {
    return new Intl.NumberFormat('pt-BR').format(num)
  }

  return {
    // API Calls
    buscarDadosMapaCalor,
    buscarProdutosDisponiveis,
    buscarRuasDisponiveis,
    buscarPrediosDisponiveis,

    // Validações
    validarConfiguracao,

    // Utilidades de Cores
    calcularCor,
    getDescricaoIntensidade,
    escalaLegenda,

    // Formatação
    formatarData,
    formatarNumero
  }
}
