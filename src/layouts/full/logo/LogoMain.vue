<script setup lang="ts">
const logoPath = new URL('@/assets/images/logos/logo-nova.png', import.meta.url).href
</script>

<template>
  <div class="d-flex align-center">
    <!-- Imagem da logo -->
    <img :src="logoPath" alt="Logo AZViewer" height="80" />

    <!-- Nome do sistema -->
    <span class="text-h2 font-weight-medium ms-0">AZ Viewer</span>
  </div>
</template>
