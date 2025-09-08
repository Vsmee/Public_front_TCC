<script setup lang="ts">
import axios from 'axios'
import { ref } from 'vue'

const props = defineProps<{
  open: boolean
  deposito: { id: number; nome: string } | null
  onClose: () => void
  onDeleted: () => void
}>()

const carregando = ref(false)
const erro = ref('')

const confirmarExclusao = async () => {
  if (!props.deposito) return
  erro.value = ''
  carregando.value = true

  try {
    await axios.delete(`http://localhost:3000/api/depositos/${props.deposito.id}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onDeleted()
    props.onClose()
  } catch (e) {
    erro.value = 'Erro ao excluir depósito.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="500">
    <v-card>
      <v-card-title>Excluir Depósito</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <p>Tem certeza que deseja excluir o depósito <strong>{{ deposito?.nome }}</strong>?</p>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="error" variant="flat" :loading="carregando" @click="confirmarExclusao">
          Confirmar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
