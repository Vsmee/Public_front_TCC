<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useHistoricoStore } from '../stores/historicoStore'
import { useHistorico } from '../composables/useHistorico'
import {
  ClockIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowsHorizontalIcon,
  SettingsIcon,
  HashIcon,
  CalendarIcon,
  TagIcon,
  ListNumbersIcon,
  SortAscendingIcon,
  SortDescendingIcon,
  ArrowLeftIcon,
  PackageIcon,
  UserIcon,
  XIcon,
  MapPinIcon
} from 'vue-tabler-icons'

const historicoStore = useHistoricoStore()
const {
  carregandoProdutos,
  carregandoMovimentacoes,
  carregandoCadeia,
  erro,
  produtos,
  movimentacoesDisponiveis,
  buscarProdutos,
  buscarMovimentacoes,
  carregarRastreamento,
  formatarData,
  getCorTipo
} = useHistorico()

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

const emit = defineEmits<{
  fechar: []
}>()

// Estados locais
const produtoSelecionado = ref<number | null>(null)
const movimentacaoSelecionada = ref<number | null>(null)

// Ordenação
const criterioOrdenacao = ref<'id' | 'data' | 'tipo' | 'quantidade'>('data')
const direcaoOrdenacao = ref<'asc' | 'desc'>('desc')

// Computed
const modoVisualizacao = computed(() => {
  if (movimentacoesDisponiveis.value.length > 0) return 'selecao-movimentacao'
  if (produtoSelecionado.value) return 'carregando-movimentacoes'
  return 'selecao-produto'
})

const movimentacoesOrdenadas = computed(() => {
  const lista = [...movimentacoesDisponiveis.value]

  lista.sort((a, b) => {
    let comparacao = 0

    switch (criterioOrdenacao.value) {
      case 'id':
        comparacao = a.id - b.id
        break
      case 'data':
        comparacao = new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime()
        break
      case 'tipo':
        comparacao = a.tipo_movimentacao.localeCompare(b.tipo_movimentacao)
        break
      case 'quantidade':
        comparacao = a.quantidade - b.quantidade
        break
    }

    return direcaoOrdenacao.value === 'asc' ? comparacao : -comparacao
  })

  return lista
})

// Buscar movimentações quando produto for selecionado
watch(produtoSelecionado, async (newValue) => {
  if (newValue) {
    await buscarMovimentacoes(newValue)
  } else {
    movimentacoesDisponiveis.value = []
    movimentacaoSelecionada.value = null
  }
})

// Carregar rastreamento
const handleCarregarRastreamento = async () => {
  if (!movimentacaoSelecionada.value || !produtoSelecionado.value) return

  const cadeia = await carregarRastreamento(movimentacaoSelecionada.value)

  if (cadeia.length > 0) {
    // Buscar dados do produto selecionado
    const produto = produtos.value.find(p => p.id === produtoSelecionado.value)

    // Carregar cadeia na store
    historicoStore.carregarCadeia(cadeia, produto)

    // Resetar seleções locais
    produtoSelecionado.value = null
    movimentacaoSelecionada.value = null
    movimentacoesDisponiveis.value = []
  }
}

// Reiniciar processo
const reiniciar = () => {
  produtoSelecionado.value = null
  movimentacoesDisponiveis.value = []
  movimentacaoSelecionada.value = null
}

// Inicializar
onMounted(async () => {
  await buscarProdutos()
})
</script>

