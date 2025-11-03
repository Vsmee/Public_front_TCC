import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Router } from 'vue-router'

export interface NavegacaoItem {
  id: string
  nome: string
  tipo: 'deposito' | 'rua' | 'predio' | 'apartamento'
  url?: string
}

export interface EstadoNavegacao {
  deposito?: NavegacaoItem
  rua?: NavegacaoItem
  predio?: NavegacaoItem
  apartamento?: NavegacaoItem
}

export const useNavegacaoStore = defineStore('navegacao', () => {
  // Carregar estado do localStorage se existir
  const carregarEstadoInicial = (): EstadoNavegacao => {
    try {
      const saved = localStorage.getItem('navegacao-estado')
      return saved ? JSON.parse(saved) : {}
    } catch {
      return {}
    }
  }

  // Estado da navegação atual
  const estado = ref<EstadoNavegacao>(carregarEstadoInicial())

  // Estados para interação
  const hoveredElement = ref<{ tipo: string; id: string; nome: string } | null>(null)
  const selectedElement = ref<{ tipo: string; id: string; nome: string } | null>(null)

  // Salvar estado no localStorage sempre que mudar
  const salvarEstado = () => {
    try {
      localStorage.setItem('navegacao-estado', JSON.stringify(estado.value))
    } catch (error) {
    }
  }

  // Breadcrumb computado
  const breadcrumb = computed(() => {
    const items: NavegacaoItem[] = []

    if (estado.value.deposito) {
      items.push(estado.value.deposito)
    }

    if (estado.value.rua) {
      items.push(estado.value.rua)
    }

    if (estado.value.predio) {
      items.push(estado.value.predio)
    }

    if (estado.value.apartamento) {
      items.push(estado.value.apartamento)
    }

    return items
  })

  // Nível atual
  const nivelAtual = computed(() => {
    if (estado.value.apartamento) return 'apartamento'
    if (estado.value.predio) return 'predio'
    if (estado.value.rua) return 'rua'
    if (estado.value.deposito) return 'deposito'
    return null
  })

  // Função para inicializar navegação no depósito
  const inicializarDeposito = (id: string, nome: string) => {
    estado.value = {
      deposito: {
        id,
        nome,
        tipo: 'deposito',
        url: `/depositos/${id}`
      }
    }
    salvarEstado()
  }

  // Função para navegar para uma rua
  const navegarParaRua = (ruaId: string, ruaNome: string, router?: Router) => {
    if (!estado.value.deposito) return

    estado.value.rua = {
      id: ruaId,
      nome: ruaNome,
      tipo: 'rua',
      url: `/depositos/${estado.value.deposito.id}/rua/${ruaId}`
    }

    // Limpar níveis inferiores
    delete estado.value.predio
    delete estado.value.apartamento

    salvarEstado()

    if (router) {
      router.push(estado.value.rua.url!)
    }
  }

  // Função para navegar para um prédio
  const navegarParaPredio = (predioId: string, predioNome: string, router?: Router) => {
    if (!estado.value.deposito) return

    estado.value.predio = {
      id: predioId,
      nome: predioNome,
      tipo: 'predio',
      url: `/depositos/${estado.value.deposito.id}/predio/${predioId}`
    }

    // Limpar nível inferior
    delete estado.value.apartamento

    salvarEstado()

    if (router) {
      router.push(estado.value.predio.url!)
    }
  }

  // Função para navegar para um apartamento
  const navegarParaApartamento = (apartamentoId: string, apartamentoNome: string, router?: Router) => {
    if (!estado.value.deposito) return

    estado.value.apartamento = {
      id: apartamentoId,
      nome: apartamentoNome,
      tipo: 'apartamento',
      url: `/depositos/${estado.value.deposito.id}/apartamento/${apartamentoId}`
    }

    salvarEstado()

    if (router) {
      router.push(estado.value.apartamento.url!)
    }
  }

  // Função para voltar para um nível específico
  const voltarPara = (tipo: 'deposito' | 'rua' | 'predio', router?: Router) => {
    switch (tipo) {
      case 'deposito':
        delete estado.value.rua
        delete estado.value.predio
        delete estado.value.apartamento
        salvarEstado()
        if (router && estado.value.deposito?.url) {
          router.push(estado.value.deposito.url)
        }
        break
      case 'rua':
        delete estado.value.predio
        delete estado.value.apartamento
        salvarEstado()
        if (router && estado.value.rua?.url) {
          router.push(estado.value.rua.url)
        }
        break
      case 'predio':
        delete estado.value.apartamento
        salvarEstado()
        if (router && estado.value.predio?.url) {
          router.push(estado.value.predio.url)
        }
        break
    }
  }

  // Funções para hover
  const setHover = (elemento: { tipo: string; id: string; nome: string }) => {
    hoveredElement.value = elemento
  }

  const clearHover = () => {
    hoveredElement.value = null
  }

  const isElementHovered = (tipo: string, id: string) => {
    return hoveredElement.value?.tipo === tipo && hoveredElement.value?.id === id
  }

  // Funções para seleção
  const setSelection = (elemento: { tipo: string; id: string; nome: string }) => {
    selectedElement.value = elemento
  }

  const clearSelection = () => {
    selectedElement.value = null
  }

  const isElementSelected = (tipo: string, id: string) => {
    return selectedElement.value?.tipo === tipo && selectedElement.value?.id === id
  }

  // Função para navegação automática (duplo clique)
  const navegarAutomaticamente = (elemento: { tipo: string; id: string; nome: string }, router?: Router) => {
    switch (elemento.tipo) {
      case 'rua':
        navegarParaRua(elemento.id, elemento.nome, router)
        break
      case 'predio':
        navegarParaPredio(elemento.id, elemento.nome, router)
        break
      case 'apartamento':
        navegarParaApartamento(elemento.id, elemento.nome, router)
        break
    }
  }

  // Função utilitária para extrair ID original do backend
  const extrairIdOriginal = (elementoId: string): string => {
    // Remove o prefixo 'rua-' ou 'predio-' para obter o ID original do backend
    return elementoId.replace(/^(rua-|predio-)/, '')
  }

  // Funções de navegação com ID extraído
  const navegarParaRuaComElementoId = (elementoId: string, ruaNome: string, router?: Router) => {
    const idOriginal = extrairIdOriginal(elementoId)
    navegarParaRua(idOriginal, ruaNome, router)
  }

  const navegarParaPredioComElementoId = (elementoId: string, predioNome: string, router?: Router) => {
    const idOriginal = extrairIdOriginal(elementoId)
    navegarParaPredio(idOriginal, predioNome, router)
  }

  // Limpar todo o estado
  const reset = () => {
    estado.value = {}
    hoveredElement.value = null
    selectedElement.value = null
    localStorage.removeItem('navegacao-estado')
  }

  return {
    // Estado
    estado,
    hoveredElement,
    selectedElement,

    // Computadas
    breadcrumb,
    nivelAtual,

    // Ações de navegação
    inicializarDeposito,
    navegarParaRua,
    navegarParaPredio,
    navegarParaApartamento,
    navegarParaRuaComElementoId,
    navegarParaPredioComElementoId,
    voltarPara,
    navegarAutomaticamente,
    extrairIdOriginal,

    // Ações de hover
    setHover,
    clearHover,
    isElementHovered,

    // Ações de seleção
    setSelection,
    clearSelection,
    isElementSelected,

    // Utilitários
    reset
  }
})