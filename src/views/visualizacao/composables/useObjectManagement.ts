import { ref, type Ref } from 'vue'
import axios from 'axios'
import type { Celula } from './useWarehouseData'
import { useEditorStore } from '../stores/editorStore'

export function useObjectManagement(
  depositoId: string | string[],
  celulas: Ref<Celula[]>,
  recarregarEstrutura: () => Promise<void>
) {
  const salvandoPosicao = ref(false)
  const dialogExcluirObjetos = ref(false)
  const editorStore = useEditorStore()

  const atualizarCoordenadas = (index: number, newX: number, newY: number) => {
    if (index < 0 || index >= celulas.value.length) {
      return false
    }

    if (newX < 0 || newY < 0) {
      return false
    }

    const celulaAtual = celulas.value[index]
    const colisao = celulas.value.find((c: Celula, i: number) => 
      i !== index && 
      c.x === newX && 
      c.y === newY && 
      c.tipo !== 'vazio'
    )

    if (colisao) {
      return false
    }

    celulas.value[index] = {
      ...celulaAtual,
      x: newX,
      y: newY
    }

    return true
  }

  const handleCellMoved = async (cellIndex: number, newX: number, newY: number, originalX: number, originalY: number) => {
    if (cellIndex < 0 || cellIndex >= celulas.value.length) {
      return
    }

    const celulaMovida = celulas.value[cellIndex]
    salvandoPosicao.value = true

    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token
      const tipo = celulaMovida.tipo

      let entityId: number | null = null
      let posicoesExistentes: {x: number, y: number}[] = []

      if (tipo === 'rua') {
        const ruasResponse = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })

        const rua = ruasResponse.data.find((r: any) =>
          (r.nome === celulaMovida.nome) || (r.codigo === celulaMovida.nome)
        )

        if (rua) {
          entityId = rua.id
          posicoesExistentes = rua.posicoes || []
        }

      } else if (tipo === 'predio') {
        const prediosResponse = await axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })

        const predio = prediosResponse.data.find((p: any) =>
          (p.nome === celulaMovida.nome) || (p.codigo === celulaMovida.nome)
        )

        if (predio) {
          entityId = predio.id
          posicoesExistentes = predio.posicoes || []
        }
      }

      if (!entityId) {
        throw new Error(`${tipo === 'rua' ? 'Rua' : 'Prédio'} "${celulaMovida.nome}" não encontrado no banco`)
      }

      // Atualizar apenas a posição que foi movida, mantendo as outras
      const novasPosicoes = posicoesExistentes.map((pos: {x: number, y: number}) => {
        if (pos.x === originalX && pos.y === originalY) {
          return { x: newX, y: newY }
        }
        return pos
      })

      const updateData = {
        nome: celulaMovida.nome,
        posicoes: novasPosicoes
      }

      const endpoint = tipo === 'rua' ? 'ruas' : 'predios'

      await axios.put(`http://localhost:3000/api/${endpoint}/${entityId}`, updateData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      })

      celulas.value[cellIndex] = {
        ...celulaMovida,
        x: newX,
        y: newY
      }

      if (editorStore.selectedObject && editorStore.selectedObject.index === cellIndex) {
        editorStore.updateSelectedObject({ x: newX, y: newY })
        editorStore.confirmChanges()
      }


    } catch (error: any) {

      celulas.value[cellIndex] = {
        ...celulaMovida,
        x: originalX,
        y: originalY
      }

      if (editorStore.selectedObject && editorStore.selectedObject.index === cellIndex) {
        editorStore.updateSelectedObject({ x: originalX, y: originalY })
      }

      const errorMsg = error?.response?.data?.message || error.message || 'Erro ao salvar posição'
      alert(`Erro ao salvar nova posição: ${errorMsg}`)

    } finally {
      salvandoPosicao.value = false
    }
  }

  const handleObjectCreated = async (type: 'rua' | 'predio', name: string) => {
    await recarregarEstrutura()
  }

  const confirmarExclusao = async (objetosParaExcluir: Celula[]) => {
    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token

      // Agrupar células por elementoId
      const objetosPorElementoId = new Map<string, Celula[]>()

      objetosParaExcluir.forEach(obj => {
        if (obj.elementoId) {
          const existing = objetosPorElementoId.get(obj.elementoId) || []
          existing.push(obj)
          objetosPorElementoId.set(obj.elementoId, existing)
        }
      })

      // Processar cada objeto único
      for (const [elementoId, celulasDoObjeto] of objetosPorElementoId.entries()) {
        const primeiracelula = celulasDoObjeto[0]
        const tipo = primeiracelula.tipo
        const entityId = elementoId.split('-')[1] // Extrair ID do formato "rua-123" ou "predio-123"
        const endpoint = tipo === 'rua' ? 'ruas' : 'predios'

        // Para cada posição, fazer DELETE específico usando novo endpoint
        for (const celula of celulasDoObjeto) {
          await axios.delete(
            `http://localhost:3000/api/${endpoint}/${entityId}/posicoes?x=${celula.x}&y=${celula.y}`,
            {
              headers: { Authorization: `Bearer ${token}` }
            }
          )
        }
      }

      dialogExcluirObjetos.value = false
      await recarregarEstrutura()


    } catch (error: any) {

      // Se for erro 409 (conflito/dependências), não mostrar alert
      // O backend já retorna mensagem descritiva que aparece no dialog
      if (error?.response?.status === 409) {
        // Apenas logar, não mostrar alert
        return
      }

      // Para outros erros, mostrar alert
      const errorMsg = error?.response?.data?.message || error.message || 'Erro ao excluir objetos'
      alert(`Erro ao excluir objetos: ${errorMsg}`)
    }
  }

  return {
    salvandoPosicao,
    dialogExcluirObjetos,
    atualizarCoordenadas,
    handleCellMoved,
    handleObjectCreated,
    confirmarExclusao
  }
}