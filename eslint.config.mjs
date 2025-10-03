
import js from "@eslint/js";
import globals from "globals";
import pluginReact from "eslint-plugin-react";
import pluginPrettier from "eslint-plugin-prettier";
import prettierConfig from "eslint-config-prettier";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    files: ["**/*.{js,mjs,cjs,jsx}"],
    ignores: ["node_modules", "build", "dist"],

    languageOptions: {
      globals: globals.browser,
      ecmaVersion: "latest",
      sourceType: "module",
    },

    plugins: {
      react: pluginReact,
      prettier: pluginPrettier,
    },

    extends: [
      js.configs.recommended,               
      pluginReact.configs.flat.recommended, 
      prettierConfig,                       
    ],

    rules: {
      "prettier/prettier": "warn",                 
      "no-unused-vars": ["warn", { argsIgnorePattern: "^_" }], 
      "react/react-in-jsx-scope": "off",           
    },
  },
]);
