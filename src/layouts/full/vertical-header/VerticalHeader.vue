<script setup lang="ts">
import { useCustomizerStore } from '@/stores/customizer'
import ProfileDD from './ProfileDD.vue'

// Store responsável por alternar estados da sidebar (mini ou drawer)
const customizer = useCustomizerStore()
</script>

<template>
  <!-- Barra de topo fixa -->
  <v-app-bar elevation="0" height="80">
    
    <!-- Botão para alternar modo mini da sidebar (visível em telas médias e maiores) -->
    <v-btn
      class="hidden-md-and-down text-secondary"
      color="lightsecondary"
      icon
      rounded="sm"
      variant="flat"
      @click.stop="customizer.SET_MINI_SIDEBAR(!customizer.mini_sidebar)"
      size="small"
    >
      <Menu2Icon size="20" stroke-width="1.5" />
    </v-btn>

    <!-- Botão para abrir/fechar a sidebar em telas pequenas (drawer) -->
    <v-btn
      class="hidden-lg-and-up text-secondary ms-3"
      color="lightsecondary"
      icon
      rounded="sm"
      variant="flat"
      @click.stop="customizer.SET_SIDEBAR_DRAWER"
      size="small"
    >
      <Menu2Icon size="20" stroke-width="1.5" />
    </v-btn>

    <!-- Empurra o menu de perfil para o canto direito -->
    <v-spacer />

    <!-- Menu suspenso com opções do usuário (perfil, logout, etc.) -->
    <v-menu :close-on-content-click="false">
      <template #activator="{ props }">
        <v-btn
          class="profileBtn text-primary"
          color="lightprimary"
          variant="flat"
          rounded="pill"
          v-bind="props"
        >
          <v-avatar size="30" class="mr-2 py-2">
            <img src="@/assets/images/logos/logo-nova.png" alt="Usuário" />
          </v-avatar>
          <SettingsIcon stroke-width="1.5" />
        </v-btn>
      </template>

      <!-- Conteúdo do dropdown de perfil -->
      <v-sheet rounded="md" width="330" elevation="12">
        <ProfileDD />
      </v-sheet>
    </v-menu>
  </v-app-bar>
</template>
