import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
export default [
  { ignores: ['dist/**', 'node_modules/**', 'coverage/**', 'qa/**'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser, sourceType: 'module', parserOptions:{ecmaFeatures:{jsx:true}} },
    plugins: { '@typescript-eslint': tseslint.plugin, react },
    rules: {
      'react/jsx-no-duplicate-props': 'error',
      'react/no-danger-with-children': 'error',
      'no-debugger': 'error',
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-constant-binary-expression': 'error',
      'no-fallthrough': 'error',
      'no-unsafe-finally': 'error',
      '@typescript-eslint/no-duplicate-enum-values': 'error',
      '@typescript-eslint/no-misused-new': 'error'
    }
  }
];
