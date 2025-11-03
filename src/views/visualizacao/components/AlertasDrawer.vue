<script setup lang="ts">
import { computed } from 'vue'
import { useAlertasStore } from '../stores/alertasStore'
import { useAlertas } from '../composables/useAlertas'

interface Props {
  modelValue: boolean
  depositoId: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  fechar: []
}>()

const alertasStore = useAlertasStore()
const { buscarOcorrencias, formatarData } = useAlertas(props.depositoId)

const filtrosLocal = computed(() => alertasStore.filtros)

const carregarAlertas = async () => {
  // Aplicar filtros e recarregar ocorrências do backend
  await buscarOcorrencias()
  // Fechar o drawer após aplicar filtros
  fechar()
}

const limparFiltros = () => {
  alertasStore.limparFiltros()
}

const fechar = () => {
  emit('fechar')
  emit('update:modelValue', false)
}
</script>

<template>
  <v-navigation-drawer
    :model-value="modelValue"
    @update:model-value="$emit('update:modelValue', $event)"
    location="right"
    temporary
    width="450"
  >
    <v-card flat>
      <!-- Header -->
      <v-card-title class="d-flex justify-space-between align-center pa-4 bg-orange-lighten-5">
        <div class="d-flex align-center">
          <v-icon color="warning" class="mr-2">mdi-alert-circle</v-icon>
          <span class="text-h6">Alertas Visuais</span>
        </div>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          @click="fechar"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- Resumo de Alertas -->
        <div v-if="alertasStore.temDados" class="mb-6">
          <h3 class="text-subtitle-1 font-weight-bold mb-3">
            Resumo
          </h3>

          <v-row dense>
            <v-col cols="12">
              <v-card variant="outlined">
                <v-card-text class="pa-3">
                  <div class="d-flex justify-space-between align-center">
                    <span class="text-body-2">Total de Alertas</span>
                    <span class="text-h6 font-weight-bold">
                      {{ alertasStore.agregacao.total_ocorrencias }}
                    </span>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="4">
              <v-card variant="outlined" color="red">
                <v-card-text class="pa-2 text-center">
                  <v-icon color="red" size="small">mdi-alert-circle</v-icon>
                  <div class="text-caption mt-1">Crítica</div>
                  <div class="text-h6 font-weight-bold">
                    {{ alertasStore.agregacao.por_severidade.critica }}
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="4">
              <v-card variant="outlined" color="deep-orange">
                <v-card-text class="pa-2 text-center">
                  <v-icon color="deep-orange" size="small">mdi-alert</v-icon>
                  <div class="text-caption mt-1">Alta</div>
                  <div class="text-h6 font-weight-bold">
                    {{ alertasStore.agregacao.por_severidade.alta }}
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="4">
              <v-card variant="outlined" color="orange">
                <v-card-text class="pa-2 text-center">
                  <v-icon color="orange" size="small">mdi-information</v-icon>
                  <div class="text-caption mt-1">Atenção</div>
                  <div class="text-h6 font-weight-bold">
                    {{ alertasStore.agregacao.por_severidade.atencao }}
                  </div>
                </v-card-text>
              </v-card>
            </v-col>
          </v-row>
        </div>

        <v-divider class="mb-4" />

        <!-- Filtros -->
        <div class="mb-6">
          <div class="d-flex justify-space-between align-center mb-3">
            <h3 class="text-subtitle-1 font-weight-bold d-flex align-center">
              <v-icon class="mr-2" size="small">mdi-filter</v-icon>
              Filtros
            </h3>
            <v-btn
              size="x-small"
              variant="text"
              color="grey"
              @click="limparFiltros"
              :disabled="!alertasStore.temFiltrosAtivos"
            >
              Limpar
            </v-btn>
          </div>

          <!-- Filtro: Severidade -->
          <v-select
            v-model="filtrosLocal.severidade"
            :items="[
              { title: 'Crítica', value: 'critica' },
              { title: 'Alta', value: 'alta' },
              { title: 'Atenção', value: 'atencao' }
            ]"
            label="Severidade"
            placeholder="Todas"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-speedometer"
          />

          <!-- Filtro: Tipo de Alerta -->
          <v-select
            v-model="filtrosLocal.tipo_alerta"
            :items="[
              { title: 'Validade', value: 'validade' },
              { title: 'Lotação', value: 'lotacao' },
              { title: 'Tempo no Estoque', value: 'dwell_estoque' },
              { title: 'Tempo no Endereço', value: 'dwell_endereco' },
              { title: 'Movimentações', value: 'movimentacoes' }
            ]"
            label="Tipo de Alerta"
            placeholder="Todos os tipos"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-shape"
          />

          <!-- Filtro: Status -->
          <v-select
            v-model="filtrosLocal.resolvido"
            :items="[
              { title: 'Não Resolvidos', value: false },
              { title: 'Resolvidos', value: true }
            ]"
            label="Status"
            placeholder="Todos"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-check-circle"
          />

          <!-- Filtro: Andar -->
          <v-text-field
            v-model.number="filtrosLocal.numero_andar"
            label="Andar"
            placeholder="Ex: 1, 2, 3..."
            type="number"
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-layers"
            clearable
          />
        </div>

        <v-divider class="mb-4" />

        <!-- Info última atualização -->
        <v-expand-transition>
          <div v-if="alertasStore.ultimaAtualizacao">
            <v-alert
              density="compact"
              variant="tonal"
              color="success"
              icon="mdi-check-circle"
            >
              <div class="text-caption">
                <strong>Última atualização:</strong><br>
                {{ formatarData(alertasStore.ultimaAtualizacao) }}
              </div>
            </v-alert>
          </div>
        </v-expand-transition>

        <!-- Erro -->
        <v-expand-transition>
          <v-alert
            v-if="alertasStore.erroOcorrencias"
            density="compact"
            type="error"
            variant="tonal"
            closable
            class="mb-4"
            @click:close="alertasStore.limparErro()"
          >
            {{ alertasStore.erroOcorrencias }}
          </v-alert>
        </v-expand-transition>
      </v-card-text>

      <v-divider />

      <!-- Botão Aplicar Filtros -->
      <v-card-actions class="pa-4">
        <v-btn
          color="warning"
          variant="flat"
          block
          size="large"
          @click="carregarAlertas"
          :loading="alertasStore.carregandoOcorrencias"
          prepend-icon="mdi-filter-check"
        >
          Aplicar Filtros
        </v-btn>
      </v-card-actions>

      <!-- Nota informativa -->
      <v-card-text class="pa-4 pt-0">
        <v-alert
          density="compact"
          type="info"
          variant="tonal"
          icon="mdi-information"
        >
          <div class="text-caption">
            <strong>Dica:</strong> Clique nos badges no mapa para ver detalhes completos do alerta.
          </div>
        </v-alert>
      </v-card-text>
    </v-card>
  </v-navigation-drawer>
</template>
