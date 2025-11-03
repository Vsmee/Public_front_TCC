<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import axios from 'axios'
import type { MovimentacaoRastreamento, CadeiaRastreamento, EntradaDisponivel } from '@/types/rastreamento'

const props = defineProps<{
  movimentacaoInicial?: number // ID da movimentação para carregar automaticamente
}>()

const emit = defineEmits<{
  movimentacaoSelecionada: [movimentacao: MovimentacaoRastreamento, indice: number]
  fechar: []
  cadeiaCarregada: [cadeia: MovimentacaoRastreamento[]]
}>()

// Estados
const produtos = ref<{ id: number, nome: string, codigo: string }[]>([])
const produtoSelecionado = ref<number | null>(null)
const movimentacoesDisponiveis = ref<any[]>([])
const movimentacaoSelecionada = ref<number | null>(null)
const cadeiaRastreamento = ref<MovimentacaoRastreamento[]>([])
const indiceAtual = ref(0)

const carregandoProdutos = ref(false)
const carregandoMovimentacoes = ref(false)
const carregandoCadeia = ref(false)
const erro = ref<string | null>(null)

// Ordenação
const criterioOrdenacao = ref<'id' | 'data' | 'tipo' | 'quantidade'>('data')
const direcaoOrdenacao = ref<'asc' | 'desc'>('desc')

// Computed
const modoVisualizacao = computed(() => {
  if (cadeiaRastreamento.value.length > 0) return 'navegacao'
  if (movimentacoesDisponiveis.value.length > 0) return 'selecao-movimentacao'
  if (produtoSelecionado.value) return 'carregando-movimentacoes'
  return 'selecao-produto'
})

const movimentacaoAtual = computed(() => {
  if (cadeiaRastreamento.value.length === 0) return null
  return cadeiaRastreamento.value[indiceAtual.value]
})

const podeAvancar = computed(() => indiceAtual.value < cadeiaRastreamento.value.length - 1)
const podeVoltar = computed(() => indiceAtual.value > 0)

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

// Buscar produtos disponíveis
const buscarProdutos = async () => {
  try {
    carregandoProdutos.value = true
    erro.value = null

    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const response = await axios.get('http://localhost:3000/api/produtos', {
      headers: { Authorization: `Bearer ${token}` }
    })

    produtos.value = response.data
  } catch (error: any) {
    erro.value = 'Erro ao carregar produtos'
  } finally {
    carregandoProdutos.value = false
  }
}

// Buscar todas as movimentações disponíveis do produto selecionado
const buscarMovimentacoes = async () => {
  if (!produtoSelecionado.value) return

  try {
    carregandoMovimentacoes.value = true
    erro.value = null
    movimentacoesDisponiveis.value = []
    movimentacaoSelecionada.value = null

    const token = JSON.parse(localStorage.getItem('user') || '{}').token
    const response = await axios.get(
      `http://localhost:3000/api/movimentacoes?produto_id=${produtoSelecionado.value}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    movimentacoesDisponiveis.value = response.data.map((mov: any) => ({
      id: mov.id,
      produto_id: mov.produto_id,
      produto_nome: mov.produto_nome,
      produto_codigo: mov.produto_codigo,
      tipo_movimentacao: mov.tipo_movimentacao,
      lote: mov.lote,
      quantidade: mov.quantidade,
      data_hora: mov.data_hora,
      apartamento_nome: mov.apartamento_nome,
      apartamento_codigo: mov.apartamento_codigo,
      predio_nome: mov.predio_nome,
      predio_codigo: mov.predio_codigo,
      rua_nome: mov.rua_nome,
      deposito_nome: mov.deposito_nome,
      usuario_nome: mov.usuario_nome
    }))

    if (movimentacoesDisponiveis.value.length === 0) {
      erro.value = 'Nenhuma movimentação encontrada para este produto'
    }
  } catch (error: any) {
    erro.value = 'Erro ao carregar movimentações do produto'
  } finally {
    carregandoMovimentacoes.value = false
  }
}

// Carregar cadeia de rastreamento da movimentação selecionada
const carregarRastreamento = async () => {
  if (!movimentacaoSelecionada.value) return

  try {
    carregandoCadeia.value = true
    erro.value = null

    const token = JSON.parse(localStorage.getItem('user') || '{}').token


    // Chamar endpoint /rastrear que retorna histórico ANTES da movimentação selecionada
    const response = await axios.get(
      `http://localhost:3000/api/movimentacoes/${movimentacaoSelecionada.value}/rastrear`,
      { headers: { Authorization: `Bearer ${token}` } }
    )


    const cadeia: CadeiaRastreamento = response.data
    cadeiaRastreamento.value = cadeia.cadeia_completa || []

    // Ordenar por nível (do maior para o menor = da raiz até a movimentação selecionada)
    cadeiaRastreamento.value.sort((a, b) => b.nivel - a.nivel)

    indiceAtual.value = 0

    if (cadeiaRastreamento.value.length === 0) {
      erro.value = 'Nenhuma movimentação encontrada no histórico'
      return
    }

    // Emitir cadeia carregada e primeira movimentação
    emit('cadeiaCarregada', cadeiaRastreamento.value)
    emit('movimentacaoSelecionada', cadeiaRastreamento.value[0], 0)


  } catch (error: any) {
    erro.value = `Erro ao carregar rastreamento: ${error.response?.data?.erro || error.message || 'Erro desconhecido'}`
  } finally {
    carregandoCadeia.value = false
  }
}

