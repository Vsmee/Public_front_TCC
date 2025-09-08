<script setup lang="ts">
import { RouterView } from 'vue-router'
import AppSidebar from './vertical-sidebar/VerticalSidebar.vue'
import AppHeader from './vertical-header/VerticalHeader.vue'
</script>

<template>
  <v-locale-provider>
    <v-app theme="azViewerTheme">
      <AppSidebar />
      <AppHeader />
      <v-main>
        <v-container fluid class="page-wrapper">
          <RouterView />
        </v-container>
      </v-main>
    </v-app>
  </v-locale-provider>
</template>
