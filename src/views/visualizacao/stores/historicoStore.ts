import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { MovimentacaoRastreamento } from '@/types/rastreamento'

export const useHistoricoStore = defineStore('historico', () => {
  // Estado
  const isHistoricoAtivo = ref(false)
  const isDrawerAberto = ref(false)
  const isDropdownExpandido = ref(false)

  // Dados do rastreamento
  const cadeiaMovimentacoes = ref<MovimentacaoRastreamento[]>([])
  const indiceAtual = ref(0)
  const produtoSelecionado = ref<{ id: number, nome: string, codigo: string } | null>(null)

  // Computed
  const movimentacaoAtual = computed(() => {
    if (cadeiaMovimentacoes.value.length === 0) return null
    return cadeiaMovimentacoes.value[indiceAtual.value]
  })

  const temRastreamento = computed(() => cadeiaMovimentacoes.value.length > 0)

  const podeAvancar = computed(() => indiceAtual.value < cadeiaMovimentacoes.value.length - 1)
  const podeVoltar = computed(() => indiceAtual.value > 0)

  const progresso = computed(() => {
    if (cadeiaMovimentacoes.value.length === 0) return '0/0'
    return `${indiceAtual.value + 1}/${cadeiaMovimentacoes.value.length}`
  })

  // Ações
  function ativarHistorico() {
    isHistoricoAtivo.value = true
  }

  function desativarHistorico() {
    isHistoricoAtivo.value = false
    limparRastreamento()
    fecharDrawer()
    fecharDropdown()
  }

  function abrirDrawer() {
    isDrawerAberto.value = true
  }

  function fecharDrawer() {
    isDrawerAberto.value = false
  }

  function toggleDropdown() {
    isDropdownExpandido.value = !isDropdownExpandido.value
  }

  function abrirDropdown() {
    isDropdownExpandido.value = true
  }

  function fecharDropdown() {
    isDropdownExpandido.value = false
  }

  function carregarCadeia(cadeia: MovimentacaoRastreamento[], produto?: { id: number, nome: string, codigo: string }) {
    cadeiaMovimentacoes.value = cadeia
    indiceAtual.value = 0
    if (produto) {
      produtoSelecionado.value = produto
    }
    fecharDrawer() // Fechar drawer automaticamente após carregar
  }

  function limparRastreamento() {
    cadeiaMovimentacoes.value = []
    indiceAtual.value = 0
    produtoSelecionado.value = null
  }

  function avancar() {
    if (podeAvancar.value) {
      indiceAtual.value++
    }
  }

  function voltar() {
    if (podeVoltar.value) {
      indiceAtual.value--
    }
  }

  function irParaIndice(indice: number) {
    if (indice >= 0 && indice < cadeiaMovimentacoes.value.length) {
      indiceAtual.value = indice
    }
  }

  return {
    // Estado
    isHistoricoAtivo,
    isDrawerAberto,
    isDropdownExpandido,
    cadeiaMovimentacoes,
    indiceAtual,
    produtoSelecionado,

    // Computed
    movimentacaoAtual,
    temRastreamento,
    podeAvancar,
    podeVoltar,
    progresso,

    // Ações
    ativarHistorico,
    desativarHistorico,
    abrirDrawer,
    fecharDrawer,
    toggleDropdown,
    abrirDropdown,
    fecharDropdown,
    carregarCadeia,
    limparRastreamento,
    avancar,
    voltar,
    irParaIndice
  }
})
