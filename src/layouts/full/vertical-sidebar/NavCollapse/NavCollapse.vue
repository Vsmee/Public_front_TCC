<script setup>
import NavItem from '../NavItem/NavItem.vue'
import Icon from '../IconSet.vue'

const props = defineProps({ item: Object, level: Number })
</script>

<template>
  <!-- Grupo de itens com submenu -->
  <v-list-group no-action>
    <!-- Cabeçalho do grupo -->
    <template v-slot:activator="{ props }">
      <v-list-item v-bind="props" :value="item.title" rounded class="mb-1" color="secondary">
        <!-- Ícone do item -->
        <template v-slot:prepend>
          <Icon :item="item.icon" :level="level" />
        </template>
        <!-- Título do item -->
        <v-list-item-title class="mr-auto">{{ item.title }}</v-list-item-title>
        <!-- Subtítulo opcional -->
        <v-list-item-subtitle v-if="item.subCaption" class="text-caption mt-n1 hide-menu">
          {{ item.subCaption }}
        </v-list-item-subtitle>
      </v-list-item>
    </template>

    <!-- Itens filhos -->
    <template v-for="(subitem, i) in item.children" :key="i">
      <NavCollapse :item="subitem" v-if="subitem.children" :level="props.level + 1" />
      <NavItem :item="subitem" :level="props.level + 1" v-else />
    </template>
  </v-list-group>
</template>
