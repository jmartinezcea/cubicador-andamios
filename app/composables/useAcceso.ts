export function useAcceso() {
  const autenticado = useState<boolean | null>('acceso-ok', () => null)

  async function comprobar() {
    try {
      const pedir = import.meta.server ? useRequestFetch() : $fetch
      await pedir('/api/auth/sesion')
      autenticado.value = true
    }
    catch {
      autenticado.value = false
    }
  }

  async function ingresar(clave: string) {
    await $fetch('/api/auth/login', { method: 'POST', body: { clave } })
    autenticado.value = true
  }

  async function salir() {
    await $fetch('/api/auth/logout', { method: 'POST' })
    autenticado.value = false
  }

  return { autenticado, comprobar, ingresar, salir }
}
