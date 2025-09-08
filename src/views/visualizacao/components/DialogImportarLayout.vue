<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  (e: 'onClose'): void
  (e: 'onPreview', csv: string): void
}>()

const arquivoSelecionado = ref<File | null>(null)
const erro = ref('')
const arrastando = ref(false)

const aoSelecionarArquivo = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (file) {
    arquivoSelecionado.value = file
    erro.value = ''
  }
}

const aoSoltarArquivo = (event: DragEvent) => {
  event.preventDefault()
  arrastando.value = false

  const file = event.dataTransfer?.files?.[0]
  if (file) {
    arquivoSelecionado.value = file
    erro.value = ''
  }
}

const aoArrastarSobre = (event: DragEvent) => {
  event.preventDefault()
  arrastando.value = true
}

const aoSairArrasto = () => {
  arrastando.value = false
}

const lerCSV = () => {
  if (!arquivoSelecionado.value) return

  const leitor = new FileReader()

  leitor.onload = (event) => {
    const texto = event.target?.result as string

    if (!texto || texto.trim() === '') {
      erro.value = 'Arquivo CSV está vazio.'
      return
    }

    emit('onPreview', texto)
    emit('onClose')
  }

  leitor.readAsText(arquivoSelecionado.value)
}
</script>

<template>
  <v-dialog :model-value="props.open" @update:model-value="emit('onClose')" max-width="600">
    <v-card>
      <v-card-title>Importar Planta Baixa (CSV)</v-card-title>

      <v-card-text>
        <v-alert type="error" v-if="erro" class="mb-4">{{ erro }}</v-alert>

        <!-- DROPZONE -->
        <div
          class="border-dashed rounded text-center pa-6"
          :class="arrastando ? 'bg-grey-lighten-3' : 'bg-grey-lighten-5'"
          style="border: 2px dashed #ccc; cursor: pointer"
          @drop="aoSoltarArquivo"
          @dragover="aoArrastarSobre"
          @dragleave="aoSairArrasto"
          @click="$refs.inputFile?.click()"
        >
          <p class="text-subtitle-2">
            Arraste e solte um arquivo aqui<br>ou clique para selecionar
          </p>
          <p v-if="arquivoSelecionado" class="text-caption text-primary mt-2">
            Arquivo selecionado: <strong>{{ arquivoSelecionado.name }}</strong>
          </p>
        </div>

        <!-- INPUT FILE HIDDEN -->
        <input
          ref="inputFile"
          type="file"
          hidden
          @change="aoSelecionarArquivo"
          accept=".csv"
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="emit('onClose')">Cancelar</v-btn>
        <v-btn
          :disabled="!arquivoSelecionado"
          color="primary"
          @click="lerCSV"
        >
          Importar Arquivo
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
