<script setup lang="ts">
// imported components
import TaxaOcupacao from './components/TaxaOcupacao.vue';
import TotalSKUs from './components/TotalSKUs.vue';
import ValorMercadoria from './components/ValorMercadoria.vue';
import FluxoMovimentacoes from './components/FluxoMovimentacoes.vue';
import TempoMedioPermanencia from './components/TempoMedioPermanencia.vue';
import MovimentacaoMensal from './components/MovimentacaoMensal.vue';
import OcupacaoPorTipo from './components/OcupacaoPorTipo.vue';
</script>

<template>
  <v-row>
    <!-- -------------------------------------------------------------------- -->
    <!-- Coluna Esquerda (8/12) -->
    <!-- -------------------------------------------------------------------- -->
    <v-col cols="12" lg="8">
      <v-row>
        <!-- Taxa de Ocupação -->
        <v-col cols="12" md="6">
          <TaxaOcupacao />
        </v-col>
        <!-- Total de SKUs -->
        <v-col cols="12" md="6">
          <TotalSKUs />
        </v-col>
        <!-- Movimentação Mensal -->
        <v-col cols="12">
          <MovimentacaoMensal />
        </v-col>
      </v-row>
    </v-col>

    <!-- -------------------------------------------------------------------- -->
    <!-- Coluna direita (4/12) com todos os componentes empilhados -->
    <!-- -------------------------------------------------------------------- -->
    <v-col cols="12" lg="4">
      <ValorMercadoria />
      <FluxoMovimentacoes class="mt-3" />
      <TempoMedioPermanencia class="mt-3" />
      <OcupacaoPorTipo class="mt-3" />
    </v-col>
  </v-row>
</template>
