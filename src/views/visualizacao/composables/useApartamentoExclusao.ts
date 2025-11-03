import axios from 'axios'

export interface ApartamentoParaExcluir {
  id: string
  nome: string
  codigo: string
  andar: number
}

export function useApartamentoExclusao() {
  /**
   * Exclui apartamento via API
   */
  const excluirApartamento = async (apartamentoId: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const token = user.token

      if (!token) {
        return { success: false, error: 'Autenticação necessária' }
      }

      await axios.delete(
        `http://localhost:3000/api/apartamentos/${apartamentoId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      return { success: true }
    } catch (error: any) {

      // Extrair mensagem de erro do backend
      const mensagemErro = error.response?.data?.message || error.response?.data?.error || 'Erro ao excluir apartamento'
      return { success: false, error: mensagemErro }
    }
  }

  /**
   * Exclui apartamento com Optimistic Update
   */
  const excluirApartamentoComOptimisticUpdate = async (
    apartamento: ApartamentoParaExcluir,
    callbacks: {
      onOptimisticUpdate: (apartamento: ApartamentoParaExcluir) => void
      onSuccess: () => void
      onError: (apartamento: ApartamentoParaExcluir, mensagemErro: string) => void
    }
  ): Promise<boolean> => {

    // 1. Atualizar UI imediatamente (otimista)
    callbacks.onOptimisticUpdate(apartamento)

    // 2. Chamar API em background
    const resultado = await excluirApartamento(apartamento.id)

    // 3. Confirmar ou reverter
    if (resultado.success) {
      callbacks.onSuccess()
      return true
    } else {
      callbacks.onError(apartamento, resultado.error || 'Erro desconhecido')
      return false
    }
  }

  return {
    excluirApartamento,
    excluirApartamentoComOptimisticUpdate
  }
}
