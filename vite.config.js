// relative base: the build works from any folder or static host
export default {
  base: './',
  build: { chunkSizeWarningLimit: 1200, rollupOptions: { input: ['index.html', 'listen.html'] } },
};
