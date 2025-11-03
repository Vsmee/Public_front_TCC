<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados do novo apartamento
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)
const predio_id = ref<number | null>(null)
const andar_id = ref<number | null>(null)

// Listas para dropdowns
const depositos = ref<{id: number, nome: string}[]>([])
const predios = ref<{id: number, nome: string}[]>([])
const andares = ref<{id: number, numero: string, nome_predio: string}[]>([])

// Controle
const carregando = ref(false)
const carregandoDepositos = ref(false)
const carregandoPredios = ref(false)
const carregandoAndares = ref(false)
const erro = ref('')

// Função para buscar depósitos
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

// Função para buscar prédios por depósito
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

// Função para buscar andares por prédio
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

// Criar apartamento
const criarApartamento = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      andar_id: andar_id.value
    }

    await axios.post('http://localhost:3000/api/apartamentos', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onCreated()
    props.onClose()

  } catch (e: any) {
    erro.value = 'Erro ao criar apartamento.'
  } finally {
    carregando.value = false
  }
}

// Watchers para cascata de filtros
watch(deposito_id, (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior) {
    predio_id.value = null
    andar_id.value = null
    buscarPredios()
  }
})

watch(predio_id, (novoPredioId, predioAnterior) => {
  if (novoPredioId !== predioAnterior) {
    andar_id.value = null
    buscarAndares()
  }
})

// Carrega depósitos quando o componente é montado
onMounted(() => {
  buscarDepositos()
})
</script>

<template>
  <v-dialog
    :model-value="open"
    @update:model-value="onClose"
    max-width="500"
  >
    <v-card>
      <v-card-title>Criar Novo Apartamento</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-select
          label="Depósito"
          v-model="deposito_id"
          :items="depositos"
          item-title="nome"
          item-value="id"
          :loading="carregandoDepositos"
          required
          hint="Selecione o depósito"
          persistent-hint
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
          hint="Selecione o prédio"
          persistent-hint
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
          hint="Selecione o andar onde o apartamento será criado"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarApartamento">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
