<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{
  open: boolean
  andarId: number | null
  predioNome?: string
  andarNumero: number | null
}>()

const emit = defineEmits<{
  close: []
  created: [apartamento: { nome: string; codigo: string; andar_id: number }]
}>()

// Formulário
const nome = ref('')
const codigo = ref('')

// Estados
const carregando = ref(false)
const erro = ref('')

// Limpar form quando dialog abre/fecha
watch(() => props.open, (isOpen) => {
  if (isOpen) {
    // Limpar ao abrir
    nome.value = ''
    codigo.value = ''
    erro.value = ''
  }
})

// Validar e emitir evento de criação
const handleCriar = () => {
  // Validação
  if (!nome.value?.trim()) {
    erro.value = 'Nome é obrigatório'
    return
  }

  if (!codigo.value?.trim()) {
    erro.value = 'Código é obrigatório'
    return
  }

  if (!props.andarId) {
    erro.value = 'Andar não identificado'
    return
  }

  // Emitir evento com dados
  emit('created', {
    nome: nome.value.trim(),
    codigo: codigo.value.trim(),
    andar_id: props.andarId
  })
}

const handleClose = () => {
  emit('close')
}
</script>

<template>
  <v-dialog
    :model-value="open"
    @update:model-value="handleClose"
    max-width="500"
    persistent
  >
    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon class="me-2">mdi-home-plus</v-icon>
        Criar Apartamento
      </v-card-title>

      <v-card-text>
        <!-- Informação de contexto -->
        <v-alert
          v-if="predioNome && andarNumero"
          type="info"
          variant="tonal"
          density="compact"
          class="mb-4"
        >
          <div class="text-body-2">
            <strong>Prédio:</strong> {{ predioNome }} | <strong>Andar:</strong> {{ andarNumero }}
          </div>
        </v-alert>

        <!-- Campo Nome -->
        <v-text-field
          v-model="nome"
          label="Nome do Apartamento"
          placeholder="Ex: 101, Apto A, etc."
          variant="outlined"
          density="comfortable"
          prepend-inner-icon="mdi-home"
          required
          autofocus
          class="mb-3"
          @keyup.enter="handleCriar"
        />

        <!-- Campo Código -->
        <v-text-field
          v-model="codigo"
          label="Código"
          placeholder="Ex: APT-101"
          variant="outlined"
          density="comfortable"
          prepend-inner-icon="mdi-barcode"
          required
          @keyup.enter="handleCriar"
        />

        <!-- Mensagem de erro -->
        <v-alert
          v-if="erro"
          type="error"
          variant="tonal"
          density="compact"
          class="mt-3"
        >
          {{ erro }}
        </v-alert>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="handleClose"
          :disabled="carregando"
        >
          Cancelar
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          @click="handleCriar"
          :loading="carregando"
        >
          Criar
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
