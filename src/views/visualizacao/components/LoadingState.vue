<script setup lang="ts">
interface LoadingStateProps {
  message?: string
  size?: string | number
  color?: string
  type?: 'circular' | 'linear'
  showMessage?: boolean
}

withDefaults(defineProps<LoadingStateProps>(), {
  message: 'Carregando dados...',
  size: 40,
  color: 'primary',
  type: 'circular',
  showMessage: true
})
</script>

<template>
  <v-container class="loading-container text-center py-12">
    <!-- Loading circular (padrão) -->
    <template v-if="type === 'circular'">
      <v-progress-circular
        :size="size"
        :color="color"
        indeterminate
        class="mb-4"
      />
    </template>

    <!-- Loading linear -->
    <template v-else-if="type === 'linear'">
      <div class="loading-linear-container mb-4">
        <v-progress-linear
          :color="color"
          indeterminate
          rounded
          height="4"
        />
      </div>
    </template>

    <!-- Mensagem de loading -->
    <p v-if="showMessage" class="text-body-2 text-grey">
      {{ message }}
    </p>

    <!-- Dots animados -->
    <div class="loading-dots mt-2">
      <span class="dot"></span>
      <span class="dot"></span>
      <span class="dot"></span>
    </div>
  </v-container>
</template>

<style scoped>
.loading-container {
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.loading-linear-container {
  width: 200px;
  margin: 0 auto;
}

.loading-dots {
  display: inline-flex;
  gap: 4px;
}

.dot {
  width: 6px;
  height: 6px;
  background-color: #999;
  border-radius: 50%;
  animation: loading-dot 1.4s ease-in-out infinite both;
}

.dot:nth-child(1) {
  animation-delay: -0.32s;
}

.dot:nth-child(2) {
  animation-delay: -0.16s;
}

.dot:nth-child(3) {
  animation-delay: 0s;
}

@keyframes loading-dot {
  0%, 80%, 100% {
    transform: scale(0.8);
    opacity: 0.5;
  }
  40% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>