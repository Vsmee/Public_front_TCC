<script setup lang="ts">
import { computed } from 'vue'

interface ErrorHandlerProps {
  error: string | null
  loading?: boolean
  onRetry?: () => void
  retryButtonText?: string
  showRetryButton?: boolean
}

const props = withDefaults(defineProps<ErrorHandlerProps>(), {
  loading: false,
  retryButtonText: 'Tentar Novamente',
  showRetryButton: true
})

const emit = defineEmits<{
  retry: []
}>()

// Tipo de erro baseado na mensagem
const errorType = computed(() => {
  if (!props.error) return null

  const errorLower = props.error.toLowerCase()

  if (errorLower.includes('sessão expirada') || errorLower.includes('token') || errorLower.includes('401')) {
    return 'auth'
  }
  if (errorLower.includes('não encontrado') || errorLower.includes('404')) {
    return 'notFound'
  }
  if (errorLower.includes('rede') || errorLower.includes('conexão') || errorLower.includes('fetch')) {
    return 'network'
  }
  return 'generic'
})

// Ícone baseado no tipo de erro
const errorIcon = computed(() => {
  switch (errorType.value) {
    case 'auth': return 'mdi-account-alert'
    case 'notFound': return 'mdi-file-search'
    case 'network': return 'mdi-wifi-off'
    default: return 'mdi-alert-circle'
  }
})

// Cor baseada no tipo de erro
const errorColor = computed(() => {
  switch (errorType.value) {
    case 'auth': return 'warning'
    case 'notFound': return 'info'
    case 'network': return 'error'
    default: return 'error'
  }
})

// Título baseado no tipo de erro
const errorTitle = computed(() => {
  switch (errorType.value) {
    case 'auth': return 'Sessão Expirada'
    case 'notFound': return 'Dados Não Encontrados'
    case 'network': return 'Erro de Conexão'
    default: return 'Erro Inesperado'
  }
})

const handleRetry = () => {
  if (props.onRetry) {
    props.onRetry()
  } else {
    emit('retry')
  }
}
</script>

<template>
  <v-container v-if="error && !loading" class="text-center py-12">
    <!-- Ícone do erro -->
    <v-icon
      :icon="errorIcon"
      :color="errorColor"
      size="64"
      class="mb-4"
    />

    <!-- Título do erro -->
    <h3 class="text-h6 mb-2" :class="`text-${errorColor}`">
      {{ errorTitle }}
    </h3>

    <!-- Mensagem do erro -->
    <p class="text-body-2 text-grey mb-4" style="max-width: 400px; margin: 0 auto;">
      {{ error }}
    </p>

    <!-- Ações -->
    <div class="d-flex flex-column align-center gap-3">
      <!-- Botão de retry -->
      <v-btn
        v-if="showRetryButton"
        :color="errorColor"
        variant="outlined"
        prepend-icon="mdi-refresh"
        @click="handleRetry"
        :loading="loading"
      >
        {{ retryButtonText }}
      </v-btn>

      <!-- Ações específicas por tipo de erro -->
      <div v-if="errorType === 'auth'">
        <v-btn
          color="primary"
          variant="flat"
          prepend-icon="mdi-login"
          to="/login"
          size="small"
        >
          Fazer Login
        </v-btn>
      </div>

      <div v-else-if="errorType === 'notFound'">
        <v-btn
          color="primary"
          variant="text"
          prepend-icon="mdi-arrow-left"
          @click="$router.go(-1)"
          size="small"
        >
          Voltar
        </v-btn>
      </div>
    </div>

    <!-- Detalhes técnicos (modo debug) -->
    <v-expansion-panels v-if="false" class="mt-6" variant="accordion">
      <v-expansion-panel>
        <v-expansion-panel-title>
          <v-icon start>mdi-bug</v-icon>
          Detalhes Técnicos
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <v-code class="text-left">
            {{ error }}
          </v-code>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-container>
</template>

<style scoped>
.gap-3 {
  gap: 12px;
}
</style>