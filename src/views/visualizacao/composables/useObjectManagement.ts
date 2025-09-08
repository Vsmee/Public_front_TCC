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
      console.error('Erro: Índice inválido para atualização de coordenadas')
      return false
    }

    if (newX < 0 || newY < 0) {
      console.warn('Coordenadas não podem ser negativas')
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
      console.warn(`Colisão detectada na posição (${newX}, ${newY}) com: ${colisao.nome}`)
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
      console.error('Erro: Índice de célula inválido para movimento:', cellIndex)
      return
    }

    const celulaMovida = celulas.value[cellIndex]
    salvandoPosicao.value = true
    
    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token
      const tipo = celulaMovida.tipo
      
      let entityId: number | null = null
      
      if (tipo === 'rua') {
        const ruasResponse = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        
        const rua = ruasResponse.data.find((r: any) => 
          (r.nome === celulaMovida.nome) || (r.codigo === celulaMovida.nome)
        )
        
        if (rua) entityId = rua.id
        
      } else if (tipo === 'predio') {
        const prediosResponse = await axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        
        const predio = prediosResponse.data.find((p: any) => 
          (p.nome === celulaMovida.nome) || (p.codigo === celulaMovida.nome)
        )
        
        if (predio) entityId = predio.id
      }
      
      if (!entityId) {
        throw new Error(`${tipo === 'rua' ? 'Rua' : 'Prédio'} "${celulaMovida.nome}" não encontrado no banco`)
      }
      
      const updateData = {
        nome: celulaMovida.nome,
        posicoes: [{ x: newX, y: newY }]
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
      console.error('Erro ao salvar posição via drag & drop:', error)
      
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
      
      const ruasParaExcluir = objetosParaExcluir.filter(obj => obj.tipo === 'rua')
      const prediosParaExcluir = objetosParaExcluir.filter(obj => obj.tipo === 'predio')
      
      
      if (ruasParaExcluir.length > 0) {
        const ruasResponse = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        
        for (const ruaObj of ruasParaExcluir) {
          const rua = ruasResponse.data.find((r: any) => 
            (r.nome === ruaObj.nome) || (r.codigo === ruaObj.nome)
          )
          
          if (rua) {
            await axios.delete(`http://localhost:3000/api/ruas/${rua.id}`, {
              headers: { Authorization: `Bearer ${token}` }
            })
          }
        }
      }
      
      if (prediosParaExcluir.length > 0) {
        const prediosResponse = await axios.get(`http://localhost:3000/api/predios/por-deposito/${depositoId}`, {
          headers: { Authorization: `Bearer ${token}` }
        })
        
        for (const predioObj of prediosParaExcluir) {
          const predio = prediosResponse.data.find((p: any) => 
            (p.nome === predioObj.nome) || (p.codigo === predioObj.nome)
          )
          
          if (predio) {
            await axios.delete(`http://localhost:3000/api/predios/${predio.id}`, {
              headers: { Authorization: `Bearer ${token}` }
            })
          }
        }
      }
      
      dialogExcluirObjetos.value = false
      await recarregarEstrutura()
      
      
    } catch (error: any) {
      console.error('Erro ao excluir objetos:', error)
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