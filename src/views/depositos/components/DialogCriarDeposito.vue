<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean
  onClose: () => void
  onCreated: () => void
}>()

const nome = ref('')
const erro = ref('')
const carregando = ref(false)

const criarDeposito = async () => {
  erro.value = ''
  carregando.value = true

  try {
    await axios.post('http://localhost:3000/api/depositos', {
      nome: nome.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onCreated()
    props.onClose()
  } catch (e) {
    erro.value = 'Erro ao criar depósito.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="500">
    <v-card>
      <v-card-title>Criar Novo Depósito</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>
        <v-text-field
          label="Nome do depósito"
          v-model="nome"
          required
          autofocus
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" :loading="carregando" @click="criarDeposito">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>