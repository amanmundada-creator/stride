import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default tseslint.config(
  { ignores: ['dist', 'dev-dist'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    // The journal/AI wall. The AI layer may only import from src/ai and src/shared.
    files: ['src/ai/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['**/journal', '**/journal/**'], message: 'The AI layer must never import the journal module.' },
          { group: ['**/db', '**/db/**'], message: 'The AI layer gets data passed in. It has no database access.' },
          { group: ['**/features/**', '**/app/**', '**/ui/**'], message: 'The AI layer may only import from src/ai and src/shared.' },
        ],
      }],
    },
  },
)
