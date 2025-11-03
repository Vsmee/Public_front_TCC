<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useRouter } from 'vue-router'
import DialogCancelarMovimentacao from './components/DialogCancelarMovimentacao.vue'
import BaseToast from '@/components/BaseToast.vue'
import { formatarData } from '@/utils/formatters'

const router = useRouter()

const movimentacoes = ref([])
const carregando = ref(true)
const erro = ref('')
const mensagemToast = ref('')
const busca = ref('')
const incluirCanceladas = ref(false)

onMounted(async () => {
  await buscarMovimentacoes()
})

const headers = [
  { title: '#', value: 'id', sortable: true },
  { title: 'Data/Hora', value: 'data_hora', sortable: true },
  { title: 'Produto', value: 'produto_nome', sortable: true },
  { title: 'Tipo', value: 'tipo_movimentacao', sortable: true },
  { title: 'Quantidade', value: 'quantidade', sortable: true },
  { title: 'Apartamento', value: 'apartamento_nome', sortable: true },
  { title: 'Usuário', value: 'usuario_nome', sortable: true },
  { title: 'Status', value: 'cancelada', sortable: true },
  { title: 'Ações', value: 'acoes', sortable: false }
]

const buscarMovimentacoes = async () => {
  carregando.value = true
  erro.value = ''
  try {
    const url = incluirCanceladas.value
      ? 'http://localhost:3000/api/movimentacoes?incluir_canceladas=true'
      : 'http://localhost:3000/api/movimentacoes'

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    movimentacoes.value = response.data
  } catch (e) {
    erro.value = 'Erro ao buscar movimentações.'
  } finally {
    carregando.value = false
  }
}

const dialogCancelar = ref(false)
const movimentacaoSelecionada = ref<any>(null)
const abrirDialogCancelar = (movimentacao: any) => {
  movimentacaoSelecionada.value = movimentacao
  dialogCancelar.value = true
}
const fecharDialogCancelar = () => {
  dialogCancelar.value = false
  movimentacaoSelecionada.value = null
}
const movimentacaoCancelada = async () => {
  await buscarMovimentacoes()
  mensagemToast.value = 'Movimentação cancelada com sucesso!'
}

const getTipoChipColor = (tipo: string) => {
  switch (tipo) {
    case 'entrada': return 'success'
    case 'saida': return 'error'
    case 'transferencia': return 'info'
    case 'ajuste': return 'warning'
    default: return 'default'
  }
}

// Atualizar lista quando alternar o filtro
const toggleIncluirCanceladas = async () => {
  await buscarMovimentacoes()
}

// Navegar para visualização com rastreamento
const rastrearMovimentacao = async (movimentacao: any) => {
  try {
    const token = JSON.parse(localStorage.getItem('user') || '{}').token

    // Buscar detalhes completos da movimentação
    const responseMovimentacao = await axios.get(`http://localhost:3000/api/movimentacoes/${movimentacao.id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })

    const movimentacaoCompleta = responseMovimentacao.data

    // Como deposito_id não vem direto, precisamos buscar através do apartamento
    const apartamentoId = movimentacaoCompleta.apartamento_id

    if (!apartamentoId) {
      mensagemToast.value = 'Erro: Apartamento não encontrado para esta movimentação'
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
      mensagemToast.value = 'Erro: Depósito não encontrado para esta movimentação'
      return
    }

    // Navegar para a tela de visualização do depósito com parâmetros de rastreamento
    router.push({
      name: 'VisualizacaoDeposito',
      params: { id: depositoId.toString() },
      query: {
        rastreamento: 'true',
        movimentacaoId: movimentacao.id.toString()
      }
    })
  } catch (e) {
    mensagemToast.value = 'Erro ao buscar detalhes da movimentação'
  }
}
</script>

<template>
  <div class="pa-6">
    <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
    <v-progress-circular v-if="carregando" indeterminate color="primary" />

    <v-data-table
      :headers="headers"
      :items="movimentacoes"
      :search="busca"
      class="elevation-1 rounded"
      item-value="id"
    >
      <template #top>
        <v-toolbar flat class="px-2">
          <v-toolbar-title class="d-flex align-center">
            Histórico de Movimentações
            <v-chip v-if="!incluirCanceladas" color="success" size="small" class="ml-2">
              {{ movimentacoes.length }} ativas
            </v-chip>
            <v-chip v-else color="info" size="small" class="ml-2">
              {{ movimentacoes.length }} total
            </v-chip>
          </v-toolbar-title>

          <v-spacer />

          <v-switch
            v-model="incluirCanceladas"
            @update:model-value="toggleIncluirCanceladas"
            color="error"
            density="compact"
            hide-details
            class="mr-4"
          >
            <template #label>
              <span class="text-caption">Mostrar canceladas</span>
            </template>
          </v-switch>

          <v-text-field
            v-model="busca"
            label="Buscar movimentação"
            density="compact"
            variant="outlined"
            hide-details
            class="mr-4"
            style="max-width: 300px"
          />
        </v-toolbar>
      </template>

      <template #item.data_hora="{ item }">
        {{ formatarData(item.data_hora) }}
      </template>

      <template #item.tipo_movimentacao="{ item }">
        <v-chip :color="getTipoChipColor(item.tipo_movimentacao)" size="small">
          {{ item.tipo_movimentacao }}
        </v-chip>
      </template>

      <template #item.quantidade="{ item }">
        <span :class="item.quantidade > 0 ? 'text-success' : 'text-error'">
          {{ item.quantidade > 0 ? '+' : '' }}{{ item.quantidade }}
        </span>
      </template>

      <template #item.cancelada="{ item }">
        <v-chip v-if="item.cancelada" color="error" size="small" variant="outlined">
          Cancelada
        </v-chip>
        <v-chip v-else color="success" size="small">
          Ativa
        </v-chip>
      </template>

      <template #item.acoes="{ item }">
        <v-btn
          variant="text"
          size="small"
          color="info"
          @click="rastrearMovimentacao(item)"
          title="Rastrear Movimentação"
          class="mr-1"
        >
          <EyeIcon size="20" />
        </v-btn>
        <v-btn
          v-if="!item.cancelada"
          variant="text"
          size="small"
          color="error"
          @click="abrirDialogCancelar(item)"
          title="Cancelar Movimentação"
        >
          <XIcon size="20" />
        </v-btn>
        <span v-else class="text-disabled">-</span>
      </template>
    </v-data-table>

    <DialogCancelarMovimentacao :open="dialogCancelar" :movimentacao="movimentacaoSelecionada" :onClose="fecharDialogCancelar" :onCanceled="movimentacaoCancelada" />

    <BaseToast :mensagem="mensagemToast" />
  </div>
</template>
