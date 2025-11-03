const MainRoutes = {
  path: '/main',
  meta: {
    requiresAuth: true
  },
  redirect: '/main/dashboard/default',
  component: () => import('@/layouts/full/FullLayout.vue'),
  children: [
    {
      name: 'LandingPage',
      path: '/',
      component: () => import('@/views/dashboards/default/DefaultDashboard.vue')
    },
    {
      name: 'Default',
      path: '/dashboard/default',
      component: () => import('@/views/dashboards/default/DefaultDashboard.vue')
    },

    {
      path: '/usuarios',
      name: 'ListaUsuarios',
      component: () => import('@/views/usuarios/Usuarios.vue')
    },

    {
      path: '/depositos',
      name: 'Depositos',
      component: () => import('@/views/depositos/Depositos.vue')
    },

    {
      path: '/depositos/:id',
      name: 'VisualizacaoDeposito',
      component: () => import('@/views/visualizacao/VisualizadorDeposito.vue')
    },

    // Rotas hierárquicas para navegação entre níveis
    {
      path: '/depositos/:depositoId/rua/:ruaId',
      name: 'VisualizacaoRua',
      component: () => import('@/views/visualizacao/VisualizadorRua.vue')
    },

    {
      path: '/depositos/:depositoId/predio/:predioId',
      name: 'VisualizacaoPredio',
      component: () => import('@/views/visualizacao/VisualizadorPredio.vue')
    },

    {
      path: '/depositos/:depositoId/apartamento/:apartamentoId',
      name: 'VisualizacaoApartamento',
      component: () => import('@/views/visualizacao/VisualizadorApartamento.vue')
    },

    {
      path: '/ruas',
      name: 'Ruas',
      component: () => import('@/views/ruas/Ruas.vue')
    },

     {
       path: '/predios',
       name: 'Predios',
       component: () => import('@/views/predios/Predios.vue')
     },

     {
       path: '/andares',
       name: 'Andares',
       component: () => import('@/views/andares/Andares.vue')
     },

     {
       path: '/apartamentos',
       name: 'Apartamentos',
       component: () => import('@/views/apartamentos/Apartamentos.vue')
     },

     {
       path: '/produtos',
       name: 'Produtos',
       component: () => import('@/views/produtos/Produtos.vue')
     },

     {
       path: '/movimentacoes',
       name: 'Movimentacoes',
       component: () => import('@/views/movimentacoes/Movimentacoes.vue')
     },

     {
       path: '/estoque',
       name: 'Estoque',
       component: () => import('@/views/estoque/Estoque.vue')
     },

     {
       path: '/alertas',
       name: 'Alertas',
       component: () => import('@/views/alertas/Alertas.vue')
     },

     {
       path: '/integracoes',
       name: 'Integracoes',
       component: () => import('@/views/integracoes/Integracoes.vue')
     },

     // Página de Teste - Protótipo Porta-Pallet
     {
       path: '/teste/porta-pallet',
       name: 'TestePortaPallet',
       component: () => import('@/views/teste/PortaPalletPrototipo.vue')
     }

  ]
};

export default MainRoutes;
