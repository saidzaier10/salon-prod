// backend/jest.config.js
module.exports = {
  testEnvironment: "node",
  testMatch: ["**/tests/**/*.test.js"],
  setupFilesAfterEnv: [],
  collectCoverageFrom: [
    "routes/**/*.js",
    "services/**/*.js",
    "middleware/**/*.js",
    "!**/node_modules/**",
  ],
  coverageThreshold: {
    global: { lines: 70, functions: 70, branches: 60 },
  },
  // Timeout augmenté pour les tests d'intégration avec DB
  testTimeout: 15_000,
};
