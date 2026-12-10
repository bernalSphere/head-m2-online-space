/** URL d'un fichier copié dans public/content/ (tient compte du `base` de Vite). */
export function contentUrl(path: string): string {
  return (
    import.meta.env.BASE_URL +
    'content/' +
    path.split('/').map(encodeURIComponent).join('/')
  )
}
