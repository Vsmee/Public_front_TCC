<script setup lang="ts">
import { ref, watch, onMounted, computed } from 'vue'
import axios from 'axios'
import { formatarData } from '@/utils/formatters'

const props = defineProps<{
  open: boolean,
  item: any,
  origemMovimentacao?: any,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados da transferência
const deposito_destino_id = ref<number | null>(null)
const predio_destino_id = ref<number | null>(null)
const andar_destino_id = ref<number | null>(null)
const apartamento_destino_id = ref<number | null>(null)
const quantidade = ref('')
const observacao = ref('')

// Listas para dropdowns
const depositos = ref<{id: number, nome: string}[]>([])
const predios = ref<{id: number, nome: string}[]>([])
const andares = ref<{id: number, numero: string}[]>([])
const apartamentos = ref<{id: number, nome: string, nome_andar: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDepositos = ref(false)
const carregandoPredios = ref(false)
const carregandoAndares = ref(false)
const carregandoApartamentos = ref(false)
const erro = ref('')

// Verificar se é seleção manual
const isSelecaoManual = computed(() => !!props.origemMovimentacao)

// Quantidade máxima disponível
const quantidadeMaxima = computed(() => {
  if (isSelecaoManual.value) {
    return props.origemMovimentacao?.saldo_disponivel || 0
  }
  return props.item?.quantidade_atual || 0
})

// Buscar depósitos
const buscarDepositos = async () => {
  carregandoDepositos.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/depositos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    depositos.value = response.data
  } catch (e: any) {
  } finally {
    carregandoDepositos.value = false
  }
}

// Buscar prédios por depósito
const buscarPredios = async () => {
  if (!deposito_destino_id.value) {
    predios.value = []
    return
  }

  carregandoPredios.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/predios/por-deposito/${deposito_destino_id.value}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    predios.value = response.data
  } catch (e: any) {
    predios.value = []
  } finally {
    carregandoPredios.value = false
  }
}

// Buscar andares por prédio
const buscarAndares = async () => {
  if (!predio_destino_id.value) {
    andares.value = []
    return
  }

  carregandoAndares.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/andares/por-predio/${predio_destino_id.value}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    andares.value = response.data
  } catch (e: any) {
    andares.value = []
  } finally {
    carregandoAndares.value = false
  }
}

// Buscar apartamentos por andar
const buscarApartamentos = async () => {
  if (!andar_destino_id.value) {
    apartamentos.value = []
    return
  }

  carregandoApartamentos.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/apartamentos/por-andar/${andar_destino_id.value}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    apartamentos.value = response.data
  } catch (e: any) {
    apartamentos.value = []
  } finally {
    carregandoApartamentos.value = false
  }
}

// Watchers para cascata de filtros
watch(deposito_destino_id, (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior) {
    predio_destino_id.value = null
    andar_destino_id.value = null
    apartamento_destino_id.value = null
    buscarPredios()
  }
})

watch(predio_destino_id, (novoPredioId, predioAnterior) => {
  if (novoPredioId !== predioAnterior) {
    andar_destino_id.value = null
    apartamento_destino_id.value = null
    buscarAndares()
  }
})

watch(andar_destino_id, (novoAndarId, andarAnterior) => {
  if (novoAndarId !== andarAnterior) {
    apartamento_destino_id.value = null
    buscarApartamentos()
  }
})

// Limpar formulário quando abrir
watch(() => props.open, (newVal) => {
  if (newVal) {
    deposito_destino_id.value = null
    predio_destino_id.value = null
    andar_destino_id.value = null
    apartamento_destino_id.value = null
    quantidade.value = ''
    observacao.value = ''
    erro.value = ''
  }
})

