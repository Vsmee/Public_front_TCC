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
      component: () => import('@/views/depositos/Depositos.vue')
    },
    {
      name: 'Default',
      path: '/dashboard/default',
      component: () => import('@/views/default/DefaultDashboard.vue')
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
     }
    
  ]
};

export default MainRoutes;
