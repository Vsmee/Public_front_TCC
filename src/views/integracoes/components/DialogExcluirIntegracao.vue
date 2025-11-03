<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'

interface Integracao {
  id: number
  endpoint: string
}

const props = defineProps<{
  modelValue: boolean
  integracao: Integracao | null
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  excluido: []
}>()

const excluindo = ref(false)
const erro = ref('')

const excluir = async () => {
  if (!props.integracao) return

  excluindo.value = true
  erro.value = ''

  try {
    await axios.delete(
      `http://localhost:3000/api/integracoes/${props.integracao.id}`,
      {
        headers: {
          Authorization: `Bearer ${JSON.parse(localStorage.getItem('user') || '{}').token}`
        }
      }
    )

    emit('excluido')
    fechar()
  } catch (e: any) {
    erro.value = e.response?.data?.message || 'Erro ao excluir integração'
  } finally {
    excluindo.value = false
  }
}

const fechar = () => {
  erro.value = ''
  emit('update:modelValue', false)
}
</script>

<template>
  <v-dialog :model-value="modelValue" max-width="500" persistent>
    <v-card>
      <v-card-title class="d-flex align-center pa-4 bg-error">
        <v-icon class="mr-2">mdi-alert-circle</v-icon>
        <span>Excluir Integração</span>
      </v-card-title>

      <v-card-text class="pa-4">
        <v-alert type="warning" variant="tonal" class="mb-4">
          <div class="text-body-1 font-weight-bold mb-2">
            Atenção!
          </div>
          <div class="text-body-2">
            Você está prestes a excluir a integração:
          </div>
        </v-alert>

        <v-card variant="outlined" class="pa-3 mb-4">
          <div class="d-flex align-center">
            <v-icon color="primary" class="mr-2">mdi-link-variant</v-icon>
            <div>
              <div class="text-body-1 font-weight-medium">
                {{ integracao?.endpoint }}
              </div>
              <div class="text-caption text-grey">
                ID: {{ integracao?.id }}
              </div>
            </div>
          </div>
        </v-card>

        <v-alert type="info" variant="tonal">
          <div class="text-body-2">
            <v-icon size="small" class="mr-1">mdi-information</v-icon>
            Os logs históricos serão mantidos, mas a integração será desativada permanentemente.
          </div>
        </v-alert>

        <v-alert v-if="erro" type="error" class="mt-4">
          {{ erro }}
        </v-alert>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="fechar"
          :disabled="excluindo"
        >
          Cancelar
        </v-btn>
        <v-btn
          color="error"
          variant="flat"
          @click="excluir"
          :loading="excluindo"
        >
          Excluir
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
