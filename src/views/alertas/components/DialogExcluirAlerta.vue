<script setup lang="ts">
import { ref } from 'vue'
import { useAlertas } from '@/views/visualizacao/composables/useAlertas'
import type { RegraAlerta } from '@/types/alertas'

interface Props {
  open: boolean
  regra: RegraAlerta | null
}

const props = defineProps<Props>()
const emit = defineEmits<{
  close: []
  deleted: []
}>()

const { excluirRegra } = useAlertas()

const excluindo = ref(false)
const erro = ref('')

const handleExcluir = async () => {
  if (!props.regra) return

  excluindo.value = true
  erro.value = ''

  try {
    await excluirRegra(props.regra.id)
    emit('deleted')
    emit('close')
  } catch (error: any) {
    erro.value = error.message || 'Erro ao excluir regra'
  } finally {
    excluindo.value = false
  }
}

const handleFechar = () => {
  emit('close')
}
</script>

<template>
  <v-dialog :model-value="open" max-width="500" persistent>
    <v-card>
      <v-card-title class="d-flex justify-space-between align-center pa-4 bg-error">
        <span class="text-h6 text-white">Excluir Regra de Alerta</span>
        <v-btn
          icon="mdi-close"
          variant="text"
          size="small"
          color="white"
          @click="handleFechar"
        />
      </v-card-title>

      <v-card-text class="pa-4">
        <v-alert v-if="erro" type="error" class="mb-4">
          {{ erro }}
        </v-alert>

        <p class="text-body-1 mb-3">
          Tem certeza que deseja excluir a regra
          <strong>"{{ regra?.nome }}"</strong>?
        </p>

        <v-alert type="warning" variant="tonal" class="mb-3">
          <strong>Atenção:</strong> Esta ação não pode ser desfeita. As ocorrências de alerta
          vinculadas a esta regra permanecerão no sistema, mas não serão mais atualizadas.
        </v-alert>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="handleFechar"
          :disabled="excluindo"
        >
          Cancelar
        </v-btn>
        <v-btn
          color="error"
          variant="flat"
          @click="handleExcluir"
          :loading="excluindo"
        >
          Excluir Regra
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
