<script setup lang="ts">
import { shallowRef } from 'vue';
import { useCustomizerStore } from '../../../stores/customizer';
import sidebarItems from './sidebarItem';

import NavGroup from './NavGroup/NavGroup.vue';
import NavItem from './NavItem/NavItem.vue';
import NavCollapse from './NavCollapse/NavCollapse.vue';

import Logo from '../logo/LogoMain.vue';

const customizer = useCustomizerStore();
const sidebarMenu = shallowRef(sidebarItems);
</script>

<template>
  <v-navigation-drawer
    left
    v-model="customizer.Sidebar_drawer"
    elevation="0"
    rail-width="75"
    mobile-breakpoint="lg"
    app
    class="leftSidebar"
    :rail="customizer.mini_sidebar"
    expand-on-hover
  >
    <!-- Logo -->
    <div class="pa-2">
      <Logo />
    </div>

    <!-- Navegação -->
    <perfect-scrollbar class="scrollnavbar">
      <v-list class="pa-4">
        <!-- Itens do menu -->
        <template v-for="(item, i) in sidebarMenu" :key="i">
          <!-- Cabeçalho de seção -->
          <NavGroup :item="item" v-if="item.header" :key="item.title" />
          
          <!-- Separador -->
          <v-divider class="my-3" v-else-if="item.divider" />
          
          <!-- Item com submenu -->
          <NavCollapse class="leftPadding" :item="item" :level="0" v-else-if="item.children" />
          
          <!-- Item simples -->
          <NavItem :item="item" v-else class="leftPadding" />
        </template>
      </v-list>
    </perfect-scrollbar>
  </v-navigation-drawer>
</template>
