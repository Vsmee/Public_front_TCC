<script setup lang="ts">
interface Props {
  hasData: boolean
  editMode?: boolean
  modoHistorico?: boolean
  mapaCalorAtivo?: boolean
  alertasAtivo?: boolean
  totalAlertas?: number
}

const props = withDefaults(defineProps<Props>(), {
  editMode: false,
  modoHistorico: false,
  mapaCalorAtivo: false,
  alertasAtivo: false,
  totalAlertas: 0
})

const emit = defineEmits<{
  openImportDialog: []
  cancelImport: []
  confirmImport: []
  exportLayout: []
  toggleHistorico: []
  toggleEditMode: []
  toggleMapaCalor: []
  toggleAlertas: []
}>()
</script>

<template>
  <v-card
    flat
    color="grey-lighten-5"
    class="mb-4 compact-toolbar-card"
  >
    <v-card-text class="py-3">
      <div class="d-flex align-center flex-wrap gap-2">

        <!-- Dropdown Arquivo -->
        <v-menu offset-y>
          <template v-slot:activator="{ props: menuProps }">
            <v-btn
              v-bind="menuProps"
              variant="outlined"
              size="small"
              append-icon="mdi-chevron-down"
              density="comfortable"
            >
              Arquivo
            </v-btn>
          </template>
          <v-list density="compact">
            <v-list-item @click="emit('openImportDialog')">
              <template v-slot:prepend>
                <v-icon size="small">mdi-upload</v-icon>
              </template>
              <v-list-item-title>Importar Planta Baixa</v-list-item-title>
            </v-list-item>

            <v-list-item
              v-if="hasData"
              @click="emit('confirmImport')"
            >
              <template v-slot:prepend>
                <v-icon size="small" color="success">mdi-check</v-icon>
              </template>
              <v-list-item-title>Confirmar Importação</v-list-item-title>
            </v-list-item>

            <v-list-item
              v-if="hasData"
              @click="emit('cancelImport')"
            >
              <template v-slot:prepend>
                <v-icon size="small" color="error">mdi-close</v-icon>
              </template>
              <v-list-item-title>Cancelar Importação</v-list-item-title>
            </v-list-item>

            <v-divider class="my-1" />

            <v-list-item @click="emit('exportLayout')">
              <template v-slot:prepend>
                <v-icon size="small">mdi-download</v-icon>
              </template>
              <v-list-item-title>Exportar Layout</v-list-item-title>
            </v-list-item>
          </v-list>
        </v-menu>

        <!-- Botão Histórico -->
        <v-btn
          v-if="!editMode && !mapaCalorAtivo"
          :color="modoHistorico ? 'warning' : 'indigo'"
          variant="outlined"
          size="small"
          density="comfortable"
          @click="emit('toggleHistorico')"
        >
          <v-icon start size="small">mdi-history</v-icon>
          Histórico
        </v-btn>

        <!-- Botão Mapa de Calor -->
        <v-btn
          v-if="!editMode && !modoHistorico"
          :color="mapaCalorAtivo ? 'warning' : 'deep-orange'"
          variant="outlined"
          size="small"
          density="comfortable"
          @click="emit('toggleMapaCalor')"
        >
          <v-icon start size="small">mdi-fire</v-icon>
          Mapa de Calor
        </v-btn>

        <!-- Toggle Alertas -->
        <v-btn
          v-if="!editMode"
          :color="alertasAtivo ? 'warning' : 'grey'"
          variant="outlined"
          size="small"
          density="comfortable"
          @click="emit('toggleAlertas')"
        >
          <v-icon start size="small">mdi-alert-circle</v-icon>
          Alertas
          <v-badge
            v-if="alertasAtivo && totalAlertas > 0"
            :content="totalAlertas"
            color="error"
            inline
            class="ms-2"
          />
        </v-btn>

        <!-- Botão Edição -->
        <v-btn
          v-if="!modoHistorico"
          :color="editMode ? 'warning' : 'info'"
          variant="outlined"
          size="small"
          density="comfortable"
          @click="emit('toggleEditMode')"
        >
          <v-icon start size="small">{{ editMode ? 'mdi-pencil-off' : 'mdi-pencil' }}</v-icon>
          {{ editMode ? 'Sair Edição' : 'Edição' }}
        </v-btn>

      </div>
    </v-card-text>
  </v-card>
</template>

<style scoped>
.compact-toolbar-card {
  border-radius: 8px;
}

.gap-2 {
  gap: 8px;
}
</style>
