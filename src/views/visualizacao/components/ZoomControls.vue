<script setup lang="ts">
import { PlusIcon, MinusIcon, TargetIcon } from 'vue-tabler-icons'

defineProps<{
  scale: number
}>()

const emit = defineEmits<{
  zoomIn: []
  zoomOut: []
  reset: []
}>()
</script>

<template>
  <div class="zoom-controls">
    <v-card elevation="4" class="pa-1">
      <v-btn
        icon
        size="small"
        color="primary"
        variant="flat"
        @click="emit('zoomIn')"
        class="mb-1"
      >
        <PlusIcon :size="20" />
      </v-btn>

      <v-divider class="my-1" />

      <v-btn
        icon
        size="small"
        color="primary"
        variant="flat"
        @click="emit('zoomOut')"
        class="mb-1"
      >
        <MinusIcon :size="20" />
      </v-btn>

      <v-divider class="my-1" />

      <v-btn
        icon
        size="small"
        color="secondary"
        variant="flat"
        @click="emit('reset')"
      >
        <TargetIcon :size="20" />
      </v-btn>

      <v-divider class="my-2" />

      <div class="text-center text-caption px-1" style="font-size: 10px;">
        {{ Math.round(scale * 100) }}%
      </div>
    </v-card>
  </div>
</template>

<style scoped>
.zoom-controls {
  position: absolute;
  bottom: 24px;
  right: 24px;
  z-index: 10;
}
</style>
