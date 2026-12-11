export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [
      2,
      "always",
      ["feat", "fix", "chore", "docs", "refactor", "test", "ci", "security"],
    ],
    "header-max-length": [2, "always", 72],
    "subject-case": [0],
  },
};
