<script setup lang="ts">
import { ref, computed, onMounted, watch, onBeforeUnmount } from 'vue';
import { ChevronDownIcon } from 'vue-tabler-icons';
import { useDashboard } from '../useDashboard';

const { buscarFluxoMovimentacoes } = useDashboard();
const periodo = ref('Semanal');
const periodos = ['Semanal', 'Mensal'];
const dados = ref<any[]>([]);
const carregando = ref(true);
const mounted = ref(true);

const periodoMap: Record<string, 'dia' | 'semana' | 'mes'> = {
  'Diário': 'dia',
  'Semanal': 'semana',
  'Mensal': 'mes'
};

const totalMovimentacoes = computed(() => {
  if (!mounted.value || dados.value.length === 0) return 0;
  return dados.value.reduce((acc, d) => acc + (d.total_movimentacoes || 0), 0);
});

const carregarDados = async () => {
  if (!mounted.value) return;
  carregando.value = true;
  const periodoAPI = periodoMap[periodo.value];
  dados.value = await buscarFluxoMovimentacoes(periodoAPI);
  if (mounted.value) {
    carregando.value = false;
  }
};

onMounted(() => {
  carregarDados();
});

const stopWatch = watch(periodo, () => {
  carregarDados();
});

onBeforeUnmount(() => {
  mounted.value = false;
  stopWatch();
  dados.value = [];
});

const lineChart = computed(() => {
  if (!mounted.value || dados.value.length === 0) {
    return { series: [{ name: 'Fluxo', data: [] }] };
  }
  return {
    series: [
      {
        name: 'Fluxo',
        data: dados.value.map(d => d.total_movimentacoes)
      }
    ]
  };
});

const chartOptions = computed(() => {
  if (!mounted.value) return {};
  return {
    chart: {
      type: 'line',
      height: 70,
      fontFamily: `inherit`,
      foreColor: '#a1aab2',
      toolbar: {
        show: false
      }
    },
    dataLabels: {
      enabled: false
    },
    colors: ['#FF9800'],
    stroke: {
      curve: 'smooth',
      width: 3
    },
    markers: {
      size: 4,
      colors: ['#FF9800'],
      strokeColors: '#fff',
      strokeWidth: 2,
      hover: {
        size: 6
      }
    },
    grid: {
      show: false
    },
    xaxis: {
      labels: {
        show: false
      },
      axisBorder: {
        show: false
      },
      axisTicks: {
        show: false
      }
    },
    yaxis: {
      show: false
    },
    tooltip: {
      theme: 'light',
      x: {
        show: false
      },
      y: {
        title: {
          formatter: () => 'Movimentações'
        }
      }
    }
  };
});

</script>

<template>
  <v-card elevation="0">
    <v-card variant="outlined">
      <v-card-text class="pa-3">
        <div class="d-flex align-center justify-space-between mb-1">
          <v-skeleton-loader v-if="carregando" type="heading" />
          <h3 v-else class="text-h3 font-weight-medium">{{ totalMovimentacoes.toLocaleString('pt-BR') }}</h3>
          <v-select
            v-model="periodo"
            :items="periodos"
            variant="outlined"
            density="compact"
            hide-details
            class="text-subtitle-2"
            style="max-width: 160px"
          >
            <template v-slot:append>
              <ChevronDownIcon stroke-width="1.5" size="16" />
            </template>
          </v-select>
        </div>
        <span class="text-caption text-disabled">Fluxo de Movimentações Diárias</span>
        <div class="mt-2">
          <apexchart v-if="!carregando && dados.length > 0 && mounted" type="line" height="100" :options="chartOptions" :series="lineChart.series"> </apexchart>
        </div>
      </v-card-text>
    </v-card>
  </v-card>
</template>
