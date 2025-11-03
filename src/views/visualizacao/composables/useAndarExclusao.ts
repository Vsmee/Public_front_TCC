import axios from 'axios'

export interface AndarParaExcluir {
  id: number
  numero: number
}

export function useAndarExclusao() {
  /**
   * Exclui andar via API
   */
  const excluirAndar = async (andarId: number): Promise<{ success: boolean; error?: string }> => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const token = user.token

      if (!token) {
        return { success: false, error: 'Autenticação necessária' }
      }

      await axios.delete(
        `http://localhost:3000/api/andares/${andarId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      return { success: true }
    } catch (error: any) {

      // Extrair mensagem de erro do backend
      const mensagemErro = error.response?.data?.message || error.response?.data?.error || 'Erro ao excluir andar'
      return { success: false, error: mensagemErro }
    }
  }

  /**
   * Exclui andar com Optimistic Update
   */
  const excluirAndarComOptimisticUpdate = async (
    andar: AndarParaExcluir,
    callbacks: {
      onOptimisticUpdate: (andar: AndarParaExcluir) => void
      onSuccess: () => void
      onError: (andar: AndarParaExcluir, mensagemErro: string) => void
    }
  ): Promise<boolean> => {

    // 1. Atualizar UI imediatamente (otimista)
    callbacks.onOptimisticUpdate(andar)

    // 2. Chamar API em background
    const resultado = await excluirAndar(andar.id)

    // 3. Confirmar ou reverter
    if (resultado.success) {
      callbacks.onSuccess()
      return true
    } else {
      callbacks.onError(andar, resultado.error || 'Erro desconhecido')
      return false
    }
  }

  return {
    excluirAndar,
    excluirAndarComOptimisticUpdate
  }
}
