<script setup lang="ts">
import { ref } from 'vue'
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
const deposito_id = ref<number | null>(null) // Poderá ser substituído por dropdown futuramente

// Controle de loading e erro
const carregando = ref(false)
const erro = ref('')

// Função para criar o prédio
const criarPredio = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const response = await axios.post('http://localhost:3000/api/predios', {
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
      erro.value = 'Erro ao criar prédio.'
    }
  } catch (e: any) {
    console.error('Erro ao criar prédio:', e)
    erro.value = 'Erro ao criar prédio.'
  } finally {
    carregando.value = false
  }
}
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
        <v-text-field label="Depósito ID" v-model="deposito_id" type="number" required />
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
