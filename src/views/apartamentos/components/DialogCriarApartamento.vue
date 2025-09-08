<script setup lang="ts">
import { ref } from 'vue'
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
const andar_id = ref('')

// Controle
const carregando = ref(false)
const erro = ref('')

// Criar apartamento
const criarApartamento = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      andar_id: parseInt(andar_id.value)
    }

    await axios.post('http://localhost:3000/api/apartamentos', payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onCreated()
    props.onClose()

  } catch (e: any) {
    console.error('Erro ao criar apartamento:', e)
    erro.value = 'Erro ao criar apartamento.'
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
      <v-card-title>Criar Novo Apartamento</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-text-field label="ID do Andar" v-model="andar_id" required type="number" />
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
