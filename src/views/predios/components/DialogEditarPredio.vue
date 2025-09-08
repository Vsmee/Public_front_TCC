<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  predio: { id: number, nome: string, codigo: string, deposito_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const deposito_id = ref<number | null>(null)

// Controle
const carregando = ref(false)
const erro = ref('')

// Preencher os campos quando o prédio for passado
watch(() => props.predio, (novoPredio) => {
  if (novoPredio) {
    nome.value = novoPredio.nome
    codigo.value = novoPredio.codigo
    deposito_id.value = novoPredio.deposito_id
  }
})

// Atualizar prédio
const atualizarPredio = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      deposito_id: deposito_id.value
    }

    await axios.put(`http://localhost:3000/api/predios/${props.predio?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    console.error('Erro ao atualizar prédio:', e)
    erro.value = 'Erro ao atualizar prédio.'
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
      <v-card-title>Editar Prédio</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-text-field label="Depósito ID" v-model="deposito_id" type="number" required />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarPredio">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
