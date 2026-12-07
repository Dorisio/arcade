import js from '@eslint/js'

export default [
  {
    ignores: [
      'node_modules',
      'dist',
      '.next',
      'build',
      'out',
      'coverage',
      '.git',
      '.vscode',
      '.idea',
      '*.lock',
      '*.log',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'app/**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'module',
      globals: {
        console: 'readonly',
        process: 'readonly',
      },
    },
    rules: {
      ...js.configs.recommended.rules,
    },
  },
]
