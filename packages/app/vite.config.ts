import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // The simulation and content are local static dependencies. Ship them as
  // separate modules so app-only edits leave the large data table untouched.
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          includeDependenciesRecursively: true,
          groups: [
            { name: 'content', test: /\/packages\/content\// },
            { name: 'simulation', test: /\/packages\/core\// },
            { name: 'ui-runtime', test: /\/node_modules\/(?:react|react-dom|scheduler)\// },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    {
      name: 'allow-development-hot-reload',
      apply: 'serve',
      transformIndexHtml(html) {
        return html.replace(/<meta\s+http-equiv="Content-Security-Policy"[^>]*>/, '');
      },
    },
  ],
});
