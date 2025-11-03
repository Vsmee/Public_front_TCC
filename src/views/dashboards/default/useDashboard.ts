import { ref } from 'vue';
import axios from 'axios';

const API_URL = 'http://localhost:3000/api';

const getAuthHeaders = () => ({
  Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
});

export interface TaxaOcupacaoResponse {
  taxa_ocupacao: number;
}

export interface TotalSKUsResponse {
  total_skus: number;
}

export interface ValorTotalResponse {
  valor_total: number;
}

export interface FluxoMovimentacao {
  periodo: string;
  total_movimentacoes: number;
}

export interface TempoMedioPermanencia {
  periodo: string;
  tempo_medio_dias: number;
}

export interface MovimentacaoPorOperacao {
  periodo: string;
  tipo_movimentacao: string;
  total_movimentacoes: number;
  quantidade_total: number;
}

export interface OcupacaoPorTipo {
  tipo_endereco: string;
  total_apartamentos: number;
  apartamentos_ocupados: number;
  taxa_ocupacao: number;
}

export function useDashboard() {
  const carregando = ref(false);
  const erro = ref('');

  const buscarTaxaOcupacao = async (depositoId?: number): Promise<number> => {
    try {
      const params = depositoId ? { deposito_id: depositoId } : {};
      const response = await axios.get<TaxaOcupacaoResponse>(
        `${API_URL}/dashboards/taxa-ocupacao`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data.taxa_ocupacao;
    } catch (e) {
      return 0;
    }
  };

  const buscarTotalSKUs = async (): Promise<number> => {
    try {
      const response = await axios.get<TotalSKUsResponse>(
        `${API_URL}/dashboards/total-skus`,
        { headers: getAuthHeaders() }
      );
      return response.data.total_skus;
    } catch (e) {
      return 0;
    }
  };

  const buscarValorTotal = async (depositoId?: number): Promise<number> => {
    try {
      const params = depositoId ? { deposito_id: depositoId } : {};
      const response = await axios.get<ValorTotalResponse>(
        `${API_URL}/dashboards/valor-total`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data.valor_total;
    } catch (e) {
      return 0;
    }
  };

  const buscarFluxoMovimentacoes = async (
    periodo: 'dia' | 'semana' | 'mes' = 'dia',
    depositoId?: number
  ): Promise<FluxoMovimentacao[]> => {
    try {
      const params: any = { periodo };
      if (depositoId) params.deposito_id = depositoId;

      const response = await axios.get<FluxoMovimentacao[]>(
        `${API_URL}/dashboards/fluxo-movimentacoes`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data;
    } catch (e) {
      return [];
    }
  };

  const buscarTempoMedioPermanencia = async (
    periodo: 'dia' | 'semana' | 'mes' = 'mes',
    depositoId?: number
  ): Promise<TempoMedioPermanencia[]> => {
    try {
      const params: any = { periodo };
      if (depositoId) params.deposito_id = depositoId;

      const response = await axios.get<TempoMedioPermanencia[]>(
        `${API_URL}/dashboards/tempo-medio-permanencia`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data;
    } catch (e) {
      return [];
    }
  };

  const buscarMovimentacaoPorOperacao = async (
    periodo: 'mes' | 'trimestre' | 'ano' = 'mes',
    depositoId?: number
  ): Promise<MovimentacaoPorOperacao[]> => {
    try {
      const params: any = { periodo };
      if (depositoId) params.deposito_id = depositoId;

      const response = await axios.get<MovimentacaoPorOperacao[]>(
        `${API_URL}/dashboards/movimentacao-por-operacao`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data;
    } catch (e) {
      return [];
    }
  };

  const buscarOcupacaoPorTipo = async (depositoId?: number): Promise<OcupacaoPorTipo[]> => {
    try {
      const params = depositoId ? { deposito_id: depositoId } : {};
      const response = await axios.get<OcupacaoPorTipo[]>(
        `${API_URL}/dashboards/ocupacao-por-tipo-endereco`,
        {
          headers: getAuthHeaders(),
          params
        }
      );
      return response.data;
    } catch (e) {
      return [];
    }
  };

  return {
    carregando,
    erro,
    buscarTaxaOcupacao,
    buscarTotalSKUs,
    buscarValorTotal,
    buscarFluxoMovimentacoes,
    buscarTempoMedioPermanencia,
    buscarMovimentacaoPorOperacao,
    buscarOcupacaoPorTipo
  };
}
