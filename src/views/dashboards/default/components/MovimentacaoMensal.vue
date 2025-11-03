<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue';
import { MenuIcon } from 'vue-tabler-icons';
import { useDashboard } from '../useDashboard';

const { buscarMovimentacaoPorOperacao } = useDashboard();
const select = ref({ state: 'Mensal', abbr: 'MO' });
const items = [
  { state: 'Mensal', abbr: 'MO' },
  { state: 'Trimestral', abbr: 'TR' },
  { state: 'Anual', abbr: 'AN' }
];
const dados = ref<any[]>([]);
const carregando = ref(true);
const mounted = ref(true);

const periodoMap: Record<string, 'mes' | 'trimestre' | 'ano'> = {
  'MO': 'mes',
  'TR': 'trimestre',
  'AN': 'ano'
};

// Gerar períodos completos baseado no tipo de visualização
const gerarPeriodos = (tipoVisualizacao: string) => {
  const periodos: string[] = [];
  const hoje = new Date();
  let dias = 30;

  if (tipoVisualizacao === 'TR') dias = 90;
  else if (tipoVisualizacao === 'AN') dias = 365;

  for (let i = dias - 1; i >= 0; i--) {
    const data = new Date(hoje);
    data.setDate(data.getDate() - i);

    if (tipoVisualizacao === 'MO') {
      // Mensal: YYYY-MM-DD
      const periodo = data.toISOString().split('T')[0];
      periodos.push(periodo);
    } else {
      // Trimestral/Anual: YYYY-MM
      const ano = data.getFullYear();
      const mes = String(data.getMonth() + 1).padStart(2, '0');
      const periodo = `${ano}-${mes}`;
      if (!periodos.includes(periodo)) {
        periodos.push(periodo);
      }
    }
  }

  return periodos;
};

// Processar dados da API
const categorias = computed(() => {
  const tipoVisualizacao = select.value.abbr;
  if (!mounted.value) return [];

  const periodos = gerarPeriodos(tipoVisualizacao);
  const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

  return periodos.map(p => {
    const partes = p.split('-');

    if (tipoVisualizacao === 'MO') {
      // Mensal: formato "Dia/Mês" (ex: "10/Out")
      const [ano, mes, dia] = partes;
      return `${dia}/${meses[parseInt(mes) - 1]}`;
    } else {
      // Trimestral e Anual: formato "Mês" (ex: "Jan", "Fev")
      const [ano, mes] = partes;
      return meses[parseInt(mes) - 1];
    }
  });
});

const barChart = computed(() => {
  if (!mounted.value) {
    return {
      series: [
        { name: 'Transferências internas (cinza)', data: [] },
        { name: 'Entrada (azul)', data: [] },
        { name: 'Saída (Laranja)', data: [] }
      ]
    };
  }

  const tipoVisualizacao = select.value.abbr;
  const periodos = gerarPeriodos(tipoVisualizacao);


  const transferencias = periodos.map(p => {
    const item = dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'transferencia');
    const valor = Number(item?.total_movimentacoes || 0);
    return valor;
  });

  const entradas = periodos.map(p => {
    const item = dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'entrada');
    const valor = Number(item?.total_movimentacoes || 0);
    return valor;
  });

  const saidas = periodos.map(p => {
    const item = dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'saida');
    const valor = Number(item?.total_movimentacoes || 0);
    return valor;
  });

  return {
    series: [
      {
        name: 'Transferências internas (cinza)',
        data: transferencias
      },
      {
        name: 'Entrada (azul)',
        data: entradas
      },
      {
        name: 'Saída (Laranja)',
        data: saidas
      }
    ]
  };
});

const carregarDados = async () => {
  if (!mounted.value) return;
  carregando.value = true;
  const periodoAPI = periodoMap[select.value.abbr];
  dados.value = await buscarMovimentacaoPorOperacao(periodoAPI);
  if (mounted.value) {
    carregando.value = false;
  }
};

onMounted(() => {
  carregarDados();
});

const stopWatch = watch(() => select.value, () => {
  carregarDados();
});

onBeforeUnmount(() => {
  mounted.value = false;
  stopWatch();
  dados.value = [];
});

