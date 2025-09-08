<template>
  <div class="warehouse-toolbar">
    <!-- Botões de Layout -->
    <v-btn color="primary" class="mb-4" @click="$emit('openImportDialog')">
      Importar Planta Baixa
    </v-btn>
    
    <v-btn
      v-if="hasData"
      color="error"
      class="mb-4 ml-4"
      @click="$emit('cancelImport')"
    >
      Cancelar Importação
    </v-btn>

    <v-btn
      v-if="hasData"
      color="success"
      class="mb-4 ml-4"
      @click="$emit('confirmImport')"
    >
      Confirmar Importação
    </v-btn>

    <v-btn color="secondary" class="mb-4 ml-4" @click="$emit('exportLayout')">
      Exportar Layout
    </v-btn>

    <!-- Toggle Modo Edição -->
    <v-btn 
      :color="editMode ? 'warning' : 'info'" 
      class="mb-4 ml-4" 
      @click="$emit('toggleEditMode')"
    >
      {{ editMode ? 'Sair da Edição' : 'Edição' }}
    </v-btn>

    <!-- Botões de Criação (só no modo edição) -->
    <template v-if="editMode">
      <v-btn 
        color="primary"
        class="mb-4 ml-4" 
        @click="$emit('createStreet')"
        :disabled="!canCreateObjects"
        prepend-icon="mdi-road"
      >
        Criar Rua
      </v-btn>

      <v-btn 
        color="secondary"
        class="mb-4 ml-4" 
        @click="$emit('createBuilding')"
        :disabled="!canCreateObjects"
        prepend-icon="mdi-office-building"
      >
        Criar Prédio
      </v-btn>

      <v-btn 
        color="error"
        class="mb-4 ml-4" 
        @click="$emit('deleteObjects')"
        :disabled="!canDeleteObjects"
        prepend-icon="mdi-delete"
      >
        Excluir Objetos
      </v-btn>
    </template>
  </div>
</template>

<script setup lang="ts">
interface Props {
  hasData: boolean
  editMode: boolean
  canCreateObjects: boolean
  canDeleteObjects: boolean
}

defineProps<Props>()

defineEmits<{
  openImportDialog: []
  cancelImport: []
  confirmImport: []
  exportLayout: []
  toggleEditMode: []
  createStreet: []
  createBuilding: []
  deleteObjects: []
}>()
</script>