<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAlertasStore } from '../stores/alertasStore'
import { useAlertas } from '../composables/useAlertas'
import type { OcorrenciaAlerta } from '@/types/alertas'

interface Props {
  modelValue: boolean
  alerta: OcorrenciaAlerta | null
  depositoId: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  fechar: []
}>()

const router = useRouter()
const alertasStore = useAlertasStore()
const {
  resolverOcorrencia,
  formatarData,
  formatarDataRelativa,
  getCor,
  getRotulo,
  getSeveridadeRotulo
} = useAlertas(props.depositoId)

const resolvendo = ref(false)

const resolverAlerta = async () => {
  if (!props.alerta) return

  resolvendo.value = true
  try {
    await resolverOcorrencia(props.alerta.id)
    fechar()
  } catch (error) {
  } finally {
    resolvendo.value = false
  }
}

const navegarParaLocal = () => {
  if (!props.alerta) return

  // Navegar baseado na entidade
  if (props.alerta.apartamento_id) {
    router.push(`/main/depositos/${props.depositoId}/apartamento/${props.alerta.apartamento_id}`)
  } else if (props.alerta.predio_id) {
    router.push(`/main/depositos/${props.depositoId}/predio/${props.alerta.predio_id}`)
  }

  fechar()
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
    width="500"
  >
    <v-card v-if="alerta" flat>
      <!-- Header com badge de severidade -->
      <v-card-title
        class="pa-4"
        :style="{
          backgroundColor: getCor(alerta.severidade) + '20',
          borderLeft: `6px solid ${getCor(alerta.severidade)}`
        }"
      >
        <div class="d-flex justify-space-between align-center">
          <div>
            <v-chip
              :color="getCor(alerta.severidade)"
              size="small"
              class="mb-2"
              prepend-icon="mdi-alert-circle"
            >
              {{ getSeveridadeRotulo(alerta.severidade) }}
            </v-chip>
            <div class="text-h6">{{ alerta.regra_nome }}</div>
            <div class="text-caption text-grey-darken-1">
              {{ getRotulo(alerta.tipo_alerta) }}
            </div>
          </div>
          <v-btn
            icon="mdi-close"
            variant="text"
            size="small"
            @click="fechar"
          />
        </div>
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- Informações Gerais -->
        <section class="mb-4">
          <h3 class="text-subtitle-2 font-weight-bold mb-2">
            Informações Gerais
          </h3>

          <v-list density="compact" class="pa-0">
            <v-list-item>
              <template #prepend>
                <v-icon size="small">mdi-map-marker</v-icon>
              </template>
              <v-list-item-title class="text-body-2">
                {{ alerta.localizacao_texto }}
              </v-list-item-title>
            </v-list-item>

            <v-list-item v-if="alerta.produto_nome">
              <template #prepend>
                <v-icon size="small">mdi-package-variant</v-icon>
              </template>
              <v-list-item-title class="text-body-2">
                {{ alerta.produto_nome }}
                <span class="text-grey-darken-1">({{ alerta.produto_codigo }})</span>
              </v-list-item-title>
            </v-list-item>

            <v-list-item>
              <template #prepend>
                <v-icon size="small">mdi-clock-outline</v-icon>
              </template>
              <v-list-item-title class="text-body-2">
                Detectado {{ formatarDataRelativa(alerta.detectado_em) }}
              </v-list-item-title>
              <v-list-item-subtitle class="text-caption">
                {{ formatarData(alerta.detectado_em) }}
              </v-list-item-subtitle>
            </v-list-item>

            <v-list-item>
              <template #prepend>
                <v-icon size="small">{{ alerta.resolvido ? 'mdi-check-circle' : 'mdi-circle-outline' }}</v-icon>
              </template>
              <v-list-item-title class="text-body-2">
                {{ alerta.resolvido ? 'Resolvido' : 'Aguardando Resolução' }}
              </v-list-item-title>
              <v-list-item-subtitle v-if="alerta.resolvido && alerta.resolvido_em" class="text-caption">
                {{ formatarData(alerta.resolvido_em) }}
              </v-list-item-subtitle>
            </v-list-item>
          </v-list>
        </section>

        <v-divider class="mb-4" />

        <!-- Detalhes Específicos -->
        <section class="mb-4">
          <h3 class="text-subtitle-2 font-weight-bold mb-2">
            Detalhes do Alerta
          </h3>

          <v-card variant="outlined" class="pa-3">
            <!-- Validade -->
            <div v-if="alerta.tipo_alerta === 'validade' && alerta.detalhes">
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Dias para Vencer:</span>
                <span class="text-body-1 font-weight-bold">
                  {{ alerta.detalhes.dias_para_vencer }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Data de Validade:</span>
                <span class="text-body-1">
                  {{ formatarData(alerta.detalhes.data_validade) }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Lote:</span>
                <span class="text-body-1">{{ alerta.detalhes.lote }}</span>
              </div>
              <div class="d-flex justify-space-between">
                <span class="text-body-2 text-grey-darken-1">Quantidade:</span>
                <span class="text-body-1">{{ alerta.detalhes.quantidade }}</span>
              </div>
            </div>

            <!-- Lotação -->
            <div v-else-if="alerta.tipo_alerta === 'lotacao' && alerta.detalhes">
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Quantidade Atual:</span>
                <span class="text-body-1 font-weight-bold">
                  {{ alerta.detalhes.quantidade_atual }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Capacidade Máxima:</span>
                <span class="text-body-1">{{ alerta.detalhes.quantidade_maxima }}</span>
              </div>
              <div class="d-flex justify-space-between">
                <span class="text-body-2 text-grey-darken-1">Ocupação:</span>
                <span class="text-body-1 font-weight-bold" :style="{ color: getCor(alerta.severidade) }">
                  {{ alerta.detalhes.percentual_ocupacao }}%
                </span>
              </div>
            </div>

            <!-- Dwell Estoque -->
            <div v-else-if="alerta.tipo_alerta === 'dwell_estoque' && alerta.detalhes">
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Dias no Estoque:</span>
                <span class="text-body-1 font-weight-bold">
                  {{ alerta.detalhes.dias_no_estoque }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Limite:</span>
                <span class="text-body-1">{{ alerta.detalhes.dias_limite }}</span>
              </div>
              <div class="d-flex justify-space-between">
                <span class="text-body-2 text-grey-darken-1">Quantidade Total:</span>
                <span class="text-body-1">{{ alerta.detalhes.quantidade_total }}</span>
              </div>
            </div>

            <!-- Dwell Endereço -->
            <div v-else-if="alerta.tipo_alerta === 'dwell_endereco' && alerta.detalhes">
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Dias no Endereço:</span>
                <span class="text-body-1 font-weight-bold">
                  {{ alerta.detalhes.dias_no_endereco }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Limite:</span>
                <span class="text-body-1">{{ alerta.detalhes.dias_limite }}</span>
              </div>
              <div class="d-flex justify-space-between">
                <span class="text-body-2 text-grey-darken-1">Quantidade no Endereço:</span>
                <span class="text-body-1">{{ alerta.detalhes.quantidade_no_endereco }}</span>
              </div>
            </div>

            <!-- Movimentações -->
            <div v-else-if="alerta.tipo_alerta === 'movimentacoes' && alerta.detalhes">
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Movimentações:</span>
                <span class="text-body-1 font-weight-bold">
                  {{ alerta.detalhes.total_movimentacoes }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Faixa Esperada:</span>
                <span class="text-body-1">
                  {{ alerta.detalhes.qtd_min }} - {{ alerta.detalhes.qtd_max }}
                </span>
              </div>
              <div class="d-flex justify-space-between mb-2">
                <span class="text-body-2 text-grey-darken-1">Janela:</span>
                <span class="text-body-1">{{ alerta.detalhes.dias_janela }} dias</span>
              </div>
              <v-alert
                v-if="alerta.detalhes.motivo"
                density="compact"
                type="warning"
                variant="tonal"
                class="mt-3"
              >
                {{ alerta.detalhes.motivo }}
              </v-alert>
            </div>

            <!-- Fallback genérico -->
            <div v-else>
              <pre class="text-caption">{{ JSON.stringify(alerta.detalhes, null, 2) }}</pre>
            </div>
          </v-card>
        </section>

        <v-divider class="mb-4" />

        <!-- Ações -->
        <section>
          <h3 class="text-subtitle-2 font-weight-bold mb-2">
            Ações
          </h3>

          <v-btn
            v-if="!alerta.resolvido"
            color="success"
            variant="flat"
            block
            class="mb-2"
            prepend-icon="mdi-check"
            :loading="resolvendo"
            @click="resolverAlerta"
          >
            Marcar como Resolvido
          </v-btn>

          <v-btn
            color="primary"
            variant="outlined"
            block
            prepend-icon="mdi-map-marker"
            @click="navegarParaLocal"
          >
            Ir para Localização
          </v-btn>
        </section>
      </v-card-text>
    </v-card>
  </v-navigation-drawer>
</template>