const chartOptions = computed(() => {
  if (!mounted.value) return {};

  const tipoVisualizacao = select.value.abbr;
  const periodos = gerarPeriodos(tipoVisualizacao);

  // Calcular o valor máximo dinamicamente
  let maxValue = 50; // valor padrão

  // Somar todas as movimentações por período (já que é stacked)
  const totaisPorPeriodo = periodos.map(p => {
    const transferencias = Number(dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'transferencia')?.total_movimentacoes || 0);
    const entradas = Number(dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'entrada')?.total_movimentacoes || 0);
    const saidas = Number(dados.value.find(d => d.periodo === p && d.tipo_movimentacao === 'saida')?.total_movimentacoes || 0);
    return transferencias + entradas + saidas;
  });

  const max = Math.max(...totaisPorPeriodo, 0);

  if (max > 0) {
    // Adicionar 20% de margem superior para melhor visualização
    const maxComMargem = Math.ceil(max * 1.2);

    // Arredondar para um valor "bonito" baseado na magnitude
    if (maxComMargem <= 10) maxValue = Math.ceil(maxComMargem / 2) * 2; // múltiplos de 2
    else if (maxComMargem <= 20) maxValue = Math.ceil(maxComMargem / 5) * 5; // múltiplos de 5
    else if (maxComMargem <= 50) maxValue = Math.ceil(maxComMargem / 10) * 10; // múltiplos de 10
    else if (maxComMargem <= 100) maxValue = Math.ceil(maxComMargem / 20) * 20; // múltiplos de 20
    else if (maxComMargem <= 500) maxValue = Math.ceil(maxComMargem / 50) * 50; // múltiplos de 50
    else if (maxComMargem <= 1000) maxValue = Math.ceil(maxComMargem / 100) * 100; // múltiplos de 100
    else maxValue = Math.ceil(maxComMargem / 200) * 200; // múltiplos de 200

  }

  return {
    chart: {
      type: 'bar',
      height: 480,
      fontFamily: `inherit`,
      foreColor: '#a1aab2',
      stacked: true,
      toolbar: {
        show: false
      }
    },
    colors: ['#BDBDBD', '#5E6FD8', '#FF9800'],
    responsive: [
      {
        breakpoint: 480,
        options: {
          legend: {
            position: 'bottom',
            offsetX: -10,
            offsetY: 0
          }
        }
      }
    ],
    plotOptions: {
      bar: {
        horizontal: false,
        columnWidth: '45%',
        borderRadius: 2
      }
    },
    xaxis: {
      type: 'category',
      categories: categorias.value,
      labels: {
        style: {
          fontSize: '12px'
        }
      }
    },
    yaxis: {
      min: 0,
      max: maxValue,
      labels: {
        formatter: (val: number) => val.toString()
      }
    },
    legend: {
      show: true,
      fontFamily: `'Roboto', sans-serif`,
      position: 'bottom',
      horizontalAlign: 'center',
      labels: {
        useSeriesColors: false
      },
      markers: {
        width: 10,
        height: 10,
        radius: 2
      },
      itemMargin: {
        horizontal: 15,
        vertical: 8
      }
    },
    fill: {
      type: 'solid',
      opacity: 1
    },
    dataLabels: {
      enabled: false
    },
    grid: {
      show: true,
      borderColor: '#f0f0f0',
      strokeDashArray: 0,
      position: 'back'
    },
    tooltip: {
      theme: 'light',
      y: {
        formatter: (val: number) => val.toString()
      }
    }
  };
});

</script>

<template>
  <v-card elevation="0">
    <v-card variant="outlined">
      <v-card-text>
        <div class="d-flex align-center justify-space-between mb-4">
          <h4 class="text-h4">Movimentação por Operação</h4>
          <div class="d-flex align-center ga-3">
            <v-select
              v-model="select"
              :items="items"
              variant="outlined"
              density="compact"
              hide-details
              item-title="state"
              item-value="abbr"
              return-object
              style="max-width: 130px"
            />
            <v-btn icon variant="text" size="small">
              <MenuIcon stroke-width="1.5" size="20" />
            </v-btn>
          </div>
        </div>
        <div class="mt-4">
          <v-skeleton-loader v-if="carregando" type="image" height="480" />
          <apexchart v-else-if="mounted" type="bar" height="465" :options="chartOptions" :series="barChart.series"> </apexchart>
        </div>
      </v-card-text>
    </v-card>
  </v-card>
</template>
