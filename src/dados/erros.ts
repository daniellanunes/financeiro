/** Carrega as mensagens do Firebase só quando preciso, para a demonstração continuar leve. */
export const explicarSeguro = async (e: unknown) => (await import('./firebase')).explicar(e)