const realizarTransferencia = async () => {
  if (!props.item) return

  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      produto_id: props.item.produto_id,
      apartamento_origem_id: props.item.apartamento_id,
      apartamento_destino_id: apartamento_destino_id.value,
      quantidade: parseInt(quantidade.value),
      observacao: observacao.value || ''
    }

    // Se origem manual foi fornecida, incluir no payload
    if (props.origemMovimentacao?.movimentacao_id) {
      payload.origem_movimentacao_id = props.origemMovimentacao.movimentacao_id
    }

    const response = await axios.post('http://localhost:3000/api/movimentacoes/transferir', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao realizar transferência.'
    }
  } catch (e: any) {
    erro.value = e.response?.data || 'Erro ao realizar transferência.'
  } finally {
    carregando.value = false
  }
}

onMounted(() => {
  buscarDepositos()
})
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="700">
    <v-card>
      <v-card-title class="d-flex align-center">
        <span>Transferir Produto</span>
        <v-chip v-if="isSelecaoManual" size="small" color="info" class="ml-2">Seleção Manual</v-chip>
        <v-chip v-else size="small" color="primary" class="ml-2">FIFO Automático</v-chip>
      </v-card-title>
      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <div v-if="item" class="mb-4">
          <p><strong>Produto:</strong> {{ item.produto_nome }}</p>
          <p><strong>Apartamento Origem:</strong> {{ item.apartamento_nome }}</p>
          <p><strong>Quantidade Total Disponível:</strong> <v-chip color="success" size="small">{{ item.quantidade_atual }}</v-chip></p>
        </div>

        <!-- Informações da origem selecionada manualmente -->
        <v-alert v-if="isSelecaoManual && origemMovimentacao" type="info" variant="tonal" class="mb-4">
          <div class="text-subtitle-2 mb-2">📦 Origem Selecionada:</div>
          <div class="d-flex flex-column ga-1">
            <div><strong>Data de Entrada:</strong> {{ formatarData(origemMovimentacao.data_hora) }}</div>
            <div><strong>Lote:</strong> {{ origemMovimentacao.lote || 'N/A' }}</div>
            <div v-if="origemMovimentacao.data_validade">
              <strong>Validade:</strong> {{ formatarData(origemMovimentacao.data_validade) }}
            </div>
            <div><strong>Qtd Original:</strong> {{ origemMovimentacao.quantidade_original }}</div>
            <div><strong>Saldo Disponível:</strong> <v-chip size="x-small" color="success">{{ origemMovimentacao.saldo_disponivel }}</v-chip></div>
            <div><strong>Usuário Entrada:</strong> {{ origemMovimentacao.usuario_nome }}</div>
          </div>
        </v-alert>

        <v-select
          label="Depósito de Destino"
          v-model="deposito_destino_id"
          :items="depositos"
          item-title="nome"
          item-value="id"
          :loading="carregandoDepositos"
          required
          density="compact"
        />

        <v-select
          label="Prédio de Destino"
          v-model="predio_destino_id"
          :items="predios"
          item-title="nome"
          item-value="id"
          :loading="carregandoPredios"
          :disabled="!deposito_destino_id"
          required
          density="compact"
        />

        <v-select
          label="Andar de Destino"
          v-model="andar_destino_id"
          :items="andares"
          :item-title="(item) => `Andar ${item.numero}`"
          item-value="id"
          :loading="carregandoAndares"
          :disabled="!predio_destino_id"
          required
          density="compact"
        />

        <v-select
          label="Apartamento de Destino"
          v-model="apartamento_destino_id"
          :items="apartamentos.filter(a => a.id !== item?.apartamento_id)"
          :item-title="(a) => `${a.nome}`"
          item-value="id"
          :loading="carregandoApartamentos"
          :disabled="!andar_destino_id"
          required
          density="compact"
        />

        <v-text-field
          label="Quantidade a transferir"
          v-model="quantidade"
          type="number"
          required
          density="compact"
          :hint="`Disponível: ${quantidadeMaxima}`"
          :max="quantidadeMaxima"
          persistent-hint
        />

        <v-textarea
          label="Observação (opcional)"
          v-model="observacao"
          rows="2"
          density="compact"
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="realizarTransferencia">
          Transferir
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
