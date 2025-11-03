<script setup lang="ts">
import { ref, onMounted } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  onClose: () => void,
  onCreated: () => void
}>()

// Campos da nova rua
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)

// Lista para dropdown
const depositos = ref<{id: number, nome: string}[]>([])

// Estado
const carregando = ref(false)
const carregandoDepositos = ref(false)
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

// Criar rua
const criarRua = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const response = await axios.post('http://localhost:3000/api/ruas', {
      nome: nome.value,
      codigo: codigo.value,
      deposito_id: deposito_id.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    if (response.status >= 200 && response.status < 300) {
      props.onCreated()
      props.onClose()
    } else {
      erro.value = 'Erro ao criar rua.'
    }

  } catch (e: any) {
    erro.value = 'Erro ao criar rua.'
  } finally {
    carregando.value = false
  }
}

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
      <v-card-title>Criar Nova Rua</v-card-title>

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
          hint="Selecione o depósito onde a rua será criada"
          persistent-hint
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="criarRua">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
