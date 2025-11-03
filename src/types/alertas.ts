// Types para Sistema de Alertas UC016

export type TipoAlerta = 'validade' | 'lotacao' | 'dwell_estoque' | 'dwell_endereco' | 'movimentacoes'

export type SeveridadeAlerta = 'atencao' | 'alta' | 'critica'

export type EntidadeTipo = 'apartamento' | 'andar' | 'predio' | 'rua'

// ============================================
// REGRAS DE ALERTA (Configuração pelo usuário)
// ============================================

export interface RegraAlerta {
  id: number
  deposito_id: number
  nome: string
  descricao?: string
  tipo_alerta: TipoAlerta
  severidade_padrao: SeveridadeAlerta
  ativo: boolean
  parametros: ParametrosAlerta
  filtros?: any
  criado_em: string
  atualizado_em: string
  usuario_id: number
  deposito_nome?: string
}

// Parâmetros específicos por tipo de alerta
export interface ParametrosValidade {
  dias_limite: number
  produto_id?: number
}

export interface ParametrosLotacao {
  qtd_maxima: number
  apartamento_id?: number
  produto_id?: number
}

export interface ParametrosDwellEstoque {
  dias_limite: number
  produto_id?: number
  andar_id?: number
}

export interface ParametrosDwellEndereco {
  dias_limite: number
  produto_id?: number
  andar_id?: number
}

export interface ParametrosMovimentacoes {
  qtd_min: number
  qtd_max: number
  andar_id?: number
  dias_janela: number
  tipo_movimentacao?: 'entrada' | 'saida' | 'transferencia'
}

export type ParametrosAlerta =
  | ParametrosValidade
  | ParametrosLotacao
  | ParametrosDwellEstoque
  | ParametrosDwellEndereco
  | ParametrosMovimentacoes

// ============================================
// OCORRÊNCIAS DE ALERTA (Detectadas pelo sistema)
// ============================================

export interface OcorrenciaAlerta {
  id: number
  regra_id: number
  tipo_alerta: TipoAlerta
  regra_nome: string
  entidade_tipo: EntidadeTipo
  entidade_id: number
  produto_id: number | null
  produto_nome: string | null
  produto_codigo: string | null
  severidade: SeveridadeAlerta
  detalhes: AlertaDetalhes
  localizacao_texto: string
  predio_id: number | null
  andar_id: number | null
  apartamento_id: number | null
  predio_posicoes: Array<{x: number, y: number}> | null
  resolvido: boolean
  detectado_em: string
  resolvido_em: string | null
  resolvido_por_usuario_id: number | null
}

// Detalhes específicos por tipo de alerta
export interface DetalhesValidade {
  produto_nome: string
  produto_codigo: string
  dias_para_vencer: number
  data_validade: string
  lote: string
  quantidade: number
  motivo: string
}

export interface DetalhesLotacao {
  produto_nome: string
  produto_codigo: string
  quantidade_atual: number
  quantidade_maxima: number
  percentual_ocupacao: string
}

export interface DetalhesDwellEstoque {
  produto_nome: string
  produto_codigo: string
  dias_no_estoque: number
  dias_limite: number
  primeira_entrada: string
  quantidade_total: number
}

export interface DetalhesDwellEndereco {
  produto_nome: string
  produto_codigo: string
  dias_no_endereco: number
  dias_limite: number
  primeira_entrada: string
  quantidade_no_endereco: number
}

export interface DetalhesMovimentacoes {
  total_movimentacoes: number
  qtd_min: number
  qtd_max: number
  dias_janela: number
  motivo: string
  tipo_movimentacao?: string
}

export type AlertaDetalhes =
  | DetalhesValidade
  | DetalhesLotacao
  | DetalhesDwellEstoque
  | DetalhesDwellEndereco
  | DetalhesMovimentacoes

// ============================================
// BADGES VISUAIS (Para renderização no canvas)
// ============================================

export interface BadgeAlerta {
  predio_id: number
  posicoes: Array<{x: number, y: number}>
  severidade_maxima: SeveridadeAlerta
  total_alertas: number
  alertas: OcorrenciaAlerta[]
}

// ============================================
// AGREGAÇÕES E FILTROS
// ============================================

export interface AgregacaoAlertas {
  total_ocorrencias: number
  por_severidade: {
    atencao: number
    alta: number
    critica: number
  }
  por_tipo: Record<string, number>
}

export interface FiltrosAlertas {
  severidade: SeveridadeAlerta | null
  tipo_alerta: TipoAlerta | null
  resolvido: boolean | null
  numero_andar: number | null
}

export interface RespostaApiAlertas {
  deposito_id: number
  deposito_nome: string
  total_ocorrencias: number
  por_severidade: {
    atencao: number
    alta: number
    critica: number
  }
  por_tipo: Record<string, number>
  alertas: OcorrenciaAlerta[]
}
