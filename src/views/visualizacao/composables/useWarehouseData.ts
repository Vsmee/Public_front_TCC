import { ref, onMounted } from 'vue'
import axios from 'axios'

export interface Celula {
  tipo: 'predio' | 'rua' | 'vazio'
  nome: string
  x: number
  y: number
  elementoId?: string
}

export interface ElementoAgrupado {
  id: string
  nome: string
  tipo: 'rua' | 'predio'
  posicoes: {x: number, y: number}[]
}

export function useWarehouseData(depositoId: string | string[]) {
  const nomeDeposito = ref('')
  const celulas = ref<Celula[]>([])
  const celulasOriginais = ref<Celula[]>([])
  const mapaElementos = ref<Map<string, ElementoAgrupado>>(new Map())
  const carregando = ref(true)
  const erro = ref('')

  const buscarInformacoesDeposito = async () => {
    try {
      const response = await axios.get(`http://localhost:3000/api/depositos/${depositoId}`, {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      })
      nomeDeposito.value = response.data.nome
    } catch (e) {
      erro.value = 'Erro ao carregar informações do depósito.'
    } finally {
      carregando.value = false
    }
  }

  const buscarEstruturaDoBanco = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token

      const [ruasResponse, prediosResponse] = await Promise.all([
        axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ])

      const ruas = ruasResponse.data || []
      const predios = prediosResponse.data || []

      const convertidas: Celula[] = []
      const novoMapaElementos = new Map<string, ElementoAgrupado>()

      ruas.forEach((rua: any) => {
        const elementoId = `rua-${rua.id || rua.codigo}`

        // Adicionar ao mapa de elementos
        novoMapaElementos.set(elementoId, {
          id: elementoId,
          nome: rua.nome || rua.codigo,
          tipo: 'rua',
          posicoes: rua.posicoes
        })

        // Converter posições para células
        rua.posicoes.forEach((pos: any) => {
          convertidas.push({
            tipo: 'rua',
            nome: rua.nome || rua.codigo,
            x: pos.x,
            y: pos.y,
            elementoId: elementoId
          })
        })
      })

      predios.forEach((predio: any) => {
        const elementoId = `predio-${predio.id || predio.codigo}`

        // Adicionar ao mapa de elementos
        novoMapaElementos.set(elementoId, {
          id: elementoId,
          nome: predio.nome || predio.codigo,
          tipo: 'predio',
          posicoes: predio.posicoes
        })

        // Converter posições para células
        predio.posicoes.forEach((pos: any) => {
          convertidas.push({
            tipo: 'predio',
            nome: predio.nome || predio.codigo,
            x: pos.x,
            y: pos.y,
            elementoId: elementoId
          })
        })
      })

      celulas.value = convertidas
      celulasOriginais.value = JSON.parse(JSON.stringify(convertidas))
      mapaElementos.value = novoMapaElementos
    } catch (err) {
      erro.value = 'Erro ao carregar ruas e prédios do banco.'
    }
  }

  const recarregarEstrutura = async () => {
    await buscarEstruturaDoBanco()
  }

  onMounted(async () => {
    await Promise.all([
      buscarInformacoesDeposito(),
      buscarEstruturaDoBanco()
    ])
  })

  const encontrarElementoPorPosicao = (x: number, y: number): ElementoAgrupado | null => {
    for (const elemento of mapaElementos.value.values()) {
      const posicaoEncontrada = elemento.posicoes.find(pos => pos.x === x && pos.y === y)
      if (posicaoEncontrada) {
        return elemento
      }
    }
    return null
  }

  const encontrarElementoPorId = (elementoId: string): ElementoAgrupado | null => {
    return mapaElementos.value.get(elementoId) || null
  }

  return {
    nomeDeposito,
    celulas,
    celulasOriginais,
    mapaElementos,
    carregando,
    erro,
    buscarEstruturaDoBanco,
    recarregarEstrutura,
    encontrarElementoPorPosicao,
    encontrarElementoPorId
  }
}