import axios from 'axios'
import Konva from 'konva'

// Interface para apartamento temporário (optimistic update)
export interface ApartamentoTemporario {
  id: string
  nome: string
  codigo: string
  andar_id: number
  temporario: boolean
  timestamp: number
}

/**
 * Composable para gerenciar apartamentos fictícios (placeholders) no modo de edição
 * Permite criar novos apartamentos clicando em um "+" visual em andares vazios
 * Implementa Optimistic Update para UX fluida
 */
export function useApartamentoFicticio() {
  /**
   * Cria um apartamento temporário para optimistic update
   */
  const criarApartamentoTemporario = (
    nome: string,
    codigo: string,
    andarId: number
  ): ApartamentoTemporario => {
    return {
      id: `temp-apt-${Date.now()}`,
      nome,
      codigo,
      andar_id: andarId,
      temporario: true,
      timestamp: Date.now()
    }
  }

  /**
   * Cria um novo apartamento via API
   */
  const criarApartamento = async (
    nome: string,
    codigo: string,
    andarId: number
  ): Promise<{ success: boolean; data?: any }> => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const token = user.token

      if (!token) {
        return { success: false }
      }

      const response = await axios.post(
        'http://localhost:3000/api/apartamentos',
        {
          nome,
          codigo,
          andar_id: andarId
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      return { success: true, data: response.data }
    } catch (error) {
      return { success: false }
    }
  }

  /**
   * Cria apartamento com Optimistic Update
   * Atualiza UI imediatamente e valida com backend em background
   */
  const criarApartamentoComOptimisticUpdate = async (
    nome: string,
    codigo: string,
    andarId: number,
    callbacks: {
      onOptimisticUpdate: (aptTemp: ApartamentoTemporario) => void
      onSuccess: (aptReal: any) => void
      onError: (aptTemp: ApartamentoTemporario) => void
    }
  ): Promise<boolean> => {
    // 1. Criar apartamento temporário
    const aptTemp = criarApartamentoTemporario(nome, codigo, andarId)

    // 2. Atualizar UI imediatamente (otimista)
    callbacks.onOptimisticUpdate(aptTemp)

    // 3. Chamar API em background
    const resultado = await criarApartamento(nome, codigo, andarId)

    // 4. Confirmar ou reverter
    if (resultado.success) {
      callbacks.onSuccess(resultado.data)
      return true
    } else {
      callbacks.onError(aptTemp)
      return false
    }
  }

  /**
   * Renderiza um ícone "+" em andar vazio no canvas Konva
   * Ícone é cinza e fica verde ao hover
   */
  const renderizarApartamentoFicticio = (
    layer: Konva.Layer,
    x: number,
    y: number,
    largura: number,
    altura: number,
    onClick: () => void
  ) => {
    const grupoIcone = new Konva.Group({
      x,
      y
    })

    // Fundo transparente (para área clicável maior)
    const fundoClicavel = new Konva.Rect({
      x: 0,
      y: 0,
      width: largura,
      height: altura,
      fill: 'transparent'
    })

    // Círculo para o ícone "+"
    const circuloIcone = new Konva.Circle({
      x: largura / 2,
      y: altura / 2,
      radius: 25,
      fill: '#BDBDBD',
      opacity: 0.6
    })

    // Linhas do ícone "+" (vertical e horizontal)
    const linhaVertical = new Konva.Line({
      points: [largura / 2, altura / 2 - 15, largura / 2, altura / 2 + 15],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    const linhaHorizontal = new Konva.Line({
      points: [largura / 2 - 15, altura / 2, largura / 2 + 15, altura / 2],
      stroke: 'white',
      strokeWidth: 4,
      lineCap: 'round'
    })

    // Texto explicativo
    const textoIcone = new Konva.Text({
      x: 10,
      y: altura - 25,
      width: largura - 20,
      text: 'Clique para adicionar apartamento',
      fontSize: 10,
      fontFamily: 'Arial',
      fill: '#757575',
      align: 'center',
      fontStyle: 'italic'
    })

    // Eventos de interação
    const elementos = [fundoClicavel, circuloIcone, linhaVertical, linhaHorizontal, textoIcone]

    elementos.forEach(elemento => {
      elemento.on('click', (e: any) => {
        e.cancelBubble = true
        onClick()
      })

      elemento.on('mouseenter', () => {
        document.body.style.cursor = 'pointer'
        circuloIcone.fill('#4CAF50')
        circuloIcone.opacity(0.9)
        textoIcone.fill('#4CAF50')
        layer.draw()
      })

      elemento.on('mouseleave', () => {
        document.body.style.cursor = 'default'
        circuloIcone.fill('#BDBDBD')
        circuloIcone.opacity(0.6)
        textoIcone.fill('#757575')
        layer.draw()
      })
    })

    grupoIcone.add(fundoClicavel)
    grupoIcone.add(circuloIcone)
    grupoIcone.add(linhaVertical)
    grupoIcone.add(linhaHorizontal)
    grupoIcone.add(textoIcone)

    layer.add(grupoIcone)
  }

  return {
    criarApartamentoTemporario,
    criarApartamento,
    criarApartamentoComOptimisticUpdate,
    renderizarApartamentoFicticio
  }
}
