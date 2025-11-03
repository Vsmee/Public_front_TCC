<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import NavigationBreadcrumb from './components/NavigationBreadcrumb.vue'
import VistaLateralRua from './components/VistaLateralRua.vue'
import MapaCalorDrawerRua from './components/MapaCalorDrawerRua.vue'
import HeatMapOverlayRua from './components/HeatMapOverlayRua.vue'
import { useNavegacaoStore } from './stores/navegacaoStore'
import { useWarehouseApiAxios } from './composables/useWarehouseApiAxios'
import { useMapaCalorRuaStore } from './stores/mapaCalorRuaStore'

// Rota e parâmetros
const route = useRoute()
const depositoId = Number(route.params.depositoId)
const ruaId = Number(route.params.ruaId)

// Stores e composables
const navegacaoStore = useNavegacaoStore()
const warehouseApi = useWarehouseApiAxios()
const mapaCalorStore = useMapaCalorRuaStore()

// Estados locais
const ruaData = ref<any>(null)
const vistaLateralRef = ref<InstanceType<typeof VistaLateralRua> | null>(null)

// Computadas reativas do composable
const carregando = computed(() => warehouseApi.carregando.value)
const erro = computed(() => warehouseApi.erro.value)

// Carregar dados reais da rua via API
const carregarDadosRua = async () => {
  try {
    // Buscar dados da rua específica via API
    const apiRua = await warehouseApi.buscarDadosRua(depositoId, ruaId)

    // Converter dados da API para formato do componente
    ruaData.value = warehouseApi.converterParaVistaLateral(apiRua)

    // Calcular informações adicionais para cards
    if (ruaData.value.predios && ruaData.value.predios.length > 0) {
      ruaData.value.predios = ruaData.value.predios.map((predio: any, index: number) => ({
        ...predio,
        posicaoNaRua: index + 1,
        andares: predio.totalAndares
      }))
    }

    // Atualizar navegação com dados reais
    navegacaoStore.navegarParaRua(ruaId.toString(), apiRua.nome)

  } catch (error) {
    throw error
  }
}

// Computadas do mapa de calor
const mapaCalorAtivo = computed(() => mapaCalorStore.isMapaCalorAtivo)
const dadosMapaCalor = computed(() => mapaCalorStore.dadosMapaCalor)

// Computadas
const hasData = computed(() => !!ruaData.value && !carregando.value && !erro.value)

// Handlers
const toggleMapaCalor = () => {
  mapaCalorStore.toggleMapaCalor()
}

const handleRetry = () => {
  warehouseApi.limparCache()
  carregarDadosRua()
}

const handleMapaCalorAplicado = () => {
}

const handleMapaCalorFechar = () => {
  mapaCalorStore.fecharDrawer()
}

// Inicializar quando componente for montado
onMounted(() => {
  carregarDadosRua()
})

onUnmounted(() => {
  // Resetar store do mapa de calor ao sair da tela
  mapaCalorStore.reset()
})
</script>

<template>
  <div>
    <!-- Navigation Breadcrumb com Toolbar -->
    <NavigationBreadcrumb
      showToolbar
      :show-mapa-calor="true"
      :hasData="hasData"
      :mapaCalorAtivo="mapaCalorAtivo"
      @toggleMapaCalor="toggleMapaCalor"
    />

    <!-- Loading State -->
    <v-container v-if="carregando" class="text-center py-12">
      <v-progress-circular indeterminate size="64" color="primary" />
      <p class="mt-4 text-h6">Carregando...</p>
    </v-container>

    <!-- Error State -->
    <v-container v-else-if="erro" class="text-center py-12">
      <v-alert type="error" class="mb-4">{{ erro }}</v-alert>
      <v-btn color="primary" variant="outlined" @click="handleRetry">
        Tentar Novamente
      </v-btn>
    </v-container>

    <!-- Conteúdo Principal -->
    <div v-else>
      <!-- Vista Lateral da Rua - Canvas Konva -->
      <v-card v-if="hasData && ruaData" class="mb-4">
        <v-card-title>
          <v-icon class="me-2">mdi-view-grid</v-icon>
          Vista Lateral da Rua

          <!-- Badge indicando mapa de calor ativo -->
          <v-chip
            v-if="mapaCalorAtivo"
            size="small"
            color="purple"
            class="ml-3"
            prepend-icon="mdi-fire"
          >
            Mapa de Calor Ativo
          </v-chip>
        </v-card-title>
        <v-card-text>
          <VistaLateralRua
            ref="vistaLateralRef"
            :deposito-id="depositoId.toString()"
            :rua-id="ruaId.toString()"
            :rua-nome="ruaData.nome"
            :predios="ruaData.predios"
          />

          <!-- Overlay de Mapa de Calor -->
          <HeatMapOverlayRua
            v-if="mapaCalorAtivo && dadosMapaCalor.length > 0 && vistaLateralRef"
            :stage-ref="vistaLateralRef.stageRef"
            :predios="ruaData.predios"
            :andares-por-predio="vistaLateralRef.andaresPorPredio"
            :dados-mapa-calor="dadosMapaCalor"
            :dimensoes="vistaLateralRef.dimensoes"
          />
        </v-card-text>
      </v-card>

      <!-- Estado vazio -->
      <v-container v-else-if="hasData && (!ruaData?.predios || ruaData.predios.length === 0)" class="text-center py-12">
        <v-icon size="64" color="grey-lighten-1" class="mb-4">mdi-domain-off</v-icon>
        <h3 class="text-h6 mb-2">Nenhum prédio encontrado</h3>
        <p class="text-body-2 text-grey">Esta rua ainda não possui prédios cadastrados.</p>
      </v-container>
    </div>

    <!-- Drawer Mapa de Calor (Rua) -->
    <MapaCalorDrawerRua
      v-model="mapaCalorStore.isDrawerAberto"
      :deposito-id="depositoId.toString()"
      :rua-id="ruaId"
      :rua-nome="ruaData?.nome || 'Carregando...'"
      @aplicar="handleMapaCalorAplicado"
      @fechar="handleMapaCalorFechar"
    />
  </div>
</template>

