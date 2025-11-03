<script setup lang="ts">
import { computed } from 'vue'
import { useHistoricoStore } from '../stores/historicoStore'
import { useHistorico } from '../composables/useHistorico'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowsHorizontalIcon,
  SettingsIcon,
  BarcodeIcon,
  PackageIcon,
  MapPinIcon,
  UserIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  XIcon
} from 'vue-tabler-icons'

const historicoStore = useHistoricoStore()
const { formatarData, getCorTipo } = useHistorico()

const movimentacao = computed(() => historicoStore.movimentacaoAtual)

// Função para obter componente de ícone por tipo
const getIconComponent = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return ArrowDownIcon
    case 'transferencia': return ArrowsHorizontalIcon
    case 'saida': return ArrowUpIcon
    case 'ajuste': return SettingsIcon
    default: return PackageIcon
  }
}
</script>

<template>
  <div
    v-if="historicoStore.isDropdownExpandido && movimentacao"
    class="historico-dropdown-overlay"
    @click.self="historicoStore.fecharDropdown()"
  >
    <v-card
      class="historico-dropdown-card"
      elevation="8"
      max-width="600"
    >
      <!-- Header -->
      <v-card-title class="bg-primary d-flex align-center pa-3">
        <v-chip
          :color="getCorTipo(movimentacao.tipo_movimentacao)"
          size="small"
          class="font-weight-bold"
        >
          <component :is="getIconComponent(movimentacao.tipo_movimentacao)" :size="16" class="me-1" />
          {{ movimentacao.tipo_movimentacao.toUpperCase() }}
        </v-chip>
        <v-spacer />
        <span class="text-caption">{{ formatarData(movimentacao.data_hora) }}</span>
        <v-btn
          icon
          size="small"
          variant="text"
          class="ml-2"
          @click="historicoStore.fecharDropdown()"
        >
          <XIcon :size="18" />
        </v-btn>
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- Lote -->
        <div v-if="movimentacao.lote" class="mb-3">
          <v-chip size="small" variant="outlined">
            <BarcodeIcon :size="16" class="me-1" />
            {{ movimentacao.lote }}
          </v-chip>
        </div>

        <!-- Produto -->
        <div class="info-section mb-3">
          <div class="text-caption text-grey-darken-1 mb-1">Produto:</div>
          <div class="text-body-1 font-weight-bold d-flex align-center">
            <PackageIcon :size="18" class="me-1" />
            {{ movimentacao.produto_codigo }} - {{ movimentacao.produto_nome }}
          </div>
        </div>

        <!-- Localização -->
        <div class="info-section mb-3">
          <div class="text-caption text-grey-darken-1 mb-1">Localização:</div>
          <div class="text-body-2 d-flex align-center">
            <MapPinIcon :size="18" class="me-1 flex-shrink-0" />
            <span>
              {{ movimentacao.deposito_nome }} →
              {{ movimentacao.rua_nome }} →
              <strong>{{ movimentacao.predio_codigo }}</strong> ({{ movimentacao.predio_nome }}) →
              Andar {{ movimentacao.andar_numero }} →
              <strong>{{ movimentacao.apartamento_codigo }}</strong>
            </span>
          </div>
        </div>

        <!-- Quantidade -->
        <div class="info-section mb-3">
          <div class="text-caption text-grey-darken-1 mb-1">Quantidade:</div>
          <div class="text-h6" :class="movimentacao.quantidade > 0 ? 'text-success' : 'text-error'">
            {{ movimentacao.quantidade > 0 ? '+' : '' }}{{ movimentacao.quantidade }} unidades
          </div>
        </div>

        <!-- Observação -->
        <div v-if="movimentacao.observacao" class="info-section mb-3">
          <div class="text-caption text-grey-darken-1 mb-1">Observação:</div>
          <div class="text-body-2">{{ movimentacao.observacao }}</div>
        </div>

        <!-- Usuário -->
        <div class="info-section">
          <div class="text-caption text-grey-darken-1 mb-1">Responsável:</div>
          <div class="text-body-2 d-flex align-center">
            <UserIcon :size="18" class="me-1" />
            {{ movimentacao.usuario_nome }}
          </div>
        </div>
      </v-card-text>

      <v-divider />

      <!-- Navegação -->
      <v-card-actions class="pa-3 justify-space-between">
        <v-btn
          size="small"
          variant="tonal"
          :disabled="!historicoStore.podeVoltar"
          @click="historicoStore.voltar()"
        >
          <ChevronLeftIcon :size="18" class="me-1" />
          Anterior
        </v-btn>

        <v-chip size="small" variant="outlined">
          {{ historicoStore.progresso }}
        </v-chip>

        <v-btn
          size="small"
          variant="tonal"
          :disabled="!historicoStore.podeAvancar"
          @click="historicoStore.avancar()"
        >
          Próxima
          <ChevronRightIcon :size="18" class="ms-1" />
        </v-btn>
      </v-card-actions>
    </v-card>
  </div>
</template>

<style scoped>
.historico-dropdown-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 140px; /* Abaixo da toolbar + breadcrumb */
  z-index: 2000;
  backdrop-filter: blur(2px);
}

.historico-dropdown-card {
  animation: slideDown 0.2s ease-out;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.info-section {
  padding: 8px 0;
}
</style>
