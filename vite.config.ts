import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repositoryName =
  process.env.REPOSITORY_NAME ?? process.env.GITHUB_REPOSITORY?.split('/')[1] ?? process.env.npm_package_name ?? '';
const pagesBase = process.env.GITHUB_PAGES === 'true' ? `/${repositoryName}/` : '/';

export default defineConfig({
  // GitHub Pages hosts project sites below /REPOSITORY_NAME/.
  // Set GITHUB_PAGES=true in the workflow, or set GITHUB_REPOSITORY/REPOSITORY_NAME if needed.
  base: pagesBase,
  plugins: [react()],
  server: {
    // Private development default: bind only to localhost.
    // Public/company-network exposure requires explicit IT/admin approval.
    host: '127.0.0.1',
    port: 5173
  }
});
