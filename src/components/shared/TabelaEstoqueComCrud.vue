<script setup lang="ts">
import { ref, computed } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import DialogEntrada from '@/views/estoque/components/DialogEntrada.vue'
import DialogSaida from '@/views/estoque/components/DialogSaida.vue'
import DialogTransferenciaEstoque from '@/views/estoque/components/DialogTransferenciaEstoque.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'
import { ArrowDownIcon, ArrowsExchangeIcon, PlusIcon, EyeIcon } from 'vue-tabler-icons'

// Props
interface Props {
  estoque: any[]
  carregando?: boolean
  mostrarBotaoNovaEntrada?: boolean
  contexto?: 'geral' | 'apartamento' | 'predio'
}

const props = withDefaults(defineProps<Props>(), {
  carregando: false,
  mostrarBotaoNovaEntrada: true,
  contexto: 'geral'
})

// Emits
const emit = defineEmits<{
  (e: 'atualizar'): void
}>()

const router = useRouter()

const mensagemToast = ref('')
const busca = ref('')

// Controle de expansão
const expandedItems = ref<any[]>([])
const estoqueDetalhado = ref<Record<string, any>>({})
const carregandoDetalhado = ref<Record<string, boolean>>({})

const headers = [
  { title: 'Produto', value: 'produto_nome' },
  { title: 'Código', value: 'produto_codigo' },
  { title: 'Apartamento', value: 'apartamento_nome' },
  { title: 'Depósito', value: 'deposito_nome' },
  { title: 'Quantidade', value: 'quantidade_atual' },
  { title: 'Última Movimentação', value: 'ultima_movimentacao' },
  { title: 'Ações', value: 'acoes', sortable: false }
]

const headersDetalhado = [
  { title: 'Data Entrada', value: 'data_hora', width: '150px' },
  { title: 'Qtd Original', value: 'quantidade_original', width: '120px' },
  { title: 'Consumido', value: 'saldo_consumido', width: '100px' },
  { title: 'Disponível', value: 'saldo_disponivel', width: '100px' },
  { title: 'Lote', value: 'lote', width: '120px' },
  { title: 'Validade', value: 'data_validade', width: '120px' },
  { title: 'Usuário', value: 'usuario_nome', width: '150px' },
  { title: 'Ações', value: 'acoes', sortable: false, width: '120px' }
]

// Adicionar ID composto para controle de expansão
const estoqueComId = computed(() => {
  return props.estoque.map((item: any) => ({
    ...item,
    id_composto: `${item.produto_id}_${item.apartamento_id}`
  }))
})

