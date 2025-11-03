import { ref } from 'vue'
import axios from 'axios'
import type { MovimentacaoRastreamento, CadeiaRastreamento } from '@/types/rastreamento'

export function useHistorico() {
  const carregandoProdutos = ref(false)
  const carregandoMovimentacoes = ref(false)
  const carregandoCadeia = ref(false)
  const erro = ref<string | null>(null)

  const produtos = ref<{ id: number, nome: string, codigo: string }[]>([])
  const movimentacoesDisponiveis = ref<any[]>([])

  // Buscar produtos disponíveis
  const buscarProdutos = async () => {
    try {
      carregandoProdutos.value = true
      erro.value = null

      const token = JSON.parse(localStorage.getItem('user') || '{}').token
      const response = await axios.get('http://localhost:3000/api/produtos', {
        headers: { Authorization: `Bearer ${token}` }
      })

      produtos.value = response.data
    } catch (error: any) {
      erro.value = 'Erro ao carregar produtos'
    } finally {
      carregandoProdutos.value = false
    }
  }

  // Buscar movimentações de um produto
  const buscarMovimentacoes = async (produtoId: number) => {
    try {
      carregandoMovimentacoes.value = true
      erro.value = null
      movimentacoesDisponiveis.value = []

      const token = JSON.parse(localStorage.getItem('user') || '{}').token
      const response = await axios.get(
        `http://localhost:3000/api/movimentacoes?produto_id=${produtoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      movimentacoesDisponiveis.value = response.data.map((mov: any) => ({
        id: mov.id,
        produto_id: mov.produto_id,
        produto_nome: mov.produto_nome,
        produto_codigo: mov.produto_codigo,
        tipo_movimentacao: mov.tipo_movimentacao,
        lote: mov.lote,
        quantidade: mov.quantidade,
        data_hora: mov.data_hora,
        apartamento_nome: mov.apartamento_nome,
        apartamento_codigo: mov.apartamento_codigo,
        andar_numero: mov.andar_numero,
        predio_id: mov.predio_id,
        predio_nome: mov.predio_nome,
        predio_codigo: mov.predio_codigo,
        rua_nome: mov.rua_nome,
        deposito_nome: mov.deposito_nome,
        usuario_nome: mov.usuario_nome,
        observacao: mov.observacao
      }))

      if (movimentacoesDisponiveis.value.length === 0) {
        erro.value = 'Nenhuma movimentação encontrada para este produto'
      }

      return movimentacoesDisponiveis.value
    } catch (error: any) {
      erro.value = 'Erro ao carregar movimentações do produto'
      return []
    } finally{
      carregandoMovimentacoes.value = false
    }
  }

  // Carregar cadeia de rastreamento de uma movimentação
  const carregarRastreamento = async (movimentacaoId: number): Promise<MovimentacaoRastreamento[]> => {
    try {
      carregandoCadeia.value = true
      erro.value = null

      const token = JSON.parse(localStorage.getItem('user') || '{}').token

      const response = await axios.get(
        `http://localhost:3000/api/movimentacoes/${movimentacaoId}/rastrear`,
        { headers: { Authorization: `Bearer ${token}` } }
      )

      const cadeia: CadeiaRastreamento = response.data
      const movimentacoes = cadeia.cadeia_completa || []

      // Ordenar por nível (do maior para o menor = da raiz até a movimentação selecionada)
      movimentacoes.sort((a, b) => b.nivel - a.nivel)

      if (movimentacoes.length === 0) {
        erro.value = 'Nenhuma movimentação encontrada no histórico'
      }

      return movimentacoes
    } catch (error: any) {
      erro.value = `Erro ao carregar rastreamento: ${error.response?.data?.erro || error.message || 'Erro desconhecido'}`
      return []
    } finally {
      carregandoCadeia.value = false
    }
  }

  // Formatar data
  const formatarData = (data: string) => {
    if (!data) return '-'
    const d = new Date(data)
    return d.toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Cor do chip por tipo
  const getCorTipo = (tipo: string) => {
    switch (tipo) {
      case 'entrada': return 'success'
      case 'transferencia': return 'info'
      case 'saida': return 'error'
      case 'ajuste': return 'warning'
      default: return 'default'
    }
  }

  // Ícone por tipo
  const getIconeTipo = (tipo: string) => {
    switch (tipo) {
      case 'entrada': return 'mdi-arrow-down'
      case 'transferencia': return 'mdi-swap-horizontal'
      case 'saida': return 'mdi-arrow-up'
      case 'ajuste': return 'mdi-cog'
      default: return 'mdi-help'
    }
  }

  return {
    // Estado
    carregandoProdutos,
    carregandoMovimentacoes,
    carregandoCadeia,
    erro,
    produtos,
    movimentacoesDisponiveis,

    // Métodos
    buscarProdutos,
    buscarMovimentacoes,
    carregarRastreamento,

    // Helpers
    formatarData,
    getCorTipo,
    getIconeTipo
  }
}
