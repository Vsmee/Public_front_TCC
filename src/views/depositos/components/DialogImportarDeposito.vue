<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  open: boolean
  deposito: { id: number; nome: string } | null
  onClose: () => void
  onImported: () => void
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

const lerArquivo = () => {
  if (!arquivoSelecionado.value) return

  const leitor = new FileReader()

  leitor.onload = (event) => {
    const texto = event.target?.result as string

    try {
      const dados = JSON.parse(texto)
      console.log('Conteúdo do JSON:', dados)

      // Aqui no futuro: processar dados como ruas, prédios etc.

      erro.value = '' // limpa o erro caso exista

      // Fora do try: só executa se a leitura e o JSON forem válidos
      props.onImported()
      props.onClose()
    } catch (e) {
      erro.value = 'Arquivo inválido. Verifique se é um JSON válido.'
    }
  }

  leitor.readAsText(arquivoSelecionado.value)
}


</script>

<template>
  <v-dialog :model-value="open" @update:model-value="onClose" max-width="600">
    <v-card>
      <v-card-title>Importar Estrutura para {{ deposito?.nome }}</v-card-title>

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
          accept=".json,.csv"
        />
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="onClose">Cancelar</v-btn>
        <v-btn
        :disabled="!arquivoSelecionado"
        color="primary"
        @click="lerArquivo"
        >
        Simular Importação
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>
