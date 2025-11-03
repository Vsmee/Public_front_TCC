<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados da entrada
const produto_id = ref<number | null>(null)
const deposito_id = ref<number | null>(null)
const predio_id = ref<number | null>(null)
const andar_id = ref<number | null>(null)
const apartamento_id = ref<number | null>(null)
const quantidade = ref('')
const lote = ref('')
const data_validade = ref('')
const observacao = ref('')

// Listas para dropdowns
const produtos = ref<{id: number, nome: string, codigo: string}[]>([])
const depositos = ref<{id: number, nome: string}[]>([])
const predios = ref<{id: number, nome: string}[]>([])
const andares = ref<{id: number, numero: string}[]>([])
const apartamentos = ref<{id: number, nome: string, nome_andar: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoProdutos = ref(false)
const carregandoDepositos = ref(false)
const carregandoPredios = ref(false)
const carregandoAndares = ref(false)
const carregandoApartamentos = ref(false)
const erro = ref('')

// Buscar produtos
const buscarProdutos = async () => {
  carregandoProdutos.value = true
  try {
    const response = await axios.get('http://localhost:3000/api/produtos', {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    produtos.value = response.data
  } catch (e: any) {
  } finally {
    carregandoProdutos.value = false
  }
}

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
  if (!deposito_id.value) {
    predios.value = []
    return
  }

  carregandoPredios.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/predios/por-deposito/${deposito_id.value}`, {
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
  if (!predio_id.value) {
    andares.value = []
    return
  }

  carregandoAndares.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/andares/por-predio/${predio_id.value}`, {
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
  if (!andar_id.value) {
    apartamentos.value = []
    return
  }

  carregandoApartamentos.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/apartamentos/por-andar/${andar_id.value}`, {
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

const realizarEntrada = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      produto_id: produto_id.value,
      apartamento_id: apartamento_id.value,
      tipo_movimentacao: 'entrada',
      quantidade: parseInt(quantidade.value)
    }

    if (lote.value) payload.lote = lote.value
    if (data_validade.value) payload.data_validade = data_validade.value
    if (observacao.value) payload.observacao = observacao.value

    const response = await axios.post('http://localhost:3000/api/movimentacoes', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      limparFormulario()
      props.onClose()
    } else {
      erro.value = 'Erro ao realizar entrada.'
    }
  } catch (e: any) {
    erro.value = e.response?.data || 'Erro ao realizar entrada.'
  } finally {
    carregando.value = false
  }
}

const limparFormulario = () => {
  produto_id.value = null
  deposito_id.value = null
  predio_id.value = null
  andar_id.value = null
  apartamento_id.value = null
  quantidade.value = ''
  lote.value = ''
  data_validade.value = ''
  observacao.value = ''
}

// Watchers para cascata de filtros
watch(deposito_id, (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior) {
    predio_id.value = null
    andar_id.value = null
    apartamento_id.value = null
    buscarPredios()
  }
})

watch(predio_id, (novoPredioId, predioAnterior) => {
  if (novoPredioId !== predioAnterior) {
    andar_id.value = null
    apartamento_id.value = null
    buscarAndares()
  }
})

watch(andar_id, (novoAndarId, andarAnterior) => {
  if (novoAndarId !== andarAnterior) {
    apartamento_id.value = null
    buscarApartamentos()
  }
})

onMounted(() => {
  buscarProdutos()
  buscarDepositos()
})
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title>Nova Entrada de Produto</v-card-title>
      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-select
          label="Produto"
          v-model="produto_id"
          :items="produtos"
          :item-title="(item) => `${item.nome} (${item.codigo || 'sem código'})`"
          item-value="id"
          :loading="carregandoProdutos"
          required
          density="compact"
        />

        <v-select
          label="Depósito"
          v-model="deposito_id"
          :items="depositos"
          item-title="nome"
          item-value="id"
          :loading="carregandoDepositos"
          required
          density="compact"
        />

        <v-select
          label="Prédio"
          v-model="predio_id"
          :items="predios"
          item-title="nome"
          item-value="id"
          :loading="carregandoPredios"
          :disabled="!deposito_id"
          required
          density="compact"
        />

        <v-select
          label="Andar"
          v-model="andar_id"
          :items="andares"
          :item-title="(item) => `Andar ${item.numero}`"
          item-value="id"
          :loading="carregandoAndares"
          :disabled="!predio_id"
          required
          density="compact"
        />

        <v-select
          label="Apartamento"
          v-model="apartamento_id"
          :items="apartamentos"
          :item-title="(item) => `${item.nome}`"
          item-value="id"
          :loading="carregandoApartamentos"
          :disabled="!andar_id"
          required
          density="compact"
        />

        <v-text-field
          label="Quantidade"
          v-model="quantidade"
          type="number"
          required
          density="compact"
        />

        <v-text-field
          label="Lote (opcional)"
          v-model="lote"
          density="compact"
        />

        <v-text-field
          label="Data de Validade (opcional)"
          v-model="data_validade"
          type="date"
          density="compact"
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
        <v-btn color="primary" variant="flat" :loading="carregando" @click="realizarEntrada">
          Registrar Entrada
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
