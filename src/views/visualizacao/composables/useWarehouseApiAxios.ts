import { ref, computed } from 'vue'
import axios from 'axios'
import { useWarehouseCache } from './useWarehouseCache'

// Interfaces para tipagem dos dados da API (reutilizando as mesmas)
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

export const useWarehouseApiAxios = () => {
  const warehouseCache = useWarehouseCache()

  // Estados reativos
  const carregando = ref(false)
  const erro = ref<string | null>(null)

  // URL base da API
  const baseUrl = 'http://localhost:3000/api'

  // Headers padrão com autenticação (seguindo padrão do projeto)
  const getHeaders = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    return {
      Authorization: `Bearer ${user.token}`
    }
  }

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

      const url = `${baseUrl}/depositos/${depositoId}/estrutura-completa${
        params.toString() ? `?${params.toString()}` : ''
      }`

      const response = await axios.get(url, {
        headers: getHeaders()
      })

      const data: ApiEstruturaCompleta = response.data

      // Armazenar no cache
      warehouseCache.warehouse.setEstrutura(depositoId, filtros, data)

      return data

    } catch (error: any) {
      let mensagemErro = 'Erro desconhecido'

      if (error.response) {
        // Erro da API
        const status = error.response.status
        if (status === 401) {
          mensagemErro = 'Sessão expirada. Faça login novamente.'
        } else if (status === 403) {
          mensagemErro = 'Acesso negado. Verifique suas permissões.'
        } else if (status === 404) {
          mensagemErro = 'Depósito não encontrado.'
        } else {
          mensagemErro = `Erro na API: ${status} - ${error.response.statusText}`
        }
      } else if (error.request) {
        mensagemErro = 'Erro de conexão com o servidor'
      } else {
        mensagemErro = error.message
      }

      erro.value = mensagemErro
      throw new Error(mensagemErro)
    } finally {
      carregando.value = false
    }
  }

  // Função específica para buscar dados de uma rua
  const buscarDadosRua = async (depositoId: number, ruaId: number) => {
    const estrutura = await buscarEstruturaCompleta(depositoId, { rua_id: ruaId })

    if (!estrutura.ruas || estrutura.ruas.length === 0) {
      return {
        id: ruaId,
        nome: `Rua ${ruaId}`,
        codigo: `R${ruaId}`,
        predios: []
      }
    }

    return estrutura.ruas[0]
  }

  // Função específica para buscar dados de um prédio
  const buscarDadosPredio = async (depositoId: number, predioId: number) => {
    // WORKAROUND: Bug no backend - quando usa filtro predio_id, a API retorna:
    // - Todas as ruas (ao invés de apenas a rua que contém o prédio)
    // - predios: null nas ruas que não contêm o prédio filtrado
    // Solução: buscar estrutura completa e filtrar manualmente no frontend

    // Primeiro tentar com filtro predio_id
    let estrutura = await buscarEstruturaCompleta(depositoId, { predio_id: predioId })

    // Se a API retornou predios: null, buscar toda estrutura e filtrar manualmente
    if (estrutura.ruas && estrutura.ruas.length > 0) {
      for (const rua of estrutura.ruas) {
        if (!rua.predios || rua.predios === null) {
          estrutura = await buscarEstruturaCompleta(depositoId)
          break
        }
      }
    }

    // Procurar o prédio em todas as ruas (e guardar a rua que contém o prédio)
    let predioEncontrado = null
    let ruaEncontrada = null
    if (estrutura.ruas && estrutura.ruas.length > 0) {
      for (const rua of estrutura.ruas) {
        if (rua.predios && Array.isArray(rua.predios)) {
          predioEncontrado = rua.predios.find(p => p.id === predioId)
          if (predioEncontrado) {
            ruaEncontrada = rua
            break
          }
        }
      }
    }

    // Se não encontrou na estrutura completa, buscar diretamente o prédio
    // (caso o prédio não esteja vinculado a nenhuma rua)
    if (!predioEncontrado) {
      try {
        const response = await axios.get(`${baseUrl}/predios/${predioId}`, {
          headers: getHeaders()
        })

        predioEncontrado = response.data

        // Se o prédio não tem andares, criar array vazio
        if (!predioEncontrado.andares) {
          predioEncontrado.andares = []
        }

        // Retornar prédio sem rua vinculada
        return {
          ...predioEncontrado,
          rua_nome: null,
          rua_id: null
        }
      } catch (error) {
        throw new Error('Prédio não encontrado')
      }
    }

    // Se o prédio não tem andares, criar array vazio
    if (!predioEncontrado.andares) {
      predioEncontrado.andares = []
    }

    // Adicionar nome da rua ao prédio retornado
    return {
      ...predioEncontrado,
      rua_nome: ruaEncontrada?.nome || null,
      rua_id: ruaEncontrada?.id || null
    }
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
  const converterParaVistaLateral = (rua: ApiRua | null) => {
    if (!rua) {
      return {
        id: '0',
        nome: 'Rua não encontrada',
        predios: []
      }
    }

    return {
      id: rua.id.toString(),
      nome: rua.nome,
      predios: (rua.predios || []).map(predio => ({
        id: predio.id.toString(),
        nome: predio.nome,
        posicaoNaRua: 1, // TODO: Implementar posicionamento real quando disponível na API
        totalAndares: predio.andares?.length || 0,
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