import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const SITE = 'https://orbizo.xyz'
const DIST = 'dist'

const pages = [
  {
    path: '/inscription',
    title: 'Créer un compte Orbizo – Essai gratuit',
    description:
      'Créez votre compte Orbizo et gérez vos commandes, votre stock et vos clients au même endroit. Essayez gratuitement.',
    h1: 'Créer votre compte Orbizo',
    body: `<p>Rejoignez Orbizo pour suivre vos commandes en temps réel, gérer votre stock et voir votre chiffre d’affaires et vos bénéfices d’un coup d’œil.</p>
    <p>Essai gratuit de 7 jours, sans carte bancaire. Aucun engagement.</p>
    <p><a href="/login">Vous avez déjà un compte ? Connectez-vous</a></p>`,
  },
  {
    path: '/login',
    title: 'Connexion – Orbizo',
    description:
      'Connectez-vous à votre espace Orbizo pour suivre vos commandes, votre stock et vos clients.',
    h1: 'Connexion à Orbizo',
    body: `<p>Accédez à votre tableau de bord Orbizo : commandes, produits, clients et chiffre d’affaires.</p>
    <p><a href="/inscription">Pas encore de compte ? Essayez gratuitement</a></p>`,
  },
  {
    path: '/confidentialite',
    title: 'Politique de confidentialité – Orbizo',
    description: 'Politique de confidentialité d’Orbizo : données collectées et utilisation.',
    h1: 'Politique de confidentialité',
    body: `<p>Cette page décrit les données collectées par Orbizo et la façon dont elles sont utilisées.</p>`,
  },
  {
    path: '/conditions',
    title: 'Conditions d’utilisation – Orbizo',
    description: 'Conditions générales d’utilisation du service Orbizo.',
    h1: 'Conditions d’utilisation',
    body: `<p>Cette page présente les conditions d’utilisation du service Orbizo.</p>`,
  },
]

const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function swap(html, regex, replacement, label) {
  if (!regex.test(html)) {
    throw new Error(`prerender: balise introuvable dans dist/index.html : ${label}`)
  }
  return html.replace(regex, () => replacement)
}

const base = await readFile(join(DIST, 'index.html'), 'utf8')

for (const p of pages) {
  const url = `${SITE}${p.path}`
  let html = base
  html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${escText(p.title)}</title>`, 'title')
  html = swap(html, /<meta\s+name="description"[^>]*>/, `<meta name="description" content="${escAttr(p.description)}" />`, 'description')
  html = swap(html, /<link\s+rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`, 'canonical')
  html = swap(html, /<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${escAttr(p.title)}" />`, 'og:title')
  html = swap(html, /<meta\s+property="og:description"[^>]*>/, `<meta property="og:description" content="${escAttr(p.description)}" />`, 'og:description')
  html = swap(html, /<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`, 'og:url')
  // Retire les données structurées réservées à la page d'accueil (FAQ)
  html = html.replace(/<script[^>]*\sdata-home[^>]*>[\s\S]*?<\/script>\s*/g, '')
  html = swap(
    html,
    /<div id="root">[\s\S]*?<\/main>\s*<\/div>/,
    `<div id="root">
  <main class="static-fallback">
    <nav aria-label="Navigation principale">
      <a href="/">Orbizo</a>
      <a href="/login">Connexion</a>
      <a href="/inscription">Essai gratuit</a>
    </nav>
    <h1>${p.h1}</h1>
    ${p.body}
    <p><a href="/">Retour à l’accueil Orbizo</a></p>
    <p><a href="/confidentialite">Confidentialité</a> · <a href="/conditions">Conditions d’utilisation</a></p>
  </main>
</div>`,
    'bloc #root',
  )

  const dir = join(DIST, p.path)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'index.html'), html)
  console.log(`prerender: ${p.path} -> ${join(dir, 'index.html')}`)
}