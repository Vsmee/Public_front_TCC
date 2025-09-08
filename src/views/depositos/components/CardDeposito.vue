<script setup lang="ts">
import { formatarData } from '@/utils/formatters'
import { PencilIcon, TrashIcon, UploadIcon } from 'vue-tabler-icons'


defineProps<{
  id: number
  nome: string
  criadoEm: string
}>()

defineEmits<{
  (e: 'editar', id: number): void
  (e: 'excluir', id: number): void
  (e: 'importar', id: number): void
  (e: 'visualizar', id: number): void
}>()
</script>

<template>
  <v-card
    class="pa-4"
    elevation="2"
    style="cursor: pointer"
    @click="$emit('visualizar', id)" 
  >
    <!-- Título -->
    <v-card-title class="text-h6">{{ nome }}</v-card-title>

    <!-- Subtítulo -->
    <v-card-subtitle class="text-caption">
      Criado em: {{ formatarData(criadoEm) }}
    </v-card-subtitle>

    <!-- Ações -->
    <v-card-actions>
      <v-spacer />
      <v-btn icon variant="text" @click.stop="$emit('editar', id)">
        <PencilIcon size="18" />
      </v-btn>
      <v-btn icon variant="text" color="error" @click.stop="$emit('excluir', id)">
        <TrashIcon size="18" />
      </v-btn>
      <v-btn icon variant="text" color="primary" @click.stop="$emit('importar', id)">
        <UploadIcon size="18" />
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

