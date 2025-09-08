<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  produto: { id: number, nome: string, codigo: string } | null,
  onClose: () => void,
  onDeleted: () => void
}>()

const carregando = ref(false)
const erro = ref('')

// Excluir produto
const excluirProduto = async () => {
  erro.value = ''
  carregando.value = true

  try {
    await axios.delete(`http://localhost:3000/api/produtos/${props.produto?.id}`, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })
    props.onDeleted()
    props.onClose()
  } catch (e: any) {
    console.error('Erro ao excluir produto:', e)
    erro.value = 'Erro ao excluir produto.'
  } finally {
    carregando.value = false
  }
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="400">
    <v-card>
      <v-card-title class="text-h6">Confirmação</v-card-title>

      <v-card-text>
        <div v-if="props.produto">
          Tem certeza que deseja excluir o produto <strong>{{ props.produto.nome }}</strong>?
        </div>
        <v-alert v-if="erro" type="error" class="mt-4">{{ erro }}</v-alert>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="error" variant="flat" :loading="carregando" @click="excluirProduto">
          Confirmar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
