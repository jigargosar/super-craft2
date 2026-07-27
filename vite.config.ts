import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import devtoolsJson from 'vite-plugin-devtools-json'

export default defineConfig({
    // GitHub Pages serves this as a project site at /super-craft2/, not at
    // the domain root — asset URLs must be prefixed to match.
    base: '/super-craft2/',
    plugins: [
        tailwindcss(),
        // https://github.com/ChromeDevTools/vite-plugin-devtools-json
        // Enables Chrome DevTools to auto-connect to the local project folder as a Workspace
        devtoolsJson(),
    ],
    server: {
        watch: {
            // Vendored library source clones for reference/investigation only —
            // not part of the app, shouldn't trigger dev-server reloads.
            ignored: ['**/docs/reference/lib-src/**'],
        },
    },
})
