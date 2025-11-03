import axios from 'axios'
import Konva from 'konva'

// Interface para andar temporário (optimistic update)
export interface AndarTemporario {
  id: string
  numero: number
  temporario: boolean
  timestamp: number
}

/**
 * Composable para gerenciar andares fictícios (placeholders) no modo de edição
 * Permite criar novos andares clicando em um "+" visual no canvas
 * Implementa Optimistic Update para UX fluida
 */
export function useAndarFicticio() {
  /**
   * Calcula o próximo número de andar baseado no total atual
   */
  const calcularProximoNumeroAndar = (totalAndares: number): number => {
    return totalAndares + 1
  }

  /**
   * Cria um andar temporário para optimistic update
   */
  const criarAndarTemporario = (numeroAndar: number): AndarTemporario => {
    return {
      id: `temp-andar-${Date.now()}`,
      numero: numeroAndar,
      temporario: true,
      timestamp: Date.now()
    }
  }

  /**
   * Cria um novo andar via API
   */
  const criarAndar = async (predioId: number, numeroAndar: number): Promise<{ success: boolean; data?: any }> => {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}')
      const token = user.token

      if (!token) {
        return { success: false }
      }

      const response = await axios.post(
        'http://localhost:3000/api/andares',
        {
          numero: numeroAndar,
          predio_id: predioId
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
   * Cria andar com Optimistic Update
   * Atualiza UI imediatamente e valida com backend em background
   */
  const criarAndarComOptimisticUpdate = async (
    predioId: number,
    numeroAndar: number,
    callbacks: {
      onOptimisticUpdate: (andarTemp: AndarTemporario) => void
      onSuccess: (andarReal: any) => void
      onError: (andarTemp: AndarTemporario) => void
    }
  ): Promise<boolean> => {
    // 1. Criar andar temporário
    const andarTemp = criarAndarTemporario(numeroAndar)

    // 2. Atualizar UI imediatamente (otimista)
    callbacks.onOptimisticUpdate(andarTemp)

    // 3. Chamar API em background
    const resultado = await criarAndar(predioId, numeroAndar)

    // 4. Confirmar ou reverter
    if (resultado.success) {
      callbacks.onSuccess(resultado.data)
      return true
    } else {
      callbacks.onError(andarTemp)
      return false
    }
  }

  /**
   * Renderiza um andar fictício (placeholder) no canvas Konva
   * Andar fictício é cinza, tracejado, com ícone "+" no centro
   */
  const renderizarAndarFicticio = (
    layer: Konva.Layer,
    x: number,
    y: number,
    largura: number,
    altura: number,
    onClick: () => void
  ) => {
    const grupoAndarFicticio = new Konva.Group({
      x,
      y
    })

    // Retângulo do andar fictício (cinza, tracejado)
    const retanguloFicticio = new Konva.Rect({
      x: 8,
      y: 8,
      width: largura - 16,
      height: altura - 16,
      fill: '#F5F5F5',
      stroke: '#BDBDBD',
      strokeWidth: 2,
      dash: [10, 5], // linha tracejada
      cornerRadius: 3,
      opacity: 0.7
    })

    // Círculo para o ícone "+"
    const circuloIcone = new Konva.Circle({
      x: largura / 2,
      y: altura / 2,
      radius: 20,
      fill: '#BDBDBD',
      opacity: 0.8
    })

    // Linhas do ícone "+" (vertical e horizontal)
    const linhaVertical = new Konva.Line({
      points: [largura / 2, altura / 2 - 12, largura / 2, altura / 2 + 12],
      stroke: 'white',
      strokeWidth: 3,
      lineCap: 'round'
    })

    const linhaHorizontal = new Konva.Line({
      points: [largura / 2 - 12, altura / 2, largura / 2 + 12, altura / 2],
      stroke: 'white',
      strokeWidth: 3,
      lineCap: 'round'
    })

    // Texto explicativo
    const textoFicticio = new Konva.Text({
      x: 15,
      y: altura - 30,
      width: largura - 30,
      text: 'Clique para adicionar andar',
      fontSize: 11,
      fontFamily: 'Arial',
      fill: '#757575',
      align: 'center',
      fontStyle: 'italic'
    })

    // Eventos de interação
    const elementos = [retanguloFicticio, circuloIcone, linhaVertical, linhaHorizontal, textoFicticio]

    elementos.forEach(elemento => {
      elemento.on('click', (e: any) => {
        e.cancelBubble = true
        onClick()
      })

      elemento.on('mouseenter', () => {
        document.body.style.cursor = 'pointer'
        retanguloFicticio.opacity(1)
        retanguloFicticio.stroke('#4CAF50')
        circuloIcone.fill('#4CAF50')
        circuloIcone.opacity(1)
        layer.draw()
      })

      elemento.on('mouseleave', () => {
        document.body.style.cursor = 'default'
        retanguloFicticio.opacity(0.7)
        retanguloFicticio.stroke('#BDBDBD')
        circuloIcone.fill('#BDBDBD')
        circuloIcone.opacity(0.8)
        layer.draw()
      })
    })

    grupoAndarFicticio.add(retanguloFicticio)
    grupoAndarFicticio.add(circuloIcone)
    grupoAndarFicticio.add(linhaVertical)
    grupoAndarFicticio.add(linhaHorizontal)
    grupoAndarFicticio.add(textoFicticio)

    layer.add(grupoAndarFicticio)
  }

  return {
    calcularProximoNumeroAndar,
    criarAndarTemporario,
    criarAndar,
    criarAndarComOptimisticUpdate,
    renderizarAndarFicticio
  }
}