<template>
  <v-navigation-drawer
    :model-value="historicoStore.isDrawerAberto"
    location="right"
    temporary
    width="500"
    @update:model-value="historicoStore.fecharDrawer()"
  >
    <v-card flat class="h-100 d-flex flex-column">
      <v-card-title class="bg-primary d-flex align-center">
        <ClockIcon :size="20" class="me-2" />
        Rastreamento de Produto
        <v-spacer />
        <v-btn icon size="small" variant="text" @click="historicoStore.fecharDrawer()">
          <XIcon :size="18" />
        </v-btn>
      </v-card-title>

      <v-divider />

      <v-card-text class="flex-grow-1 overflow-y-auto">
        <!-- Erro -->
        <v-alert v-if="erro" type="error" variant="tonal" density="compact" class="mb-4">
          {{ erro }}
        </v-alert>

        <!-- Modo: Seleção de Produto -->
        <div v-if="modoVisualizacao === 'selecao-produto'">
          <div class="text-body-2 mb-3 text-grey-darken-1">
            Selecione um produto para visualizar suas movimentações:
          </div>

          <v-autocomplete
            v-model="produtoSelecionado"
            :items="produtos"
            item-title="nome"
            item-value="id"
            label="Selecione um produto"
            :loading="carregandoProdutos"
            clearable
            variant="outlined"
            density="comfortable"
          >
            <template v-slot:prepend-inner>
              <PackageIcon :size="20" />
            </template>
            <template v-slot:item="{ props, item }">
              <v-list-item v-bind="props">
                <template v-slot:title>{{ item.raw.nome }}</template>
                <template v-slot:subtitle>Código: {{ item.raw.codigo }}</template>
              </v-list-item>
            </template>
          </v-autocomplete>
        </div>

        <!-- Modo: Seleção de Movimentação -->
        <div v-else-if="modoVisualizacao === 'selecao-movimentacao'">
          <div class="d-flex align-center mb-3">
            <v-btn size="small" variant="text" @click="reiniciar">
              <ArrowLeftIcon :size="18" class="me-1" />
              Voltar
            </v-btn>
            <v-spacer />
            <v-chip color="primary" size="small">
              {{ movimentacoesDisponiveis.length }} movimentação(ões)
            </v-chip>
          </div>

          <!-- Controles de Ordenação -->
          <div class="d-flex align-center gap-2 mb-3">
            <div class="text-caption">Ordenar por:</div>
            <v-btn-toggle
              v-model="criterioOrdenacao"
              mandatory
              density="compact"
              variant="outlined"
              divided
              color="primary"
            >
              <v-btn value="id" size="small">
                <HashIcon :size="16" class="me-1" />
                ID
              </v-btn>
              <v-btn value="data" size="small">
                <CalendarIcon :size="16" class="me-1" />
                Data
              </v-btn>
              <v-btn value="tipo" size="small">
                <TagIcon :size="16" class="me-1" />
                Tipo
              </v-btn>
              <v-btn value="quantidade" size="small">
                <ListNumbersIcon :size="16" class="me-1" />
                Qtd
              </v-btn>
            </v-btn-toggle>

            <v-btn
              icon
              size="small"
              variant="text"
              @click="direcaoOrdenacao = direcaoOrdenacao === 'asc' ? 'desc' : 'asc'"
            >
              <SortAscendingIcon v-if="direcaoOrdenacao === 'asc'" :size="18" />
              <SortDescendingIcon v-else :size="18" />
            </v-btn>
          </div>

          <div class="text-body-2 mb-3 text-grey-darken-1">
            Selecione uma movimentação para rastrear seu histórico:
          </div>

          <v-list density="compact" class="entrada-list">
            <v-list-item
              v-for="mov in movimentacoesOrdenadas"
              :key="mov.id"
              :active="movimentacaoSelecionada === mov.id"
              @click="movimentacaoSelecionada = mov.id"
              border
              class="mb-2"
            >
              <template v-slot:prepend>
                <component :is="getIconComponent(mov.tipo_movimentacao)" :size="20" :color="getCorTipo(mov.tipo_movimentacao)" />
              </template>

              <v-list-item-title class="font-weight-bold">
                <v-chip :color="getCorTipo(mov.tipo_movimentacao)" size="x-small" class="mr-2">
                  {{ mov.tipo_movimentacao.toUpperCase() }}
                </v-chip>
                #{{ mov.id }}
                <v-chip v-if="mov.lote" size="x-small" class="ml-2" variant="outlined">{{ mov.lote }}</v-chip>
              </v-list-item-title>

              <v-list-item-subtitle>
                {{ mov.quantidade > 0 ? '+' : '' }}{{ mov.quantidade }} unidades | {{ formatarData(mov.data_hora) }}
              </v-list-item-subtitle>

              <v-list-item-subtitle class="text-caption d-flex align-center">
                <MapPinIcon :size="14" class="me-1" style="flex-shrink: 0;" />
                {{ mov.deposito_nome }} → {{ mov.rua_nome }} → <strong>{{ mov.predio_codigo }}</strong> → {{ mov.apartamento_codigo }}
              </v-list-item-subtitle>

              <v-list-item-subtitle class="text-caption d-flex align-center">
                <UserIcon :size="14" class="me-1" />
                {{ mov.usuario_nome }}
              </v-list-item-subtitle>
            </v-list-item>
          </v-list>

          <v-btn
            block
            color="primary"
            class="mt-3"
            :disabled="!movimentacaoSelecionada"
            :loading="carregandoCadeia"
            @click="handleCarregarRastreamento"
          >
            Carregar Histórico
          </v-btn>
        </div>
      </v-card-text>
    </v-card>
  </v-navigation-drawer>
</template>

<style scoped>
.entrada-list {
  max-height: calc(100vh - 400px);
  overflow-y: auto;
}

.gap-2 {
  gap: 8px;
}
</style>
