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
      <v-card-title class="d-flex justify-space-between align-center pa-4 bg-deep-orange-lighten-5">
        <div class="d-flex align-center">
          <v-icon color="deep-orange" class="mr-2">mdi-fire</v-icon>
          <span class="text-h6">Mapa de Calor</span>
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
        <!-- Seção: Métrica -->
        <div class="mb-6">
          <h3 class="text-subtitle-1 font-weight-bold mb-3 d-flex align-center">
            <v-icon class="mr-2" size="small">mdi-chart-box</v-icon>
            Métrica
          </h3>

          <v-radio-group
            v-model="metricaLocal"
            hide-details
            density="comfortable"
          >
            <v-radio
              label="Quantidade de Movimentações"
              value="movimentacoes"
              color="deep-orange"
            >
              <template #label>
                <div>
                  <div class="font-weight-medium">Quantidade de Movimentações</div>
                  <div class="text-caption text-grey-darken-1">
                    Frequência de uso (dinâmica operacional)
                  </div>
                </div>
              </template>
            </v-radio>

            <v-radio
              label="Quantidade de Volumes"
              value="volumes"
              color="deep-orange"
              class="mt-2"
            >
              <template #label>
                <div>
                  <div class="font-weight-medium">Quantidade de Volumes</div>
                  <div class="text-caption text-grey-darken-1">
                    Ocupação física (capacidade utilizada)
                  </div>
                </div>
              </template>
            </v-radio>
          </v-radio-group>
        </div>

        <v-divider class="mb-4" />

        <!-- Seção: Filtros -->
        <div class="mb-6">
          <div class="d-flex justify-space-between align-center mb-3">
            <h3 class="text-subtitle-1 font-weight-bold d-flex align-center">
              <v-icon class="mr-2" size="small">mdi-filter</v-icon>
              Filtros (Opcionais)
            </h3>
            <v-btn
              size="x-small"
              variant="text"
              color="grey"
              @click="limparFiltros"
              :disabled="!temFiltros"
            >
              Limpar
            </v-btn>
          </div>

          <!-- Filtro: Produto -->
          <v-select
            v-model="filtrosLocal.produto_id"
            :items="produtosDisponiveis"
            item-title="nome"
            item-value="id"
            label="Produto"
            placeholder="Todos os produtos"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-package-variant"
          />

          <!-- Filtro: Rua -->
          <v-select
            v-model="filtrosLocal.rua_id"
            :items="ruasDisponiveis"
            item-title="nome"
            item-value="id"
            label="Rua"
            placeholder="Todas as ruas"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-road"
            @update:model-value="handleRuaChange"
          />

          <!-- Filtro: Prédio -->
          <v-select
            v-model="filtrosLocal.predio_id"
            :items="prediosDisponiveisFiltrados"
            item-title="nome"
            item-value="id"
            label="Prédio"
            placeholder="Todos os prédios"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-office-building"
            :disabled="!filtrosLocal.rua_id"
          >
            <template #no-data>
              <div class="px-4 py-2 text-caption text-grey">
                {{ filtrosLocal.rua_id ? 'Nenhum prédio encontrado' : 'Selecione uma rua primeiro' }}
              </div>
            </template>
          </v-select>

          <!-- Filtro: Andar -->
          <v-text-field
            v-model.number="filtrosLocal.andar_numero"
            label="Andar (número)"
            placeholder="Todos os andares"
            type="number"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-layers"
          />

          <!-- Filtros de Data (só para movimentações) -->
          <v-expand-transition>
            <div v-if="metricaLocal === 'movimentacoes'">
              <v-text-field
                v-model="filtrosLocal.data_inicio"
                label="Data Início"
                type="date"
                clearable
                density="comfortable"
                variant="outlined"
                hide-details
                class="mb-3"
                prepend-inner-icon="mdi-calendar-start"
              />

              <v-text-field
                v-model="filtrosLocal.data_fim"
                label="Data Fim"
                type="date"
                clearable
                density="comfortable"
                variant="outlined"
                hide-details
                class="mb-3"
                prepend-inner-icon="mdi-calendar-end"
              />
            </div>
          </v-expand-transition>

          <!-- Chips de Filtros Ativos -->
          <div v-if="filtrosAtivos.length > 0" class="mt-2">
            <v-chip
              v-for="filtro in filtrosAtivos"
              :key="filtro"
              size="small"
              closable
              class="mr-1 mb-1"
              @click:close="removerFiltro(filtro)"
            >
              {{ filtro }}
            </v-chip>
          </div>
        </div>

        <v-divider class="mb-4" />

        <!-- Informações do Último Resultado -->
        <v-expand-transition>
          <div v-if="mapaCalorStore.ultimaAtualizacao" class="mb-4">
            <v-alert
              density="compact"
              variant="tonal"
              color="success"
              icon="mdi-check-circle"
            >
              <div class="text-caption">
                <strong>Última atualização:</strong><br>
                {{ formatarData(mapaCalorStore.ultimaAtualizacao) }}
              </div>
              <div class="text-caption mt-1">
                <strong>Total de posições:</strong> {{ mapaCalorStore.dadosMapaCalor.length }}
              </div>
              <div v-if="mapaCalorStore.escala.max_valor > 0" class="text-caption mt-1">
                <strong>Faixa:</strong> {{ mapaCalorStore.escala.min_valor }} - {{ mapaCalorStore.escala.max_valor }}
              </div>
            </v-alert>
          </div>
        </v-expand-transition>

        <!-- Erro -->
        <v-expand-transition>
          <v-alert
            v-if="mapaCalorStore.erro"
            density="compact"
            type="error"
            variant="tonal"
            closable
            class="mb-4"
            @click:close="mapaCalorStore.limparErro()"
          >
            {{ mapaCalorStore.erro }}
          </v-alert>
        </v-expand-transition>
      </v-card-text>

      <v-divider />

      <!-- Botão Aplicar -->
      <v-card-actions class="pa-4">
        <v-btn
          color="deep-orange"
          variant="flat"
          block
          size="large"
          @click="aplicarMapaCalor"
          :loading="mapaCalorStore.carregando"
          :disabled="!metricaLocal"
          prepend-icon="mdi-fire"
        >
          Aplicar Mapa de Calor
        </v-btn>
      </v-card-actions>

      <!-- Informação sobre navegação -->
      <v-card-text class="pa-4 pt-0">
        <v-alert
          density="compact"
          type="info"
          variant="tonal"
          icon="mdi-information"
        >
          <div class="text-caption">
            <strong>Dica:</strong> Com o mapa de calor ativo, a navegação hierárquica (duplo-clique) fica desabilitada.
          </div>
        </v-alert>
      </v-card-text>
    </v-card>
  </v-navigation-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useMapaCalorStore } from '../stores/mapaCalorStore'
