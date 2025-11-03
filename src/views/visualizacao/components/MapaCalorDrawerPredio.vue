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
      <v-card-title class="d-flex justify-space-between align-center pa-4 bg-indigo-lighten-5">
        <div class="d-flex align-center">
          <v-icon color="indigo" class="mr-2">mdi-fire</v-icon>
          <span class="text-h6">Mapa de Calor - Prédio</span>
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
        <!-- Chip indicando filtro fixo de prédio -->
        <v-alert
          density="compact"
          type="info"
          variant="tonal"
          icon="mdi-lock"
          class="mb-4"
        >
          <div class="text-caption">
            <strong>Visualizando:</strong> {{ props.predioNome || 'Carregando...' }}
          </div>
          <div class="text-caption text-grey-darken-1">
            Filtro de prédio bloqueado neste contexto
          </div>
        </v-alert>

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
              color="indigo"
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
              color="indigo"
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

          <!-- Filtro: Andar -->
          <v-select
            v-model="filtrosLocal.andar_numero"
            :items="andaresDisponiveis"
            label="Andar"
            placeholder="Todos os andares"
            clearable
            density="comfortable"
            variant="outlined"
            hide-details
            class="mb-3"
            prepend-inner-icon="mdi-stairs"
          >
            <template #no-data>
              <div class="px-4 py-2 text-caption text-grey">
                Nenhum andar encontrado neste prédio
              </div>
            </template>
          </v-select>

          <!-- Filtro: Período -->
          <div>
            <h4 class="text-caption text-grey-darken-2 mb-2 mt-4">Período</h4>
            <v-text-field
              v-model="filtrosLocal.data_inicio"
              type="date"
              label="Data Início"
              density="comfortable"
              variant="outlined"
              hide-details
              clearable
              class="mb-2"
              prepend-inner-icon="mdi-calendar-start"
            />
            <v-text-field
              v-model="filtrosLocal.data_fim"
              type="date"
              label="Data Fim"
              density="comfortable"
              variant="outlined"
              hide-details
              clearable
              prepend-inner-icon="mdi-calendar-end"
            />
          </div>
        </div>

        <v-divider class="mb-4" />

        <!-- Botões de ação -->
        <div class="d-flex gap-2">
          <v-btn
            color="indigo"
            variant="flat"
            block
            :loading="carregando"
            :disabled="carregando"
            @click="aplicarMapaCalor"
            prepend-icon="mdi-check-circle"
          >
            Aplicar Mapa de Calor
          </v-btn>
        </div>

        <!-- Mensagem de sucesso -->
        <v-alert
          v-if="sucesso"
          type="success"
          variant="tonal"
          density="compact"
          class="mt-4"
          closable
          @click:close="sucesso = false"
        >
          Mapa de calor aplicado com sucesso!
        </v-alert>

        <!-- Mensagem de erro -->
        <v-alert
          v-if="erro"
          type="error"
          variant="tonal"
          density="compact"
          class="mt-4"
          closable
          @click:close="erro = null"
        >
          {{ erro }}
        </v-alert>

        <!-- Info sobre dados carregados -->
        <v-alert
          v-if="dadosCarregados > 0"
          type="info"
          variant="tonal"
          density="compact"
          class="mt-4"
          icon="mdi-information"
        >
          <div class="text-caption">
            {{ dadosCarregados }} apartamento(s) com dados de {{ metricaLocal === 'movimentacoes' ? 'movimentações' : 'volumes' }}
          </div>
        </v-alert>
      </v-card-text>
    </v-card>
  </v-navigation-drawer>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useMapaCalorPredioStore } from '../stores/mapaCalorPredioStore'
import type { ProdutoDisponivel } from '../stores/mapaCalorPredioStore'
import { useMapaCalor } from '../composables/useMapaCalor'

// ========================================
// Props & Emits
// ========================================

interface Props {
  modelValue: boolean
  depositoId: string
  predioId: string
  predioNome: string
}

const props = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  fechar: []
}>()

// ========================================
// Store e Composables
// ========================================

const mapaCalorStore = useMapaCalorPredioStore()

const { buscarDadosMapaCalor } = useMapaCalor(props.depositoId, 'apartamento', mapaCalorStore)

// ========================================
// Estados Locais
// ========================================

const carregando = ref(false)
const erro = ref<string | null>(null)
const sucesso = ref(false)
const dadosCarregados = ref(0)

// Métrica local (sincronizada com store)
const metricaLocal = ref<'movimentacoes' | 'volumes'>(mapaCalorStore.metricaSelecionada)

// Filtros locais (sincronizados com store)
const filtrosLocal = ref({
  produto_id: mapaCalorStore.filtros.produto_id,
  predio_id: mapaCalorStore.filtros.predio_id,
  andar_numero: mapaCalorStore.filtros.andar_numero,
  data_inicio: mapaCalorStore.filtros.data_inicio,
  data_fim: mapaCalorStore.filtros.data_fim
})

