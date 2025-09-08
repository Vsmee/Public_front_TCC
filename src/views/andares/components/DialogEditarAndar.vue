<script setup lang="ts">
import { ref, watch } from 'vue'
import axios from 'axios'

// Props
const props = defineProps<{
  open: boolean,
  andar: { id: number, numero: string, predio_id: number } | null,
  onClose: () => void,
  onUpdated: () => void
}>()

// Formulário
const numero = ref('')
const predio_id = ref<number | null>(null)

// Estados
const carregando = ref(false)
const erro = ref('')

// Atualizar dados ao abrir
watch(() => props.andar, (novo) => {
  if (novo) {
    numero.value = novo.numero
    predio_id.value = novo.predio_id
  }
})

// Atualizar andar
const atualizarAndar = async () => {
  erro.value = ''
  carregando.value = true

  try {
    const payload = {
      numero: numero.value,
      predio_id: predio_id.value
    }

    await axios.put(`http://localhost:3000/api/andares/${props.andar?.id}`, payload, {
      headers: {
        Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
      }
    })

    props.onUpdated()
    props.onClose()

  } catch (e) {
    console.error('Erro ao atualizar andar:', e)
    erro.value = 'Erro ao atualizar andar.'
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
      <v-card-title>Editar Andar</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <v-text-field label="Número do Andar" v-model="numero" required />
        <v-text-field label="Prédio ID" v-model="predio_id" type="number" required />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn color="primary" variant="flat" :loading="carregando" @click="atualizarAndar">
          Salvar Alterações
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
