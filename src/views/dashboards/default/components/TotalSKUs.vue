<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import { PackageIcon } from 'vue-tabler-icons';
import { useDashboard } from '../useDashboard';

const { buscarTotalSKUs } = useDashboard();
const totalSKUs = ref(0);
const carregando = ref(true);
const mounted = ref(true);

onMounted(async () => {
  carregando.value = true;
  totalSKUs.value = await buscarTotalSKUs();
  if (mounted.value) {
    carregando.value = false;
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
});

const chartOptions = computed(() => {
  if (!mounted.value) return {};
  return {
    chart: {
      type: 'line',
      height: 90,
      fontFamily: `inherit`,
      foreColor: '#a1aab2',
      sparkline: {
        enabled: true
      }
    },
    dataLabels: {
      enabled: false
    },
    colors: ['#fff'],
    fill: {
      type: 'solid',
      opacity: 1
    },
    stroke: {
      curve: 'smooth',
      width: 3
    },
    markers: {
      size: 0
    },
    tooltip: {
      theme: 'dark',
      fixed: {
        enabled: false
      },
      x: {
        show: false
      },
      y: {
        title: {
          formatter: () => 'SKUs'
        }
      },
      marker: {
        show: false
      }
    }
  };
});

const lineChart = {
  series: [
    {
      name: 'SKUs',
      data: [900, 950, 920, 1000, 980, 1050, 1020, 1080]
    }
  ]
};
</script>

<template>
  <v-card elevation="0" class="bg-primary overflow-hidden bubble-shape bubble-primary-shape">
    <v-card-text>
      <div class="d-flex align-start mb-3">
        <v-btn icon rounded="sm" color="darkprimary" variant="flat">
          <PackageIcon stroke-width="1.5" width="20" />
        </v-btn>
        <div class="ml-auto z-1">
          <span class="text-subtitle-2 text-white">Mom</span>
        </div>
      </div>
      <v-row class="z-1">
        <v-col cols="6">
          <v-skeleton-loader v-if="carregando" type="heading" color="transparent" />
          <h2 v-else class="text-h1 font-weight-medium text-white">
            {{ totalSKUs }}
          </h2>
          <span class="text-subtitle-1 text-medium-emphasis text-white">Total de SKUs</span>
        </v-col>
        <v-col cols="6">
          <apexchart v-if="mounted" type="line" height="90" :options="chartOptions" :series="lineChart.series"> </apexchart>
        </v-col>
      </v-row>
    </v-card-text>
  </v-card>
</template>
