<script setup lang="ts">
import { ref, onMounted, computed, onBeforeUnmount } from 'vue';
import { LayoutGridIcon } from 'vue-tabler-icons';
import { useDashboard } from '../useDashboard';

const { buscarValorTotal } = useDashboard();
const valorTotal = ref(0);
const carregando = ref(true);
const mounted = ref(true);

const valorFormatado = computed(() => {
  const valor = valorTotal.value;
  if (valor >= 1000000) {
    return `$${(valor / 1000000).toFixed(1)}M`;
  } else if (valor >= 1000) {
    return `$${(valor / 1000).toFixed(1)}K`;
  }
  return `$${valor.toFixed(2)}`;
});

onMounted(async () => {
  carregando.value = true;
  valorTotal.value = await buscarValorTotal();
  if (mounted.value) {
    carregando.value = false;
  }
});

onBeforeUnmount(() => {
  mounted.value = false;
});
</script>

<template>
  <v-card elevation="0" class="bg-primary overflow-hidden bubble-shape-sm bubble-primary">
    <v-card-text class="pa-5">
      <div class="d-flex align-center ga-4">
        <v-btn color="darkprimary" icon rounded="sm" variant="flat">
          <LayoutGridIcon stroke-width="1.5" width="25" />
        </v-btn>
        <div>
          <v-skeleton-loader v-if="carregando" type="heading" color="transparent" class="mb-2" />
          <h4 v-else class="text-h4 font-weight-medium text-white">{{ valorFormatado }}</h4>
          <span class="text-subtitle-2 text-medium-emphasis text-white">Valor Total de Mercadoria</span>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>
