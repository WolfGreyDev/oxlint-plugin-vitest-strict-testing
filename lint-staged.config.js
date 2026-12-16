export default {
  "*.{js,jsx,ts,tsx,mjs,cjs}": (files) => [
    `oxfmt --no-error-on-unmatched-pattern ${files.join(" ")}`,
    `oxlint --fix --quiet --no-error-on-unmatched-pattern ${files.join(" ")}`,
    `oxfmt --no-error-on-unmatched-pattern ${files.join(" ")}`,
  ],
  "*.{json,md}": (files) => [`oxfmt --no-error-on-unmatched-pattern ${files.join(" ")}`],
};
