<template>
  <v-container fluid>
    <v-row>
      <v-col cols="12">
        <v-card>
          <v-card-title>Protótipo Porta-Pallet com Konva</v-card-title>
          <v-card-subtitle>Baseado em "Imagem base.png" - Renderização vetorial fiel</v-card-subtitle>

          <v-card-text>
            <!-- Canvas Konva -->
            <v-stage
              ref="stage"
              :config="stageConfig"
            >
              <v-layer ref="layer">
                <!-- Porta-pallets renderizados -->
                <v-group
                  v-for="(apartamento, index) in apartamentos"
                  :key="index"
                  :config="{
                    x: apartamento.x,
                    y: apartamento.y
                  }"
                >
                  <template v-if="apartamento">
                    <!-- ========== VIGAS VERTICAIS AZUIS (FINAS) - Camada de fundo ========== -->
                    <!-- Viga Esquerda -->
                    <v-rect :config="{
                      x: 0,
                      y: 0,
                      width: vigaWidth,
                      height: apartamento.height,
                      fill: azulViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- Viga Direita -->
                    <v-rect :config="{
                      x: apartamento.width - vigaWidth,
                      y: 0,
                      width: vigaWidth,
                      height: apartamento.height,
                      fill: azulViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- ========== FUROS NAS VIGAS AZUIS (círculos brancos) ========== -->
                    <!-- Viga Esquerda - furos espaçados verticalmente -->
                    <v-circle
                      v-for="n in numFuros"
                      :key="`furo-esq-${n}`"
                      :config="{
                        x: vigaWidth / 2,
                        y: vigaLaranja + 10 + (n * espacamentoFuros),
                        radius: raioFuro,
                        fill: 'white',
                        stroke: 'black',
                        strokeWidth: 0.5
                      }"
                    />

                    <!-- Viga Direita - furos espaçados verticalmente -->
                    <v-circle
                      v-for="n in numFuros"
                      :key="`furo-dir-${n}`"
                      :config="{
                        x: apartamento.width - (vigaWidth / 2),
                        y: vigaLaranja + 10 + (n * espacamentoFuros),
                        radius: raioFuro,
                        fill: 'white',
                        stroke: 'black',
                        strokeWidth: 0.5
                      }"
                    />

                    <!-- ========== VIGAS HORIZONTAIS LARANJAS (MÚLTIPLAS VERSÕES) ========== -->

                    <!-- VERSÃO 1: Só linhas horizontais (sem bordas laterais) -->
                    <template v-if="estiloViga === 'v1'">
                      <!-- VIGA SUPERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: 5, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, 5, apartamento.width - vigaWidth, 5], stroke: 'black', strokeWidth: 2 }" />
                      <v-line :config="{ points: [vigaWidth, vigaLaranja + 5, apartamento.width - vigaWidth, vigaLaranja + 5], stroke: 'black', strokeWidth: 2 }" />

                      <!-- VIGA INFERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: apartamento.height - vigaLaranja - 5, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, apartamento.height - vigaLaranja - 5, apartamento.width - vigaWidth, apartamento.height - vigaLaranja - 5], stroke: 'black', strokeWidth: 2 }" />
                      <v-line :config="{ points: [vigaWidth, apartamento.height - 5, apartamento.width - vigaWidth, apartamento.height - 5], stroke: 'black', strokeWidth: 2 }" />
                    </template>

                    <!-- VERSÃO 2: Com borda completa (stroke em volta) -->
                    <template v-if="estiloViga === 'v2'">
                      <v-rect :config="{ x: vigaWidth, y: 0, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }" />
                      <v-rect :config="{ x: vigaWidth, y: apartamento.height - vigaLaranja, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }" />
                    </template>

                    <!-- VERSÃO 3: Linha única no meio -->
                    <template v-if="estiloViga === 'v3'">
                      <!-- VIGA SUPERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: 0, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, vigaLaranja / 2, apartamento.width - vigaWidth, vigaLaranja / 2], stroke: 'black', strokeWidth: 2 }" />

                      <!-- VIGA INFERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: apartamento.height - vigaLaranja, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, apartamento.height - vigaLaranja / 2, apartamento.width - vigaWidth, apartamento.height - vigaLaranja / 2], stroke: 'black', strokeWidth: 2 }" />
                    </template>

                    <!-- VERSÃO 4: Dupla linha interna (3 faixas) -->
                    <template v-if="estiloViga === 'v4'">
                      <!-- VIGA SUPERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: 0, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, vigaLaranja / 3, apartamento.width - vigaWidth, vigaLaranja / 3], stroke: 'black', strokeWidth: 1.5 }" />
                      <v-line :config="{ points: [vigaWidth, (vigaLaranja / 3) * 2, apartamento.width - vigaWidth, (vigaLaranja / 3) * 2], stroke: 'black', strokeWidth: 1.5 }" />

                      <!-- VIGA INFERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: apartamento.height - vigaLaranja, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga }" />
                      <v-line :config="{ points: [vigaWidth, apartamento.height - vigaLaranja + (vigaLaranja / 3), apartamento.width - vigaWidth, apartamento.height - vigaLaranja + (vigaLaranja / 3)], stroke: 'black', strokeWidth: 1.5 }" />
                      <v-line :config="{ points: [vigaWidth, apartamento.height - vigaLaranja + ((vigaLaranja / 3) * 2), apartamento.width - vigaWidth, apartamento.height - vigaLaranja + ((vigaLaranja / 3) * 2)], stroke: 'black', strokeWidth: 1.5 }" />
                    </template>

                    <!-- VERSÃO 5: Efeito 3D/chanfrado (gradiente simulado) -->
                    <template v-if="estiloViga === 'v5'">
                      <!-- VIGA SUPERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: 5, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }" />
                      <!-- Highlight (luz no topo) -->
                      <v-rect :config="{ x: vigaWidth + 2, y: 7, width: apartamento.width - (vigaWidth * 2) - 4, height: 3, fill: '#FF8833', opacity: 0.6 }" />
                      <!-- Shadow (sombra na base) -->
                      <v-rect :config="{ x: vigaWidth + 2, y: vigaLaranja, width: apartamento.width - (vigaWidth * 2) - 4, height: 3, fill: '#CC4400', opacity: 0.4 }" />

                      <!-- VIGA INFERIOR -->
                      <v-rect :config="{ x: vigaWidth, y: apartamento.height - vigaLaranja - 5, width: apartamento.width - (vigaWidth * 2), height: vigaLaranja, fill: laranjaViga, stroke: 'black', strokeWidth: 2 }" />
                      <!-- Highlight -->
                      <v-rect :config="{ x: vigaWidth + 2, y: apartamento.height - vigaLaranja - 3, width: apartamento.width - (vigaWidth * 2) - 4, height: 3, fill: '#FF8833', opacity: 0.6 }" />
                      <!-- Shadow -->
                      <v-rect :config="{ x: vigaWidth + 2, y: apartamento.height - 10, width: apartamento.width - (vigaWidth * 2) - 4, height: 3, fill: '#CC4400', opacity: 0.4 }" />
                    </template>

                    <!-- ========== CONECTORES DE CANTO (quadrados LARANJAS) ========== -->
                    <!-- Superior Esquerdo -->
                    <v-rect :config="{
                      x: -2,
                      y: 0,
                      width: conectorSize,
                      height: conectorSize + 6,
                      fill: laranjaViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- Superior Direito -->
                    <v-rect :config="{
                      x: apartamento.width - conectorSize + 2,
                      y: 0,
                      width: conectorSize,
                      height: conectorSize + 6,
                      fill: laranjaViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- Inferior Esquerdo -->
                    <v-rect :config="{
                      x: -2,
                      y: apartamento.height - conectorSize - 6,
                      width: conectorSize,
                      height: conectorSize + 6,
                      fill: laranjaViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- Inferior Direito -->
                    <v-rect :config="{
                      x: apartamento.width - conectorSize + 2,
                      y: apartamento.height - conectorSize - 6,
                      width: conectorSize,
                      height: conectorSize + 6,
                      fill: laranjaViga,
                      stroke: 'black',
                      strokeWidth: 2
                    }" />

                    <!-- ========== PALLET (se ocupado) ========== -->
                    <template v-if="apartamento.ocupado">
                      <!-- Corpo Principal do Pallet -->
                      <v-rect :config="{
                        x: vigaWidth + marginPallet,
                        y: vigaLaranja + marginPallet,
                        width: apartamento.width - (vigaWidth * 2) - (marginPallet * 2),
                        height: apartamento.height - (vigaLaranja * 2) - (marginPallet * 2) - alturaPezinho,
                        fill: bege,
                        stroke: 'black',
                        strokeWidth: 2
                      }" />

                      <!-- Base do Pallet (parte marrom mais escura) -->
                      <v-rect :config="{
                        x: vigaWidth + marginPallet,
                        y: apartamento.height - vigaLaranja - marginPallet - alturaPezinho - 3,
                        width: apartamento.width - (vigaWidth * 2) - (marginPallet * 2),
                        height: 3,
                        fill: '#D4AA73',
                        stroke: 'black',
                        strokeWidth: 1
                      }" />

                      <!-- ========== PEZINHOS DO PALLET (suportes na base) ========== -->
                      <!-- Calculando largura útil para distribuir os pezinhos -->
                      <template v-if="apartamento.width > 100">
                        <!-- Pezinho Esquerdo -->
                        <v-rect :config="{
                          x: vigaWidth + marginPallet + 5,
                          y: apartamento.height - vigaLaranja - marginPallet - alturaPezinho,
                          width: larguraPezinho,
                          height: alturaPezinho,
                          fill: marromPezinho,
                          stroke: 'black',
                          strokeWidth: 1.5
                        }" />

                        <!-- Pezinho Direito -->
                        <v-rect :config="{
                          x: apartamento.width - vigaWidth - marginPallet - larguraPezinho - 5,
                          y: apartamento.height - vigaLaranja - marginPallet - alturaPezinho,
                          width: larguraPezinho,
                          height: alturaPezinho,
                          fill: marromPezinho,
                          stroke: 'black',
                          strokeWidth: 1.5
                        }" />
                      </template>
                    </template>

                    <!-- ========== CÓDIGO DO APARTAMENTO ========== -->
                    <v-text :config="{
                      x: vigaWidth,
                      y: apartamento.height / 2 - 8,
                      width: apartamento.width - (vigaWidth * 2),
                      text: apartamento.codigo,
                      fontSize: 14,
                      fontFamily: 'Arial',
                      fontStyle: 'bold',
                      fill: 'black',
                      align: 'center',
                      verticalAlign: 'middle'
                    }" />
                  </template>
                </v-group>
              </v-layer>
            </v-stage>

            <!-- Controles de Teste -->
            <v-divider class="my-4"></v-divider>

            <v-row>
              <v-col cols="12" md="4">
                <h3>Estilo da Viga Laranja</h3>
                <v-radio-group v-model="estiloViga" density="compact">
                  <v-radio label="Versão 1: Só linhas horizontais (atual)" value="v1"></v-radio>
                  <v-radio label="Versão 2: Com borda completa" value="v2"></v-radio>
                  <v-radio label="Versão 3: Linha única no meio" value="v3"></v-radio>
                  <v-radio label="Versão 4: Dupla linha interna" value="v4"></v-radio>
                  <v-radio label="Versão 5: Efeito 3D/chanfrado" value="v5"></v-radio>
                </v-radio-group>
              </v-col>

              <v-col cols="12" md="4">
                <h3>Controles de Teste</h3>
                <p class="text-caption mb-2">Marque para exibir pallets com pezinhos</p>
                <v-switch
                  v-for="(apt, idx) in apartamentos.slice(0, 6)"
                  :key="idx"
                  v-model="apt.ocupado"
                  :label="`${apt.codigo} - ${apt.ocupado ? 'Ocupado' : 'Vazio'}`"
                  color="primary"
                  density="compact"
                ></v-switch>
              </v-col>

              <v-col cols="12" md="4">
                <h3>Descrição das Versões</h3>
                <div class="text-caption">
                  <p><strong>V1:</strong> Linhas pretas só no topo e base (sem laterais)</p>
                  <p><strong>V2:</strong> Borda preta completa em toda a volta</p>
                  <p><strong>V3:</strong> Uma linha preta no centro horizontal</p>
                  <p><strong>V4:</strong> Duas linhas internas criando 3 faixas</p>
                  <p><strong>V5:</strong> Efeito 3D com luz/sombra</p>
                </div>

                <v-divider class="my-3"></v-divider>

                <h3>Especificações</h3>
                <p class="text-caption"><strong>Canvas:</strong> {{ stageConfig.width }}x{{ stageConfig.height }}px</p>
                <p class="text-caption"><strong>Cores:</strong> Azul {{ azulViga }}, Laranja {{ laranjaViga }}</p>
                <p class="text-caption"><strong>Viga:</strong> {{ vigaWidth }}px x {{ vigaLaranja }}px</p>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'

