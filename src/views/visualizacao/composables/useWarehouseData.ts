import { ref, onMounted } from 'vue'
import axios from 'axios'

export interface Celula {
  tipo: 'predio' | 'rua' | 'vazio'
  nome: string
  x: number
  y: number
}

export function useWarehouseData(depositoId: string | string[]) {
  const nomeDeposito = ref('')
  const celulas = ref<Celula[]>([])
  const celulasOriginais = ref<Celula[]>([])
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

      ruas.forEach((rua: any) => {
        rua.posicoes.forEach((pos: any) => {
          convertidas.push({
            tipo: 'rua',
            nome: rua.nome || rua.codigo,
            x: pos.x,
            y: pos.y
          })
        })
      })

      predios.forEach((predio: any) => {
        predio.posicoes.forEach((pos: any) => {
          convertidas.push({
            tipo: 'predio',
            nome: predio.nome || predio.codigo,
            x: pos.x,
            y: pos.y
          })
        })
      })

      celulas.value = convertidas
      celulasOriginais.value = JSON.parse(JSON.stringify(convertidas))
    } catch (err) {
      erro.value = 'Erro ao carregar ruas e prédios do banco.'
      console.error('Erro na busca de estrutura:', err)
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

  return {
    nomeDeposito,
    celulas,
    celulasOriginais,
    carregando,
    erro,
    buscarEstruturaDoBanco,
    recarregarEstrutura
  }
}