# D'une seule chaude

Proposition de site pour l'Atelier Seveno, ferronnier d'art à Pleurtuit.
Une barre sort du feu à 1 250 degrés. Le temps qu'elle refroidisse, elle devient cinq de ses œuvres.

## Voir le site sur cet ordinateur

    npm install
    npm run dev

Puis ouvrir http://localhost:5179. Pour le regarder depuis un téléphone relié au même Wi-Fi :

    npm run dev -- --host

et ouvrir sur le téléphone l'adresse « Network » qui s'affiche.

## En ligne

https://menahem121.github.io/atelier-seveno/

`npm run build` fabrique le dossier `dist` (5 Mo), un site statique. Son contenu est publié sur la branche `gh-pages`, que GitHub Pages sert telle quelle.
En cas de changement d'adresse, corriger `og:url` et `og:image` dans `index.html` : les messageries n'affichent l'aperçu qu'avec une adresse complète.
La page demande aux moteurs de recherche de ne pas la référencer (`noindex`) : c'est une proposition, pas le site officiel de l'atelier.

## Se repérer

- `src/scenes/` : une salle par fichier, dans l'ordre forge, herbes, portail, escalier, libellule, trempe, arum
- `src/core/` : moteur de rendu et matières (fer chaud, béton, eau, papier)
- `src/geo/` : géométrie du fer et des lettres
- `src/son.js` : tous les sons sont synthétisés, il n'y a aucun fichier audio
- `public/photos/`, `public/pieces/` : photos reprises du site actuel de l'atelier
- `banc.html` : banc d'essai pour regarder une salle seule, absent de la version en ligne

Toutes les photos appartiennent à l'Atelier Seveno.
