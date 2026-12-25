import { defineConfig, devices } from '@playwright/test'

// Own ports, so that the tests never reach the development servers or their database.
// PostgreSQL and WireMock come from the e2e profile in infra/docker-compose.yml.
const FRONTEND_URL = 'http://localhost:15173'
const CASE_API_URL = 'http://localhost:18080'

const isCI = !!process.env.CI

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: FRONTEND_URL,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'case-api',
      command: './mvnw -B -ntp spring-boot:run',
      cwd: '../case-api',
      env: {
        SERVER_PORT: '18080',
        SPRING_DATASOURCE_URL: 'jdbc:postgresql://localhost:15432/saksgang',
        // brreg.base-url: Spring leaves out the dash in environment variables
        BRREG_BASEURL: 'http://localhost:18089',
      },
      url: `${CASE_API_URL}/actuator/health`,
      timeout: 180_000,
      // Maven reports why it could not start on stdout, which is hidden by default
      stdout: isCI ? 'pipe' : 'ignore',
    },
    {
      name: 'frontend',
      command: 'npm run build && npm run preview -- --port 15173 --strictPort',
      env: { CASE_API_URL },
      url: FRONTEND_URL,
    },
  ],
})
