<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

const props = defineProps<{
  open: boolean
  deposito: { id: number; nome: string } | null
  onClose: () => void
  onUpdated: () => void
}>()

const nome = ref('')
const erro = ref('')
const carregando = ref(false)

watch(
  () => props.open,
  (val) => {
    if (val && props.deposito) {
      nome.value = props.deposito.nome
      erro.value = ''
    }
  }
)

const atualizar = async () => {
  if (!props.deposito) return
  erro.value = ''
  carregando.value = true

  try {
    await axios.put(`http://localhost:3000/api/depositos/${props.deposito.id}`, {
      nome: nome.value
    }, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()
  } catch (e) {
    erro.value = 'Erro ao atualizar depósito.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="500">
    <v-card>
      <v-card-title>Editar Depósito</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field
          label="Nome do depósito"
          v-model="nome"
          required
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizar">
          Salvar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
