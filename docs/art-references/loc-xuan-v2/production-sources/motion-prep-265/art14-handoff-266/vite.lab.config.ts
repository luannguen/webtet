import {defineConfig,mergeConfig} from 'vite';
import {fileURLToPath} from 'node:url';
import canonical from '../../../../../../vite.config.ts';
// Dedicated lab build; never use production index or production output directory.
export default mergeConfig(canonical,defineConfig({
 build:{outDir:fileURLToPath(new URL('../../../../../../.art14-lab-dist',import.meta.url)),emptyOutDir:false,rollupOptions:{input:fileURLToPath(new URL('../visual-resource-lab-265/index.html',import.meta.url))}}
}));
