<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  mensagem: string,
  cor?: string,
  tempo?: number
}>()

const mostrar = ref(false)

// Quando a mensagem mudar, mostrar o toast automaticamente
watch(() => props.mensagem, (novaMensagem) => {
  if (novaMensagem) {
    mostrar.value = true
    setTimeout(() => {
      mostrar.value = false
    }, props.tempo || 3000) // 3 segundos padrão
  }
})
</script>

<template>
  <v-snackbar
    v-model="mostrar"
    :timeout="tempo || 3000"
    :color="cor || 'success'"
    location="top right"
  >
    {{ mensagem }}
  </v-snackbar>
</template>
