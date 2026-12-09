import { defineConfig } from 'vitest/config';

// Pendant le développement, le client (port 5173) et le serveur (port 3001) sont sur deux adresses.
// Le proxy fait passer les appels /api (et les connexions /ws) du client vers le serveur : le navigateur ne voit qu'une adresse.
export default defineConfig({
  server: {
    // Écoute aussi sur le réseau local : le deuxième joueur peut ouvrir http://<adresse de ce PC>:5173.
    host: true,
    proxy: {
      '/api': 'http://localhost:3001',
      // Les parties à deux passent par un WebSocket sur le même serveur.
      '/ws': { target: 'ws://localhost:3001', ws: true },
    },
  },
  test: {
    coverage: {
      // On mesure ce qui se teste sans navigateur : la logique, l'API et les utilitaires.
      // Les scènes Phaser (dessin) sont vérifiées à la main, voir docs/checklist-verification.md.
      include: ['src/game/**', 'src/api/**', 'src/net/**', 'src/ui/**'],
      reporter: ['text-summary', 'text'],
    },
  },
});
