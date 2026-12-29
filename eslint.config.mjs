import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [...nextVitals, { ignores: ['.next/**', '.amplify/**', 'seo-run/**', 'seo-system/**', 'public/**'] }];

export default config;
