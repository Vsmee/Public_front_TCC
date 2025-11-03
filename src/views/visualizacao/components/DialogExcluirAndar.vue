<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  open: boolean
  andarNumero?: number
  predioNome?: string
}>()

const emit = defineEmits<{
  close: []
  confirmed: []
}>()

const carregando = ref(false)

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    carregando.value = false
  }
})

const handleConfirmar = () => {
  emit('confirmed')
}

const handleCancelar = () => {
  emit('close')
}
</script>

<template>
  <v-dialog :model-value="open" @update:model-value="handleCancelar" max-width="500" persistent>
    <v-card>
      <v-card-title class="d-flex align-center bg-error">
        <v-icon class="me-2" color="white">mdi-delete-alert</v-icon>
        <span class="text-white">Excluir Andar</span>
      </v-card-title>

      <v-card-text class="pt-4">
        <v-alert type="warning" variant="tonal" density="compact" class="mb-4">
          Esta ação não pode ser desfeita!
        </v-alert>

        <div class="mb-3">
          <p class="text-body-1 mb-2">
            Tem certeza que deseja excluir este andar vazio?
          </p>

          <v-card variant="outlined" class="pa-3 bg-grey-lighten-4">
            <div class="text-body-2" v-if="predioNome">
              <strong>Prédio:</strong> {{ predioNome }}
            </div>
            <div class="text-body-2">
              <strong>Andar:</strong> {{ andarNumero }}
            </div>
            <div class="text-body-2 text-success mt-2">
              <v-icon size="small" color="success">mdi-check-circle</v-icon>
              Andar vazio (sem apartamentos)
            </div>
          </v-card>
        </div>

        <v-alert type="info" variant="tonal" density="compact" class="mt-3">
          <span class="text-body-2">
            <strong>Nota:</strong> Apenas andares sem apartamentos podem ser excluídos.
          </span>
        </v-alert>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="handleCancelar" :disabled="carregando">
          Cancelar
        </v-btn>
        <v-btn color="error" variant="flat" @click="handleConfirmar" :loading="carregando">
          Excluir
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