// Navegação
const avancar = () => {

  if (podeAvancar.value) {
    indiceAtual.value++
    emit('movimentacaoSelecionada', movimentacaoAtual.value!, indiceAtual.value)
  } else {
  }
}

const voltar = () => {

  if (podeVoltar.value) {
    indiceAtual.value--
    emit('movimentacaoSelecionada', movimentacaoAtual.value!, indiceAtual.value)
  } else {
  }
}

// Reiniciar processo
const reiniciar = () => {
  produtoSelecionado.value = null
  movimentacoesDisponiveis.value = []
  movimentacaoSelecionada.value = null
  cadeiaRastreamento.value = []
  indiceAtual.value = 0
  erro.value = null
}

// Formatar data
const formatarData = (data: string) => {
  if (!data) return '-'
  const d = new Date(data)
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Cor do chip por tipo
const getCorTipo = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return 'success'
    case 'transferencia': return 'info'
    case 'saida': return 'error'
    case 'ajuste': return 'warning'
    default: return 'default'
  }
}

// Ícone por tipo
const getIconeTipo = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return 'mdi-arrow-down'
    case 'transferencia': return 'mdi-swap-horizontal'
    case 'saida': return 'mdi-arrow-up'
    case 'ajuste': return 'mdi-cog'
    default: return 'mdi-help'
  }
}

// Watch para buscar movimentações quando produto for selecionado
watch(produtoSelecionado, (newValue) => {
  if (newValue) {
    buscarMovimentacoes()
  }
})

// Carregar rastreamento automático se movimentacaoInicial foi fornecida
const carregarRastreamentoAutomatico = async () => {
  if (!props.movimentacaoInicial) return

  try {
    // Definir a movimentação selecionada
    movimentacaoSelecionada.value = props.movimentacaoInicial

    // Carregar o rastreamento diretamente
    await carregarRastreamento()
  } catch (error) {
  }
}

// Inicializar
onMounted(async () => {
  await buscarProdutos()

  // Se recebeu movimentacaoInicial, carregar automaticamente
  if (props.movimentacaoInicial) {
    await carregarRastreamentoAutomatico()
  }
})
</script>

