<template>
  <v-dialog :model-value="open" @update:model-value="$emit('update:open', $event)" max-width="500px" persistent>
    <v-card>
      <v-card-title>
        <span class="text-h5">Confirmar Exclusão</span>
      </v-card-title>
      
      <v-card-text>
        <v-alert type="warning" class="mb-4">
          <strong>Atenção!</strong> Esta ação não pode ser desfeita.
        </v-alert>
        
        <p>Você está prestes a excluir os seguintes objetos da área selecionada:</p>
        
        <v-list dense class="my-3">
          <v-list-item 
            v-for="(objeto, index) in objetosParaExcluir" 
            :key="index"
            class="px-0"
          >
            <template v-slot:prepend>
              <v-icon :color="objeto.tipo === 'rua' ? 'blue' : 'green'">
                {{ objeto.tipo === 'rua' ? 'mdi-road' : 'mdi-office-building' }}
              </v-icon>
            </template>
            
            <v-list-item-title>
              {{ objeto.nome }} ({{ objeto.tipo === 'rua' ? 'Rua' : 'Prédio' }})
            </v-list-item-title>
            
            <v-list-item-subtitle>
              Posição: ({{ objeto.x }}, {{ objeto.y }})
            </v-list-item-subtitle>
          </v-list-item>
        </v-list>
        
        <p class="text-body-2 text-medium-emphasis">
          Total: {{ objetosParaExcluir.length }} objeto(s) será(ão) excluído(s)
        </p>
      </v-card-text>
      
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn color="grey" variant="text" @click="$emit('cancel')">
          Cancelar
        </v-btn>
        <v-btn color="error" variant="elevated" @click="$emit('confirm')">
          Confirmar Exclusão
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
import type { Celula } from '../composables/useWarehouseData'

interface Props {
  open: boolean
  objetosParaExcluir: Celula[]
}

defineProps<Props>()

defineEmits<{
  'update:open': [value: boolean]
  cancel: []
  confirm: []
}>()
</script>