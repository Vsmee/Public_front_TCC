<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Dados do novo prédio
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)
const rua_id = ref<number | null>(null)

// Listas para dropdowns
const depositos = ref<{id: number, nome: string}[]>([])
const ruas = ref<{id: number, nome: string}[]>([])

// Controle de loading e erro
const carregando = ref(false)
const carregandoDepositos = ref(false)
const carregandoRuas = ref(false)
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

// Função para buscar ruas
const buscarRuas = async () => {
  if (!deposito_id.value) {
    ruas.value = []
    return
  }

  carregandoRuas.value = true
  try {
    const response = await axios.get(`http://localhost:3000/api/ruas/por-deposito/${deposito_id.value}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    ruas.value = response.data
  } catch (e: any) {
    ruas.value = []
  } finally {
    carregandoRuas.value = false
  }
}

// Função para criar o prédio
const criarPredio = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload: any = {
      nome: nome.value,
      codigo: codigo.value,
      deposito_id: deposito_id.value
    }

    // Adiciona rua_id apenas se selecionada
    if (rua_id.value) {
      payload.rua_id = rua_id.value
    }

    const response = await axios.post('http://localhost:3000/api/predios', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao criar prédio.'
    }
  } catch (e: any) {
    erro.value = 'Erro ao criar prédio.'
  } finally {
    carregando.value = false
  }
}

// Carrega depósitos quando o componente é montado
onMounted(() => {
  buscarDepositos()
})

// Monitora mudanças no depósito selecionado para limpar a rua
watch(deposito_id, (novoDepositoId, depositoAnterior) => {
  if (novoDepositoId !== depositoAnterior) {
    rua_id.value = null // Limpa rua selecionada
    buscarRuas()
  }
})
</script>

<template>
  <v-dialog
    :model-value="open"
    @update:model-value="onClose"
    max-width="500"
  >
    <v-card>
      <v-card-title>Criar Novo Prédio</v-card-title>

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
          hint="Selecione o depósito onde o prédio será criado"
          persistent-hint
        />
        <v-select
          label="Rua (opcional)"
          v-model="rua_id"
          :items="ruas"
          item-title="nome"
          item-value="id"
          :loading="carregandoRuas"
          clearable
          :disabled="!deposito_id"
          hint="Selecione uma rua para associar ao prédio"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarPredio">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
