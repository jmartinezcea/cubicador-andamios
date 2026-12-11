export default defineNuxtRouteMiddleware(async () => {
  const { autenticado, comprobar } = useAcceso()
  if (autenticado.value !== null) return
  await comprobar()
})
