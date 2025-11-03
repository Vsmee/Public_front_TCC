<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue';
import { HelpCircleIcon } from 'vue-tabler-icons';
import { useDashboard } from '../useDashboard';

const { buscarTaxaOcupacao } = useDashboard();
const taxaOcupacao = ref(0);
const carregando = ref(true);
const mounted = ref(true);

onMounted(async () => {
  carregando.value = true;
  taxaOcupacao.value = await buscarTaxaOcupacao();
  if (mounted.value) {
    carregando.value = false;
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
});
</script>

<template>
  <v-card elevation="0" style="background-color: #FF9800" class="overflow-hidden bubble-shape">
    <v-card-text>
      <div class="d-flex align-start mb-6">
        <div class="ml-auto z-1">
          <v-btn icon rounded="sm" variant="text" size="small" style="color: rgba(255, 255, 255, 0.7)">
            <HelpCircleIcon stroke-width="1.5" width="20" class="text-white" />
          </v-btn>
        </div>
      </div>
      <v-skeleton-loader v-if="carregando" type="heading" color="transparent" />
      <h2 v-else class="text-h1 font-weight-medium text-white">
        {{ taxaOcupacao.toFixed(1) }} %
      </h2>
      <span class="text-subtitle-1 text-medium-emphasis text-white">Taxa de Ocupação do Armazém (%)</span>
    </v-card-text>
  </v-card>
</template>