// ========== CONSTANTES DE DESIGN (baseadas na imagem de referência) ==========
const vigaWidth = 10           // Largura das vigas verticais azuis
const vigaLaranja = 10         // Altura das vigas horizontais laranjas
const conectorSize = 14        // Tamanho dos conectores de canto
const marginPallet = 10         // Margem entre estrutura e pallet
const alturaPezinho = 8        // Altura dos pezinhos do pallet
const larguraPezinho = 18      // Largura de cada pezinho
const numFuros = 7             // Número de furos nas vigas azuis
const espacamentoFuros = 14    // Espaçamento vertical entre furos
const raioFuro = 2             // Raio dos furos brancos

// ========== PALETA DE CORES ==========
const azulViga = '#0066FF'         // Azul das vigas verticais
const azulConector = '#003399'     // Azul escuro dos conectores
const laranjaViga = '#FF6600'      // Laranja das vigas horizontais
const bege = '#F4DDB3'             // Bege do pallet
const marromPezinho = '#D4AA73'    // Marrom dos pezinhos

// Estilo da viga laranja selecionado
const estiloViga = ref('v1')

// Configuração do Stage (Canvas)
const stageConfig = reactive({
  width: 1200,
  height: 700
})

// Dados fictícios de apartamentos para teste
// Variando tamanhos para simular diferentes configurações
const apartamentos = ref([
  {
    codigo: 'P1A',
    x: 30,
    y: 30,
    width: 170,
    height: 160,
    ocupado: false
  },
  {
    codigo: 'P2B',
    x: 220,
    y: 30,
    width: 170,
    height: 160,
    ocupado: true
  },
  {
    codigo: 'P3C',
    x: 410,
    y: 30,
    width: 170,
    height: 160,
    ocupado: false
  },
  {
    codigo: 'P4D',
    x: 600,
    y: 30,
    width: 170,
    height: 160,
    ocupado: true
  },
  {
    codigo: 'P5A',
    x: 30,
    y: 200,
    width: 120,
    height: 200,
    ocupado: false
  },
  {
    codigo: 'P5B',
    x: 170,
    y: 200,
    width: 120,
    height: 200,
    ocupado: false
  },
  {
    codigo: 'P6A',
    x: 310,
    y: 200,
    width: 230,
    height: 200,
    ocupado: true
  },
  {
    codigo: 'P7',
    x: 560,
    y: 200,
    width: 210,
    height: 200,
    ocupado: false
  },
  {
    codigo: 'P8',
    x: 790,
    y: 30,
    width: 170,
    height: 370,
    ocupado: true
  }
])
</script>

<style scoped>
.v-card {
  padding: 20px;
}
</style>