// Buscar estoque detalhado (movimentações de entrada)
const buscarEstoqueDetalhado = async (item: any) => {
  const chave = item.id_composto

  // Se já carregou, não buscar novamente
  if (estoqueDetalhado.value[chave]) {
    return
  }

  carregandoDetalhado.value[chave] = true

  try {
    const response = await axios.get('http://localhost:3000/api/movimentacoes/estoque-detalhado', {
      params: {
        produto_id: item.produto_id,
        apartamento_id: item.apartamento_id
      },
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    estoqueDetalhado.value[chave] = response.data
  } catch (e) {
    estoqueDetalhado.value[chave] = { entradas_ativas: [] }
  } finally {
    carregandoDetalhado.value[chave] = false
  }
}

// Evento de expansão de linha
const onExpandRow = async (expandedList: any[]) => {
  if (expandedList.length > 0) {
    const lastExpandedId = expandedList[expandedList.length - 1]
    const item = estoqueComId.value.find((i: any) => i.id_composto === lastExpandedId)
    if (item) {
      await buscarEstoqueDetalhado(item)
    }
  }
}

// Dialog de Entrada
const dialogEntrada = ref(false)
const abrirDialogEntrada = () => dialogEntrada.value = true
const fecharDialogEntrada = () => dialogEntrada.value = false
const entradaRealizada = async () => {
  // Limpar cache de estoque detalhado para forçar reload
  estoqueDetalhado.value = {}
  mensagemToast.value = 'Entrada realizada com sucesso!'
  emit('atualizar')
}

// Dialog de Saída
const dialogSaida = ref(false)
const itemSelecionado = ref<any>(null)
const origemSelecionada = ref<any>(null)

// Saída FIFO automático (botão na linha principal)
const abrirDialogSaida = (item: any) => {
  itemSelecionado.value = item
  origemSelecionada.value = null
  dialogSaida.value = true
}

// Saída manual (botão na subtabela)
const abrirDialogSaidaManual = (itemEstoque: any, movimentacao: any) => {
  itemSelecionado.value = itemEstoque
  origemSelecionada.value = movimentacao
  dialogSaida.value = true
}

const fecharDialogSaida = () => {
  dialogSaida.value = false
  itemSelecionado.value = null
  origemSelecionada.value = null
}

const saidaRealizada = async () => {
  // Limpar cache de estoque detalhado para forçar reload
  estoqueDetalhado.value = {}
  mensagemToast.value = 'Saída realizada com sucesso!'
  emit('atualizar')
}

// Dialog de Transferência
const dialogTransferencia = ref(false)

// Transferência FIFO automático (botão na linha principal)
const abrirDialogTransferencia = (item: any) => {
  itemSelecionado.value = item
  origemSelecionada.value = null
  dialogTransferencia.value = true
}

// Transferência manual (botão na subtabela)
const abrirDialogTransferenciaManual = (itemEstoque: any, movimentacao: any) => {
  itemSelecionado.value = itemEstoque
  origemSelecionada.value = movimentacao
  dialogTransferencia.value = true
}

const fecharDialogTransferencia = () => {
  dialogTransferencia.value = false
  itemSelecionado.value = null
  origemSelecionada.value = null
}

const transferenciaRealizada = async () => {
  // Limpar cache de estoque detalhado para forçar reload
  estoqueDetalhado.value = {}
  mensagemToast.value = 'Transferência realizada com sucesso!'
  emit('atualizar')
}

// Navegar para visualização com rastreamento
const rastrearMovimentacaoEstoque = async (movimentacao: any, apartamentoId: number) => {
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    if (!apartamentoId) {
      mensagemToast.value = 'Erro: Apartamento não encontrado'
      return
    }

    // Buscar dados do apartamento para obter o deposito_id
    const responseApartamento = await axios.get(`http://localhost:3000/api/apartamentos/${apartamentoId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const apartamento = responseApartamento.data

    // Buscar andar para obter prédio
    const responseAndar = await axios.get(`http://localhost:3000/api/andares/${apartamento.andar_id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const andar = responseAndar.data

    // Buscar prédio para obter rua
    const responsePredio = await axios.get(`http://localhost:3000/api/predios/${andar.predio_id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const predio = responsePredio.data

    // Buscar rua para obter depósito
    const responseRua = await axios.get(`http://localhost:3000/api/ruas/${predio.rua_id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const rua = responseRua.data
    const depositoId = rua.deposito_id

    if (!depositoId) {
      mensagemToast.value = 'Erro: Depósito não encontrado'
      return
    }

    // Navegar para a tela de visualização do depósito com parâmetros de rastreamento
    router.push({
      name: 'VisualizacaoDeposito',
      params: { id: depositoId.toString() },
      query: {
        rastreamento: 'true',
        movimentacaoId: movimentacao.movimentacao_id.toString()
      }
    })
  } catch (e) {
    mensagemToast.value = 'Erro ao buscar detalhes para rastreamento'
  }
}
</script>

<template>
  <div>
    <v-data-table
      :headers="headers"
      :items="estoqueComId"
      :search="busca"
      v-model:expanded="expandedItems"
      show-expand
      item-value="id_composto"
      class="elevation-1 rounded"
      :loading="carregando"
      @update:expanded="onExpandRow"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            Estoque {{ contexto === 'apartamento' ? 'do Apartamento' : contexto === 'predio' ? 'do Prédio' : 'Atual' }}
          </v-toolbar-title>

          <v-spacer />

          <v-text-field
            v-model="busca"
            label="Buscar no estoque"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px"
          />

          <v-btn
            v-if="mostrarBotaoNovaEntrada"
            color="primary"
            rounded="lg"
            variant="flat"
            @click="abrirDialogEntrada"
          >
            <PlusIcon size="20" /> Nova Entrada
          </v-btn>
        </v-toolbar>
      </template>

      <template #item.quantidade_atual="{ item }">
        <v-chip :color="item.quantidade_atual > 0 ? 'success' : 'error'" size="small">
          {{ item.quantidade_atual }}
        </v-chip>
      </template>

      <template #item.ultima_movimentacao="{ item }">
        {{ formatarData(item.ultima_movimentacao) }}
      </template>

      <template #item.acoes="{ item }">
        <v-btn variant="text" size="small" color="error" @click="abrirDialogSaida(item)" title="Saída (FIFO Automático)">
          <ArrowDownIcon size="20" />
        </v-btn>
        <v-btn variant="text" size="small" color="info" @click="abrirDialogTransferencia(item)" title="Transferir (FIFO Automático)">
          <ArrowsExchangeIcon size="20" />
        </v-btn>
      </template>

      <!-- Linha expandida com subtabela de movimentações -->
      <template #expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length" class="pa-0">
            <div class="pa-3">
              <v-card elevation="2" class="mx-auto rounded-lg overflow-hidden subtabela-estoque" style="max-width: 98%;">
                  <v-data-table
                    :headers="headersDetalhado"
                    :items="estoqueDetalhado[item.id_composto]?.entradas_ativas || []"
                    :loading="carregandoDetalhado[item.id_composto]"
                    density="compact"
                    hide-default-footer
                    :items-per-page="-1"
                    class="elevation-0 rounded-0"
                  >
              <template #item.data_hora="{ item: mov }">
                <div class="d-flex align-center">
                  {{ formatarData((mov as any).data_hora) }}
                  <v-chip v-if="(mov as any).movimentacao_id === estoqueDetalhado[item.id_composto]?.entradas_ativas[0]?.movimentacao_id"
                    size="x-small"
                    color="primary"
                    class="ml-2"
                  >
                    FIFO
                  </v-chip>
                </div>
              </template>

              <template #item.quantidade_original="{ item: mov }">
                <v-chip size="small" color="blue-grey">{{ (mov as any).quantidade_original }}</v-chip>
              </template>

              <template #item.saldo_consumido="{ item: mov }">
                <v-chip size="small" color="orange">{{ (mov as any).saldo_consumido }}</v-chip>
              </template>

              <template #item.saldo_disponivel="{ item: mov }">
                <v-chip size="small" :color="(mov as any).saldo_disponivel > 0 ? 'success' : 'error'">
                  {{ (mov as any).saldo_disponivel }}
                </v-chip>
              </template>

              <template #item.lote="{ item: mov }">
                <span class="text-body-2">{{ (mov as any).lote || '-' }}</span>
              </template>

              <template #item.data_validade="{ item: mov }">
                <span class="text-body-2">{{ (mov as any).data_validade ? formatarData((mov as any).data_validade) : '-' }}</span>
              </template>

              <template #item.usuario_nome="{ item: mov }">
                <span class="text-body-2">{{ (mov as any).usuario_nome }}</span>
              </template>

              <template #item.acoes="{ item: mov }">
                <v-btn
                  variant="text"
                  size="x-small"
                  color="primary"
                  @click="rastrearMovimentacaoEstoque(mov as any, item.apartamento_id)"
                  title="Rastrear Movimentação"
                  class="mr-1"
                >
                  <EyeIcon size="16" />
                </v-btn>
                <v-btn
                  variant="text"
                  size="x-small"
                  color="error"
                  @click="abrirDialogSaidaManual(item, mov as any)"
                  title="Saída desta entrada específica"
                  :disabled="(mov as any).saldo_disponivel <= 0"
                >
                  <ArrowDownIcon size="16" />
                </v-btn>
                <v-btn
                  variant="text"
                  size="x-small"
                  color="info"
                  @click="abrirDialogTransferenciaManual(item, mov as any)"
                  title="Transferir desta entrada específica"
                  :disabled="(mov as any).saldo_disponivel <= 0"
                >
                  <ArrowsExchangeIcon size="16" />
                </v-btn>
              </template>

              <template #no-data>
                <v-alert type="info" variant="tonal" class="ma-2">
                  Nenhuma movimentação de entrada ativa encontrada
                </v-alert>
              </template>

              <template #loading>
                <v-skeleton-loader type="table-row@3" />
              </template>
            </v-data-table>
              </v-card>
            </div>
          </td>
        </tr>
      </template>

      <template #no-data>
        <v-alert type="info" variant="tonal" class="ma-4">
          Nenhum produto em estoque encontrado
        </v-alert>
      </template>
    </v-data-table>

    <DialogEntrada :open="dialogEntrada" :onClose="fecharDialogEntrada" :onCreated="entradaRealizada" />
    <DialogSaida
      :open="dialogSaida"
      :item="itemSelecionado"
      :origem-movimentacao="origemSelecionada"
      :onClose="fecharDialogSaida"
      :onCreated="saidaRealizada"
    />
    <DialogTransferenciaEstoque
      :open="dialogTransferencia"
      :item="itemSelecionado"
      :origem-movimentacao="origemSelecionada"
      :onClose="fecharDialogTransferencia"
      :onCreated="transferenciaRealizada"
    />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>

<style scoped>
.subtabela-estoque :deep(thead) {
  background-color: #f5f5f5;
}

.subtabela-estoque :deep(thead th) {
  background-color: #f5f5f5 !important;
  font-weight: 600;
}
</style>
