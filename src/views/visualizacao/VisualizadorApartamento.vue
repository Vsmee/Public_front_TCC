<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import NavigationBreadcrumb from './components/NavigationBreadcrumb.vue'
import { useNavegacaoStore } from './stores/navegacaoStore'

// Rota e parâmetros
const route = useRoute()
const depositoId = route.params.depositoId
const apartamentoId = route.params.apartamentoId

// Store de navegação
const navegacaoStore = useNavegacaoStore()

// Estados locais
const carregando = ref(true)
const erro = ref<string | null>(null)
const apartamentoData = ref<any>(null)
const estoqueProdutos = ref<any[]>([])
const movimentacoes = ref<any[]>([])

// Carregar dados do apartamento
const carregarDadosApartamento = async () => {
  try {
    carregando.value = true
    erro.value = null

    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    // Buscar dados do apartamento
    const apartamentoRes = await axios.get(
      `http://localhost:3000/api/apartamentos/${apartamentoId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    apartamentoData.value = {
      id: apartamentoRes.data.id,
      nome: apartamentoRes.data.nome,
      codigo: apartamentoRes.data.codigo,
      nome_andar: apartamentoRes.data.nome_andar
    }

    // Buscar estoque do apartamento
    const estoqueRes = await axios.get(
      `http://localhost:3000/api/estoque/apartamento/${apartamentoId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    estoqueProdutos.value = estoqueRes.data

    // Buscar movimentações do apartamento
    const movimentacoesRes = await axios.get(
      `http://localhost:3000/api/movimentacoes?apartamento_id=${apartamentoId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    movimentacoes.value = movimentacoesRes.data

    // Atualizar navegação
    navegacaoStore.navegarParaApartamento(apartamentoId as string, apartamentoData.value.nome)

  } catch (error: any) {
    if (error.response?.status === 404) {
      erro.value = 'Apartamento não encontrado'
    } else {
      erro.value = 'Erro ao carregar dados do apartamento'
    }
  } finally {
    carregando.value = false
  }
}

// Função para formatar data
const formatarData = (data: string | Date) => {
  if (!data) return '-'
  const d = typeof data === 'string' ? new Date(data) : data
  return d.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// Calcular quantidade total
const quantidadeTotal = () => {
  return estoqueProdutos.value.reduce((sum, p) => sum + (p.quantidade_atual || 0), 0)
}

// Formatar tipo de movimentação
const getTipoMovimentacaoColor = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return 'success'
    case 'saida': return 'error'
    case 'transferencia': return 'info'
    case 'ajuste': return 'warning'
    default: return 'default'
  }
}

const getTipoMovimentacaoIcon = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return 'mdi-arrow-down'
    case 'saida': return 'mdi-arrow-up'
    case 'transferencia': return 'mdi-swap-horizontal'
    case 'ajuste': return 'mdi-cog'
    default: return 'mdi-help'
  }
}

// Inicializar quando componente for montado
onMounted(() => {
  carregarDadosApartamento()
})
</script>

<template>
  <div class="visualizador-apartamento">
    <!-- Breadcrumb de Navegação -->
    <NavigationBreadcrumb />

    <!-- Loading -->
    <v-container v-if="carregando" class="text-center py-12">
      <v-progress-circular
        indeterminate
        size="64"
        color="primary"
      />
      <p class="mt-4 text-h6">Carregando dados do apartamento...</p>
    </v-container>

    <!-- Erro -->
    <v-container v-else-if="erro" class="text-center py-12">
      <v-alert type="error" class="mb-4">
        {{ erro }}
      </v-alert>
      <v-btn
        color="primary"
        variant="outlined"
        @click="carregarDadosApartamento"
      >
        Tentar Novamente
      </v-btn>
    </v-container>

    <!-- Conteúdo do Apartamento -->
    <div v-else-if="apartamentoData">
      <!-- Header do Apartamento -->
      <v-card flat color="primary" dark class="mb-4">
        <v-card-text>
          <div class="d-flex align-center">
            <v-icon size="large" class="me-3">mdi-home</v-icon>
            <div>
              <h2 class="text-h4">{{ apartamentoData.nome }}</h2>
              <p class="text-body-1 mb-0">
                Código: {{ apartamentoData.codigo }} •
                Andar: {{ apartamentoData.nome_andar }}
              </p>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <v-row>
        <!-- Produtos no Apartamento -->
        <v-col cols="12" md="8">
          <v-card class="mb-4">
            <v-card-title>
              <v-icon class="me-2">mdi-package-variant</v-icon>
              Produtos Armazenados ({{ estoqueProdutos.length }})
            </v-card-title>
            <v-card-text>
              <v-alert v-if="estoqueProdutos.length === 0" type="info" variant="outlined">
                Nenhum produto armazenado neste apartamento
              </v-alert>
              <v-data-table
                v-else
                :headers="[
                  { title: 'Produto', key: 'produto_nome' },
                  { title: 'Código', key: 'produto_codigo' },
                  { title: 'Quantidade', key: 'quantidade_atual' },
                  { title: 'Última Movimentação', key: 'ultima_movimentacao' }
                ]"
                :items="estoqueProdutos"
                density="comfortable"
                items-per-page="10"
              >
                <template v-slot:item.quantidade_atual="{ item }">
                  <v-chip color="success" size="small">
                    {{ item.quantidade_atual }}
                  </v-chip>
                </template>

                <template v-slot:item.ultima_movimentacao="{ item }">
                  {{ formatarData(item.ultima_movimentacao) }}
                </template>
              </v-data-table>
            </v-card-text>
          </v-card>

          <!-- Histórico de Movimentações -->
          <v-card>
            <v-card-title>
              <v-icon class="me-2">mdi-history</v-icon>
              Histórico de Movimentações ({{ movimentacoes.length }})
            </v-card-title>
            <v-card-text>
              <v-alert v-if="movimentacoes.length === 0" type="info" variant="outlined">
                Nenhuma movimentação registrada para este apartamento
              </v-alert>
              <v-timeline v-else density="compact">
                <v-timeline-item
                  v-for="movimento in movimentacoes.slice(0, 10)"
                  :key="movimento.id"
                  :dot-color="getTipoMovimentacaoColor(movimento.tipo_movimentacao)"
                  size="small"
                >
                  <template v-slot:icon>
                    <v-icon size="small">
                      {{ getTipoMovimentacaoIcon(movimento.tipo_movimentacao) }}
                    </v-icon>
                  </template>

                  <v-card variant="outlined">
                    <v-card-text class="pb-2">
                      <div class="d-flex justify-space-between align-center mb-1">
                        <v-chip :color="getTipoMovimentacaoColor(movimento.tipo_movimentacao)" size="small">
                          {{ movimento.tipo_movimentacao }}
                        </v-chip>
                        <small class="text-grey">{{ formatarData(movimento.data_hora) }}</small>
                      </div>
                      <div class="mb-1">
                        <strong>Produto:</strong> {{ movimento.produto_nome }}
                      </div>
                      <div class="mb-1">
                        <strong>Quantidade:</strong>
                        <span :class="movimento.quantidade > 0 ? 'text-success' : 'text-error'">
                          {{ movimento.quantidade > 0 ? '+' : '' }}{{ movimento.quantidade }}
                        </span>
                      </div>
                      <div>
                        <strong>Usuário:</strong> {{ movimento.usuario_nome }}
                      </div>
                      <div v-if="movimento.observacao" class="mt-1 text-caption">
                        {{ movimento.observacao }}
                      </div>
                    </v-card-text>
                  </v-card>
                </v-timeline-item>
              </v-timeline>
              <v-btn
                v-if="movimentacoes.length > 10"
                variant="text"
                block
                class="mt-2"
                @click="$router.push(`/main/movimentacoes?apartamento_id=${apartamentoId}`)"
              >
                Ver todas as {{ movimentacoes.length }} movimentações
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>

        <!-- Painel de Resumo -->
        <v-col cols="12" md="4">
          <v-card class="mb-4">
            <v-card-title>
              <v-icon class="me-2">mdi-information</v-icon>
              Resumo do Estoque
            </v-card-title>
            <v-card-text>
              <div class="mb-3">
                <div class="d-flex justify-space-between mb-2">
                  <span>Total de Produtos:</span>
                  <span class="font-weight-bold">{{ estoqueProdutos.length }}</span>
                </div>
                <div class="d-flex justify-space-between mb-2">
                  <span>Quantidade Total:</span>
                  <span class="font-weight-bold">{{ quantidadeTotal() }}</span>
                </div>
                <div class="d-flex justify-space-between">
                  <span>Movimentações:</span>
                  <span class="font-weight-bold">{{ movimentacoes.length }}</span>
                </div>
              </div>

              <v-divider class="my-3" />

              <div>
                <small class="text-grey">
                  Última atualização: {{ formatarData(new Date()) }}
                </small>
              </div>
            </v-card-text>
          </v-card>

          <!-- Ações Rápidas -->
          <v-card>
            <v-card-title>
              <v-icon class="me-2">mdi-lightning-bolt</v-icon>
              Ações Rápidas
            </v-card-title>
            <v-card-text>
              <v-btn
                color="primary"
                variant="outlined"
                block
                class="mb-3"
                @click="$router.push('/main/estoque')"
              >
                <v-icon class="me-2">mdi-package-variant</v-icon>
                Ver Estoque Geral
              </v-btn>

              <v-btn
                color="success"
                variant="outlined"
                block
                class="mb-3"
                @click="$router.push('/main/movimentacoes')"
              >
                <v-icon class="me-2">mdi-swap-horizontal</v-icon>
                Nova Movimentação
              </v-btn>

              <v-btn
                color="info"
                variant="outlined"
                block
                @click="$router.push(`/main/movimentacoes?apartamento_id=${apartamentoId}`)"
              >
                <v-icon class="me-2">mdi-history</v-icon>
                Ver Histórico Completo
              </v-btn>
            </v-card-text>
          </v-card>
        </v-col>
      </v-row>
    </div>
  </div>
</template>

<style scoped>
.visualizador-apartamento {
  padding: 16px;
}
</style>