import { useMapaCalor } from '../composables/useMapaCalor'

// ========================================
// Props e Emits
// ========================================

interface Props {
  modelValue: boolean
  depositoId: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  'aplicar': []
  'fechar': []
}>()

// ========================================
// Stores e Composables
// ========================================

const mapaCalorStore = useMapaCalorStore()
const {
  buscarDadosMapaCalor,
  buscarProdutosDisponiveis,
  buscarRuasDisponiveis,
  buscarPrediosDisponiveis,
  formatarData
} = useMapaCalor(props.depositoId, 'predio')

// ========================================
// Estados Locais
// ========================================

// Estados locais sincronizados com store
const metricaLocal = computed({
  get: () => mapaCalorStore.metricaSelecionada,
  set: (val) => mapaCalorStore.setMetrica(val)
})

const filtrosLocal = computed(() => mapaCalorStore.filtros)

const produtosDisponiveis = computed(() => mapaCalorStore.produtosDisponiveis)
const ruasDisponiveis = computed(() => mapaCalorStore.ruasDisponiveis)
const prediosDisponiveisFiltrados = computed(() => mapaCalorStore.prediosDisponiveisFiltrados)

const filtrosAtivos = computed(() => mapaCalorStore.filtrosAtivos)
const temFiltros = computed(() => mapaCalorStore.temFiltrosAtivos)

// ========================================
// Métodos
// ========================================

const aplicarMapaCalor = async () => {
  await buscarDadosMapaCalor()
  if (!mapaCalorStore.erro) {
    emit('aplicar')
    // Fechar drawer após aplicar com sucesso
    fechar()
  }
}

const limparFiltros = () => {
  mapaCalorStore.limparFiltros()
}

const fechar = () => {
  emit('fechar')
  emit('update:modelValue', false)
}

const handleRuaChange = async (ruaId: number | null) => {
  mapaCalorStore.setFiltro('rua_id', ruaId)

  // Buscar prédios da rua selecionada
  if (ruaId) {
    await buscarPrediosDisponiveis(ruaId)
  } else {
    // Se limpou a rua, buscar todos os prédios
    await buscarPrediosDisponiveis()
  }
}

const removerFiltro = (nomeFiltro: string) => {
  const mapeamento: { [key: string]: keyof typeof filtrosLocal.value } = {
    'produto': 'produto_id',
    'rua': 'rua_id',
    'prédio': 'predio_id',
    'andar': 'andar_numero',
    'período': 'data_inicio'
  }

  const campo = mapeamento[nomeFiltro]
  if (campo) {
    mapaCalorStore.setFiltro(campo, null)
    if (nomeFiltro === 'período') {
      mapaCalorStore.setFiltro('data_fim', null)
    }
  }
}

// ========================================
// Lifecycle
// ========================================

// Buscar dados auxiliares quando drawer abre
watch(() => props.modelValue, async (aberto) => {
  if (aberto) {

    // Buscar produtos, ruas e prédios se ainda não foram buscados
    if (produtosDisponiveis.value.length === 0) {
      await buscarProdutosDisponiveis()
    }
    if (ruasDisponiveis.value.length === 0) {
      await buscarRuasDisponiveis()
    }
    // Sempre buscar prédios ao abrir (podem ter mudado)
    await buscarPrediosDisponiveis()
  }
})

// Buscar dados iniciais ao montar
onMounted(async () => {
  if (props.modelValue) {
    await buscarProdutosDisponiveis()
    await buscarRuasDisponiveis()
    await buscarPrediosDisponiveis()
  }
})
</script>

<style scoped>
/* Estilos customizados se necessário */
.text-caption {
  line-height: 1.4;
}
</style>
