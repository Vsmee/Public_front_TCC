<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { useDashboard } from '../useDashboard';

const { buscarOcupacaoPorTipo } = useDashboard();
const dados = ref<any[]>([]);
const carregando = ref(true);
const mounted = ref(true);

// Mapeamento de nomes
const tipoNomeMap: Record<string, string> = {
  '1_andar': '1 Andar',
  '2_3_andar': '2-3 Andares',
  '4_mais_andar': '4+ Andares',
  '4_ou_mais': '4+ Andares'
};

const donutChart = computed(() => {
  if (!mounted.value || dados.value.length === 0) return { series: [] };
  return {
    series: dados.value.map(d => {
      const taxa = parseFloat(d.taxa_ocupacao) || 0;
      return taxa;
    })
  };
});

const legendItems = computed(() => {
  if (!mounted.value || dados.value.length === 0) return [];
  const cores = ['#FF9800', '#5E6FD8', '#E91E63'];
  return dados.value.map((d, index) => {
    const taxa = parseFloat(d.taxa_ocupacao) || 0;
    return {
      label: tipoNomeMap[d.tipo_endereco] || d.tipo_endereco,
      value: `${taxa.toFixed(2)}%`,
      color: cores[index] || '#BDBDBD'
    };
  });
});

const labels = computed(() => {
  if (!mounted.value || dados.value.length === 0) return [];
  return dados.value.map(d => tipoNomeMap[d.tipo_endereco] || d.tipo_endereco);
});

onMounted(async () => {
  carregando.value = true;
  dados.value = await buscarOcupacaoPorTipo();
  if (mounted.value) {
    carregando.value = false;
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
  dados.value = [];
});

const chartOptions = computed(() => {
  if (!mounted.value) return {};
  return {
    chart: {
      type: 'donut',
      height: 160,
      fontFamily: `inherit`,
      foreColor: '#a1aab2'
    },
    colors: ['#FF9800', '#5E6FD8', '#E91E63'],
    labels: labels.value,
    dataLabels: {
      enabled: false
    },
    legend: {
      show: false
    },
    plotOptions: {
      pie: {
        donut: {
          size: '75%',
          labels: {
            show: false
          }
        }
      }
    },
    stroke: {
      width: 0
    },
    tooltip: {
      theme: 'light',
      fillSeriesColor: false,
      y: {
        formatter: (val: number) => `${val.toFixed(2)}%`
      }
    }
  };
});
</script>

<template>
  <v-card elevation="0">
    <v-card variant="outlined">
      <v-card-text class="pa-3">
        <h5 class="text-h6 mb-1">Taxa de Ocupação por Andares</h5>
        <v-skeleton-loader v-if="carregando" type="image" height="160" />
        <div v-else-if="mounted">
          <div class="d-flex justify-center">
            <apexchart type="donut" height="160" :options="chartOptions" :series="donutChart.series"> </apexchart>
          </div>
          <div class="mt-1">
            <v-row dense>
              <v-col v-for="item in legendItems" :key="item.label" cols="4" class="text-center pa-1">
                <div class="d-flex flex-column align-center">
                  <div class="d-flex align-center ga-1 mb-1">
                    <div
                      :style="{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: item.color
                      }"
                    ></div>
                    <span style="font-size: 0.7rem" class="text-disabled">{{ item.label }}</span>
                  </div>
                  <span class="text-subtitle-2 font-weight-bold">{{ item.value }}</span>
                </div>
              </v-col>
            </v-row>
          </div>
        </div>
      </v-card-text>
    </v-card>
  </v-card>
</template>
