import { ref, type Ref } from 'vue'
import axios from 'axios'
import type { Celula } from './useWarehouseData'

export function useLayoutManagement(
  depositoId: string | string[],
  celulas: Ref<Celula[]>,
  celulasOriginais: Ref<Celula[]>
) {
  const dialogImportar = ref(false)

  const processarCSV = (csv: string) => {
    const novasCelulas: Celula[] = []
    const linhas = csv.trim().split('\n')

    linhas.forEach((linha, y) => {
      const colunas = linha.split(';')

      colunas.forEach((valor, x) => {
        const nome = valor.trim()
        let tipo: Celula['tipo'] = 'vazio'

        if (!nome || nome === '.') {
          novasCelulas.push({ tipo: 'vazio', nome: '', x, y })
          return
        }

        if (nome.startsWith('P')) tipo = 'predio'
        else if (nome.startsWith('R')) tipo = 'rua'

        novasCelulas.push({ tipo, nome, x, y })
      })
    })

    celulas.value = novasCelulas
  }

  const cancelarImportacao = () => {
    celulas.value = JSON.parse(JSON.stringify(celulasOriginais.value))
  }

  const confirmarImportacao = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('user') || '{}').token

      const dadosParaEnviar = celulas.value
        .filter((c: Celula) => c.tipo !== 'vazio')
        .map((c: Celula) => ({
          tipo: c.tipo,
          codigo: c.nome,
          x: c.x,
          y: c.y
        }))

      await axios.post(`http://localhost:3000/api/depositos/${depositoId}/importar-layout`, dadosParaEnviar, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      celulasOriginais.value = JSON.parse(JSON.stringify(celulas.value))
      alert('Importação confirmada com sucesso!')

    } catch (err) {
      console.error('Erro ao confirmar importação:', err)
      alert('Erro ao confirmar importação. Verifique o console.')
    }
  }

  const exportarCSV = () => {
    const linhas: string[][] = []

    const maxX = Math.max(...celulas.value.map((c: Celula) => c.x))
    const maxY = Math.max(...celulas.value.map((c: Celula) => c.y))

    for (let y = 0; y <= maxY; y++) {
      linhas[y] = []
      for (let x = 0; x <= maxX; x++) {
        linhas[y][x] = '.'
      }
    }

    for (const celula of celulas.value) {
      linhas[celula.y][celula.x] = celula.nome || '.'
    }

    const csvString = linhas.map(l => l.join(';')).join('\n')

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `layout-deposito-${depositoId}.csv`
    link.click()
  }

  return {
    dialogImportar,
    processarCSV,
    cancelarImportacao,
    confirmarImportacao,
    exportarCSV
  }
}