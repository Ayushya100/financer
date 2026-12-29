const { nxE2EPreset } = require('@nx/cypress/plugins/cypress-preset');
const { defineConfig } = require('cypress');
module.exports = defineConfig({
  e2e: {
    ...nxE2EPreset(__filename, {
      cypressDir: 'src',
      webServerCommands: {
        default: process.env['CI']
          ? 'pnpm exec nx run finance-web:serve-static'
          : 'pnpm exec nx run finance-web:serve',
        production: 'pnpm exec nx run finance-web:serve-static',
      },
      ciWebServerCommand: 'pnpm exec nx run finance-web:serve-static',
      ciBaseUrl: 'http://localhost:4200',
    }),
    baseUrl: 'http://localhost:4200',
  },
});
