// Tipos para rastreamento visual de movimentações no layout

export interface MovimentacaoRastreamento {
  id: number
  nivel: number // 0 = entrada raiz, 1,2,3... = derivadas
  tipo_movimentacao: 'entrada' | 'transferencia' | 'saida'

  // Localização
  apartamento_id: number
  apartamento_nome: string
  apartamento_codigo: string
  predio_id: number
  predio_nome: string
  predio_codigo: string
  rua_id: number
  rua_nome: string
  andar_numero: number
  deposito_id: number
  deposito_nome: string

  // Dados da movimentação
  quantidade: number
  lote?: string
  data_validade?: string
  data_hora: string
  observacao?: string
  usuario_id: number
  usuario_nome: string

  // Origem (para transferências)
  origem_movimentacao_id?: number | null

  // Dados extras da API
  produto_id: number
  produto_nome: string
  produto_codigo: string
}

export interface CadeiaRastreamento {
  movimentacao_inicial: MovimentacaoRastreamento // entrada raiz
  cadeia_completa: MovimentacaoRastreamento[]
  total_niveis: number
}

export interface EntradaDisponivel {
  id: number
  produto_id: number
  produto_nome: string
  produto_codigo: string
  lote?: string
  quantidade: number
  data_hora: string
  apartamento_nome: string
  apartamento_codigo: string
  predio_nome: string
  rua_nome: string
  deposito_nome: string
  usuario_nome: string
}

export interface SetaTransferencia {
  origem: {
    x: number
    y: number
    predioId: string
    predioNome: string
  }
  destino: {
    x: number
    y: number
    predioId: string
    predioNome: string
  }
  visivel: boolean
  ordem: number
}

export interface EstiloPredio {
  opacity: number
  fill: string
  stroke: string | null
  strokeWidth: number
  pulso: boolean
  icone?: string
}