<template>
  <v-card class="timeline-historico" elevation="3">
    <v-card-title class="bg-primary">
      <v-icon class="me-2">mdi-history</v-icon>
      Rastreamento de Produto
      <v-spacer />
      <v-btn icon size="small" variant="text" @click="emit('fechar')">
        <v-icon>mdi-close</v-icon>
      </v-btn>
    </v-card-title>

    <v-card-text class="pa-4">
      <!-- Erro -->
      <v-alert v-if="erro" type="error" variant="tonal" density="compact" class="mb-4">
        {{ erro }}
      </v-alert>

      <!-- Modo: Seleção de Produto -->
      <div v-if="modoVisualizacao === 'selecao-produto'">
        <v-autocomplete
          v-model="produtoSelecionado"
          :items="produtos"
          item-title="nome"
          item-value="id"
          label="Selecione um produto"
          prepend-inner-icon="mdi-package-variant"
          :loading="carregandoProdutos"
          clearable
          variant="outlined"
          density="comfortable"
        >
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
          <v-btn size="small" variant="text" prepend-icon="mdi-arrow-left" @click="reiniciar">
            Voltar
          </v-btn>
          <v-spacer />
          <v-chip color="primary" size="small">
            {{ movimentacoesDisponiveis.length }} movimentação(ões) encontrada(s)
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
              <v-icon start>mdi-identifier</v-icon>
              ID
            </v-btn>
            <v-btn value="data" size="small">
              <v-icon start>mdi-calendar</v-icon>
              Data
            </v-btn>
            <v-btn value="tipo" size="small">
              <v-icon start>mdi-tag</v-icon>
              Tipo
            </v-btn>
            <v-btn value="quantidade" size="small">
              <v-icon start>mdi-counter</v-icon>
              Qtd
            </v-btn>
          </v-btn-toggle>

          <v-btn
            :icon="direcaoOrdenacao === 'asc' ? 'mdi-sort-ascending' : 'mdi-sort-descending'"
            size="small"
            variant="text"
            @click="direcaoOrdenacao = direcaoOrdenacao === 'asc' ? 'desc' : 'asc'"
          >
          </v-btn>
        </div>

        <div class="text-subtitle-2 mb-2">Selecione uma movimentação para rastrear seu histórico:</div>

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
              <v-icon :color="getCorTipo(mov.tipo_movimentacao)">
                {{ getIconeTipo(mov.tipo_movimentacao) }}
              </v-icon>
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

            <v-list-item-subtitle class="text-caption">
              📍 {{ mov.deposito_nome }} → {{ mov.rua_nome }} → <strong>{{ mov.predio_codigo }}</strong> → {{ mov.apartamento_codigo }}
            </v-list-item-subtitle>

            <v-list-item-subtitle class="text-caption">
              👤 {{ mov.usuario_nome }}
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>

        <v-btn
          block
          color="primary"
          class="mt-3"
          :disabled="!movimentacaoSelecionada"
          :loading="carregandoCadeia"
          @click="carregarRastreamento"
        >
          Carregar Histórico
        </v-btn>
      </div>

      <!-- Modo: Navegação da Cadeia -->
      <div v-else-if="modoVisualizacao === 'navegacao'">
        <!-- Contador e Reiniciar -->
        <div class="d-flex align-center mb-3">
          <v-chip color="primary" size="small">
            {{ indiceAtual + 1 }} / {{ cadeiaRastreamento.length }}
          </v-chip>

          <v-chip v-if="!podeVoltar && !podeAvancar" color="warning" size="x-small" class="ml-2">
            Apenas 1 item
          </v-chip>
          <v-chip v-else-if="!podeVoltar" color="info" size="x-small" class="ml-2">
            Primeiro item
          </v-chip>
          <v-chip v-else-if="!podeAvancar" color="info" size="x-small" class="ml-2">
            Último item
          </v-chip>

          <v-spacer />

          <v-btn
            size="small"
            variant="text"
            prepend-icon="mdi-restart"
            @click="reiniciar"
          >
            Novo Rastreamento
          </v-btn>
        </div>

        <!-- Card com Setas Laterais -->
        <div class="d-flex align-center gap-3">
          <!-- Seta Esquerda (Voltar) -->
          <v-btn
            icon
            size="x-large"
            variant="tonal"
            color="primary"
            :disabled="!podeVoltar"
            @click="voltar"
          >
            <v-icon size="large">mdi-chevron-left</v-icon>
          </v-btn>

          <!-- Card da Movimentação Atual (clicável para avançar) -->
          <v-card
            v-if="movimentacaoAtual"
            variant="outlined"
            :color="getCorTipo(movimentacaoAtual.tipo_movimentacao)"
            class="flex-grow-1 card-navegacao"
            :class="{ 'cursor-pointer': podeAvancar }"
            @click="podeAvancar ? avancar() : null"
          >
            <v-card-text>
              <!-- Tipo -->
              <div class="d-flex align-center mb-3">
                <v-chip
                  :color="getCorTipo(movimentacaoAtual.tipo_movimentacao)"
                  :prepend-icon="getIconeTipo(movimentacaoAtual.tipo_movimentacao)"
                  size="small"
                >
                  {{ movimentacaoAtual.tipo_movimentacao.toUpperCase() }}
                </v-chip>
                <v-spacer />
                <span class="text-caption">{{ formatarData(movimentacaoAtual.data_hora) }}</span>
              </div>

              <!-- Lote -->
              <div v-if="movimentacaoAtual.lote" class="mb-2">
                <v-chip size="small" variant="outlined">
                  <v-icon start size="small">mdi-barcode</v-icon>
                  {{ movimentacaoAtual.lote }}
                </v-chip>
              </div>

              <!-- Produto -->
              <div class="mb-2">
                <div class="text-caption text-grey mb-1">Produto:</div>
                <div class="text-body-2 font-weight-bold">
                  <v-icon size="small" class="me-1">mdi-package-variant</v-icon>
                  {{ movimentacaoAtual.produto_codigo }} - {{ movimentacaoAtual.produto_nome }}
                </div>
              </div>

              <!-- Localização -->
              <div class="mb-2">
                <div class="text-caption text-grey mb-1">Localização:</div>
                <div class="text-body-2">
                  <v-icon size="small" class="me-1">mdi-map-marker</v-icon>
                  {{ movimentacaoAtual.deposito_nome }} →
                  {{ movimentacaoAtual.rua_nome }} →
                  <strong>{{ movimentacaoAtual.predio_codigo }}</strong> ({{ movimentacaoAtual.predio_nome }}) →
                  Andar {{ movimentacaoAtual.andar_numero }} →
                  <strong>{{ movimentacaoAtual.apartamento_codigo }}</strong>
                </div>
              </div>

              <!-- Quantidade -->
              <div class="mb-2">
                <div class="text-caption text-grey mb-1">Quantidade:</div>
                <div class="text-h6" :class="movimentacaoAtual.quantidade > 0 ? 'text-success' : 'text-error'">
                  {{ movimentacaoAtual.quantidade > 0 ? '+' : '' }}{{ movimentacaoAtual.quantidade }} unidades
                </div>
              </div>

              <!-- Observação -->
              <div v-if="movimentacaoAtual.observacao" class="mb-2">
                <div class="text-caption text-grey mb-1">Observação:</div>
                <div class="text-body-2">{{ movimentacaoAtual.observacao }}</div>
              </div>

              <!-- Usuário -->
              <div class="text-caption text-grey">
                <v-icon size="small" class="me-1">mdi-account</v-icon>
                {{ movimentacaoAtual.usuario_nome }}
              </div>
            </v-card-text>
          </v-card>

          <!-- Seta Direita (Avançar) -->
          <v-btn
            icon
            size="x-large"
            variant="tonal"
            color="primary"
            :disabled="!podeAvancar"
            @click="avancar"
          >
            <v-icon size="large">mdi-chevron-right</v-icon>
          </v-btn>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.timeline-historico {
  max-width: 800px;
  margin: 0 auto 16px;
}

.entrada-list {
  max-height: 400px;
  overflow-y: auto;
}

.card-navegacao {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.cursor-pointer {
  cursor: pointer;
}

.cursor-pointer:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.gap-3 {
  gap: 12px;
}
</style>
