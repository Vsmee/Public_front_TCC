<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  apartamento: { id: number, nome: string, codigo: string, andar_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Campos do formulário
const nome = ref('')
const codigo = ref('')
const andar_id = ref<number | null>(null)

// Controle
const carregando = ref(false)
const erro = ref('')

// Preencher os campos quando o apartamento for passado
watch(() => props.apartamento, (novoApartamento) => {
  if (novoApartamento) {
    nome.value = novoApartamento.nome
    codigo.value = novoApartamento.codigo
    andar_id.value = novoApartamento.andar_id
  }
})

// Função para atualizar apartamento
const atualizarApartamento = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      nome: nome.value,
      codigo: codigo.value,
      andar_id: andar_id.value
    }

    await axios.put(`http://localhost:3000/api/apartamentos/${props.apartamento?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e: any) {
    console.error('Erro ao atualizar apartamento:', e)
    erro.value = 'Erro ao atualizar apartamento.'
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
      <v-card-title>Editar Apartamento</v-card-title>

      <v-card-text>
        <v-alert v-if="erro" type="error" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Nome" v-model="nome" required />
        <v-text-field label="Código" v-model="codigo" required />
        <v-text-field label="ID do Andar" v-model="andar_id" type="number" required />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarApartamento">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
