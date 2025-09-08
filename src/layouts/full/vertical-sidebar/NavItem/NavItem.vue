<script setup>
import Icon from '../IconSet.vue'

const props = defineProps({ item: Object, level: Number })
</script>

<template>
  <!-- Item único do menu -->
  <v-list-item
    :to="item.type === 'external' ? '' : item.to"
    :href="item.type === 'external' ? item.to : ''"
    rounded
    class="mb-1"
    color="secondary"
    :disabled="item.disabled"
    :target="item.type === 'external' ? '_blank' : ''"
  >
    <!-- Ícone -->
    <template v-slot:prepend>
      <Icon :item="props.item.icon" :level="props.level" />
    </template>

    <!-- Título -->
    <v-list-item-title>{{ item.title }}</v-list-item-title>

    <!-- Subtítulo opcional -->
    <v-list-item-subtitle v-if="item.subCaption" class="text-caption mt-n1 hide-menu">
      {{ item.subCaption }}
    </v-list-item-subtitle>

    <!-- Chip informativo -->
    <template v-slot:append v-if="item.chip">
      <v-chip
        :color="item.chipColor"
        class="sidebarchip hide-menu"
        :size="item.chipIcon ? 'small' : 'default'"
        :variant="item.chipVariant"
        :prepend-icon="item.chipIcon"
      >
        {{ item.chip }}
      </v-chip>
    </template>
  </v-list-item>
</template>
