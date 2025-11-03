import { ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useWarehouseCache } from './useWarehouseCache'

// Interfaces para tipagem dos dados da API
export interface ApiApartamento {
  id: number
  nome: string
  codigo: string
}

export interface ApiAndar {
  id: number
  numero: number
  apartamentos: ApiApartamento[]
}

export interface ApiPredio {
  id: number
  nome: string
  codigo: string
  andares: ApiAndar[]
}

export interface ApiRua {
  id: number
  nome: string
  codigo: string
  predios: ApiPredio[]
}

export interface ApiEstruturaCompleta {
  deposito: number
  nome: string
  ruas: ApiRua[]
}

// Interface para filtros da API
export interface EstruturaFiltros {
  rua_id?: number
  predio_id?: number
}

// Interface para cache
interface CacheEntry {
  data: ApiEstruturaCompleta
  timestamp: number
  filters: EstruturaFiltros
}

export const useWarehouseApi = () => {
  const authStore = useAuthStore()
  const warehouseCache = useWarehouseCache()

  // Estados reativos
  const carregando = ref(false)
  const erro = ref<string | null>(null)

  // URL base da API
  const baseUrl = computed(() => 'http://localhost:3000/api')

  // Headers padrão com autenticação (seguindo padrão do projeto)
  const headers = computed(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    }
  })

  // Função principal para buscar estrutura completa
  const buscarEstruturaCompleta = async (
    depositoId: number,
    filtros: EstruturaFiltros = {}
  ): Promise<ApiEstruturaCompleta> => {
    // Verificar cache primeiro
    const dadosCache = warehouseCache.warehouse.getEstrutura(depositoId, filtros)
    if (dadosCache) {
      return dadosCache as ApiEstruturaCompleta
    }

    carregando.value = true
    erro.value = null

    try {
      // Construir query parameters
      const params = new URLSearchParams()
      if (filtros.rua_id) params.append('rua_id', filtros.rua_id.toString())
      if (filtros.predio_id) params.append('predio_id', filtros.predio_id.toString())

      const url = `${baseUrl.value}/depositos/${depositoId}/estrutura-completa${
        params.toString() ? `?${params.toString()}` : ''
      }`

      const response = await fetch(url, {
        method: 'GET',
        headers: headers.value
      })

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Sessão expirada. Faça login novamente.')
        }
        if (response.status === 403) {
          throw new Error('Acesso negado. Verifique suas permissões.')
        }
        if (response.status === 404) {
          throw new Error('Depósito não encontrado.')
        }

        throw new Error(`Erro na API: ${response.status} - ${response.statusText}`)
      }

      const data: ApiEstruturaCompleta = await response.json()

      // Armazenar no cache
      warehouseCache.warehouse.setEstrutura(depositoId, filtros, data)

      return data

    } catch (error) {
      const mensagemErro = error instanceof Error ? error.message : 'Erro desconhecido'
      erro.value = mensagemErro
      throw error
    } finally {
      carregando.value = false
    }
  }

  // Função específica para buscar dados de uma rua
  const buscarDadosRua = async (depositoId: number, ruaId: number) => {
    const estrutura = await buscarEstruturaCompleta(depositoId, { rua_id: ruaId })

    if (!estrutura.ruas || estrutura.ruas.length === 0) {
      throw new Error('Rua não encontrada')
    }

    return estrutura.ruas[0]
  }

  // Função específica para buscar dados de um prédio
  const buscarDadosPredio = async (depositoId: number, predioId: number) => {
    const estrutura = await buscarEstruturaCompleta(depositoId, { predio_id: predioId })

    if (!estrutura.ruas || estrutura.ruas.length === 0 ||
        !estrutura.ruas[0].predios || estrutura.ruas[0].predios.length === 0) {
      throw new Error('Prédio não encontrado')
    }

    return estrutura.ruas[0].predios[0]
  }

  // Função para calcular ocupação de um prédio
  const calcularOcupacaPredio = (predio: ApiPredio): number => {
    if (!predio.andares || predio.andares.length === 0) return 0

    const totalAndares = predio.andares.length
    const andaresOcupados = predio.andares.filter(andar =>
      andar.apartamentos && andar.apartamentos.length > 0
    ).length

    return Math.round((andaresOcupados / totalAndares) * 100)
  }

  // Função para calcular ocupação de uma rua
  const calcularOcupacaoRua = (rua: ApiRua): number => {
    if (!rua.predios || rua.predios.length === 0) return 0

    const ocupacoesPredios = rua.predios.map(predio => calcularOcupacaPredio(predio))
    const ocupacaoMedia = ocupacoesPredios.reduce((acc, ocupacao) => acc + ocupacao, 0) / ocupacoesPredios.length

    return Math.round(ocupacaoMedia)
  }

  // Função para converter dados da API para formato do componente VistaLateralRua
  const converterParaVistaLateral = (rua: ApiRua) => {
    return {
      id: rua.id.toString(),
      nome: rua.nome,
      predios: rua.predios.map(predio => ({
        id: predio.id.toString(),
        nome: predio.nome,
        posicaoNaRua: 1, // TODO: Implementar posicionamento real quando disponível na API
        totalAndares: predio.andares.length,
        ocupacao: calcularOcupacaPredio(predio)
      }))
    }
  }

  // Função para converter andares para o formato esperado pelo componente
  const converterAndaresParaMapa = (predios: ApiPredio[]) => {
    const mapa = new Map()

    predios.forEach(predio => {
      const andares = predio.andares.map(andar => ({
        id: `${predio.id}-andar-${andar.numero}`,
        numero: andar.numero,
        apartamento: {
          id: andar.apartamentos[0]?.id?.toString() || `${predio.id}-apt-${andar.numero}`,
          nome: andar.apartamentos[0]?.nome || `${predio.nome}-${andar.numero}`,
          ocupado: andar.apartamentos && andar.apartamentos.length > 0
        }
      }))

      mapa.set(predio.id.toString(), andares)
    })

    return mapa
  }

  // Função para limpar cache (útil para refresh manual)
  const limparCache = () => {
    warehouseCache.clear()
  }

  // Função para invalidar cache de um depósito específico
  const limparCacheDeposito = (depositoId: number) => {
    return warehouseCache.warehouse.invalidateDeposito(depositoId)
  }

  // Função para obter métricas do cache
  const metricsCache = computed(() => warehouseCache.metrics)

  return {
    // Estados reativos
    carregando,
    erro,

    // Funções principais
    buscarEstruturaCompleta,
    buscarDadosRua,
    buscarDadosPredio,

    // Funções de cálculo
    calcularOcupacaPredio,
    calcularOcupacaoRua,

    // Funções de conversão
    converterParaVistaLateral,
    converterAndaresParaMapa,

    // Funções de cache
    limparCache,
    limparCacheDeposito,
    metricsCache
  }
}