// ========================================
// Computadas
// ========================================

const produtosDisponiveis = computed(() => mapaCalorStore.produtosDisponiveis)
const andaresDisponiveis = computed(() => mapaCalorStore.andaresDisponiveis)

const temFiltros = computed(() => {
  return !!(
    filtrosLocal.value.produto_id ||
    filtrosLocal.value.andar_numero ||
    filtrosLocal.value.data_inicio ||
    filtrosLocal.value.data_fim
  )
})

// ========================================
// Métodos
// ========================================

const fechar = () => {
  mapaCalorStore.fecharDrawer()
  emit('update:modelValue', false)
  emit('fechar')
}

const limparFiltros = () => {
  filtrosLocal.value.produto_id = null
  filtrosLocal.value.andar_numero = null
  filtrosLocal.value.data_inicio = null
  filtrosLocal.value.data_fim = null
  mapaCalorStore.limparFiltros()
}

const aplicarMapaCalor = async () => {
  try {
    carregando.value = true
    erro.value = null
    sucesso.value = false


    // Garantir que predio_id está setado
    if (!filtrosLocal.value.predio_id) {
      filtrosLocal.value.predio_id = Number(props.predioId)
    }

    // Atualizar store
    mapaCalorStore.setMetrica(metricaLocal.value)
    mapaCalorStore.filtros.produto_id = filtrosLocal.value.produto_id
    mapaCalorStore.filtros.predio_id = filtrosLocal.value.predio_id
    mapaCalorStore.filtros.andar_numero = filtrosLocal.value.andar_numero
    mapaCalorStore.filtros.data_inicio = filtrosLocal.value.data_inicio
    mapaCalorStore.filtros.data_fim = filtrosLocal.value.data_fim

    // Buscar dados
    await buscarDadosMapaCalor()

    // Os dados são salvos na store automaticamente
    dadosCarregados.value = mapaCalorStore.dadosMapaCalor.length
    sucesso.value = true

    // Fechar drawer automaticamente após sucesso
    setTimeout(() => {
      fechar()
    }, 800)

  } catch (err: any) {
    erro.value = err.message || 'Erro ao carregar dados do mapa de calor'
  } finally {
    carregando.value = false
  }
}

// ========================================
// Watchers
// ========================================

// Sincronizar métrica local com store
watch(metricaLocal, (novaMetrica) => {
  mapaCalorStore.setMetrica(novaMetrica)
})

// Resetar estados ao abrir drawer
watch(() => props.modelValue, async (aberto) => {
  if (aberto) {

    // Setar prédio fixo
    mapaCalorStore.setPredioFixo(Number(props.predioId))
    filtrosLocal.value.predio_id = Number(props.predioId)

    // Resetar estados
    erro.value = null
    sucesso.value = false

    // Carregar produtos disponíveis
    await carregarProdutosDisponiveis()

    // Carregar andares disponíveis
    await carregarAndaresDisponiveis()
  }
})

// Carregar produtos disponíveis do depósito
const carregarProdutosDisponiveis = async () => {
  try {
    const baseURL = 'http://localhost:3000/api'
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token || ''

    const response = await fetch(`${baseURL}/produtos`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.ok) {
      const produtos = await response.json()
      mapaCalorStore.setProdutosDisponiveis(produtos.map((p: any) => ({
        id: p.id,
        nome: p.nome,
        codigo: p.codigo
      })))
    }
  } catch (error) {
  }
}

// Carregar andares disponíveis do prédio
const carregarAndaresDisponiveis = async () => {
  try {
    const baseURL = 'http://localhost:3000/api'
    const user = JSON.parse(localStorage.getItem('user') || '{}')
    const token = user.token || ''

    const response = await fetch(`${baseURL}/depositos/${props.depositoId}/estrutura?predio_id=${props.predioId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    })

    if (response.ok) {
      const estrutura = await response.json()
      // Extrair números únicos de andares
      const andaresSet = new Set<number>()

      if (estrutura.ruas && estrutura.ruas.length > 0) {
        estrutura.ruas.forEach((rua: any) => {
          if (rua.predios && rua.predios.length > 0) {
            rua.predios.forEach((predio: any) => {
              if (predio.andares && predio.andares.length > 0) {
                predio.andares.forEach((andar: any) => {
                  andaresSet.add(andar.numero)
                })
              }
            })
          }
        })
      }

      const andares = Array.from(andaresSet).sort((a, b) => a - b)
      mapaCalorStore.setAndaresDisponiveis(andares)
    }
  } catch (error) {
  }
}
</script>

<style scoped>
.gap-2 {
  gap: 0.5rem;
}
</style>
