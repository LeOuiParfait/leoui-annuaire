# Règles du projet — leoui-annuaire

## Assets de marque (logos LeOui.net)

- Les logos officiels vivent dans `public/` et s'appellent toujours
  `logo leoui.net annuaire de mariages organisation de mariage prestataires de mariages <variante>.png`.
- Variantes en place :
  - *(sans suffixe)* — texte noir + Oui rose → fonds clairs (header, menus, sections blanches)
  - `blanc` — logo tout blanc → fonds sombres et photos (pages auth : login, signup, reset-password, coques Market)
  - `rose` — version couleur blanc + rose → fonds sombres (footer)
  - `symbole` — le cœur seul, utilisé pour le favicon (`src/app/icon.png`, `src/app/apple-icon.png`)
- **Ne jamais committer les exports bruts numérotés** (`... (1).png`, `... (2).png`…) — ce sont des
  dumps de génération. Les renommer selon la convention ci-dessus avant usage (pattern ignoré dans `.gitignore`).
- Dans le code, référencer les chemins URL-encodés (espaces → `%20`), comme les autres assets du projet
  (`/mariage%20(4).jpg`).

## Commits

- Ne jamais ajouter de trailer `Co-Authored-By` ni de mention "Generated with" dans les messages de commit.

## Commandes utiles

- Typecheck : `npx tsc --noEmit`
- Tests : `npx vitest run`
- Build : `npm run build` (réécrit `tsconfig.json` — le restaurer avant de committer)
