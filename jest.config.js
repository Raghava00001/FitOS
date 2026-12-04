// Jest runs the screen (render) tests only. Pure-logic tests use the faster node:test runner (npm run test:unit).
module.exports = {
  preset: "jest-expo",
  testMatch: ["<rootDir>/src/**/__screens__/**/*.test.tsx"],
  setupFiles: ["<rootDir>/jest.setup.js"]
};
