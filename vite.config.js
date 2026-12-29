// Relative addresses, so the built game runs from any folder (GitHub Pages serves it from /<repository>/). town.html is the plain layout test.
export default { base: './', build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: { main: 'index.html', town: 'town.html', wire: 'wire.html' } } } };
