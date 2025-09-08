<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'
const router = useRouter()
const authStore = useAuthStore()
const darkMode = ref(true)
</script>

<template>
  <div class="pa-4">
    <!-- Saudação -->
    <h4 class="mb-n1">Olá, <span class="font-weight-regular">AZ Viewer</span></h4>
    <span class="text-subtitle-2 text-medium-emphasis">Administrador do sistema</span>

    <v-divider class="my-4" />

    <!-- Scrollable conteúdo -->
    <perfect-scrollbar style="height: calc(100vh - 300px); max-height: 515px">
      
      <!-- Modo escuro -->
      <div class="bg-lightprimary rounded-md px-5 py-3 my-3">
        <div class="d-flex align-center justify-space-between">
          <h5 class="text-h5">Modo Escuro</h5>
          <v-switch v-model="darkMode" color="primary" hide-details />
        </div>
      </div>

      <v-divider class="my-4" />

      <!-- Menu de ações -->
      <v-list density="comfortable">
        <v-list-item color="secondary" rounded="md">
          <template #prepend>
            <SettingsIcon size="20" class="mr-2" />
          </template>
          <v-list-item-title class="text-subtitle-2">Configurações da Conta</v-list-item-title>
        </v-list-item>

        <v-list-item color="secondary" rounded="md">
          <template #prepend>
            <UserIcon size="20" class="mr-2" />
          </template>
          <v-list-item-title class="text-subtitle-2">Perfil Social</v-list-item-title>
        </v-list-item>

        <v-list-item @click="authStore.logout()" color="secondary" rounded="md">
          <template #prepend>
            <LogoutIcon size="20" class="mr-2" />
          </template>
          <v-list-item-title class="text-subtitle-2">Sair</v-list-item-title>
        </v-list-item>
      </v-list>
    </perfect-scrollbar>
  </div>
</template>
