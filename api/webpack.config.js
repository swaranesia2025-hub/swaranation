const { NxAppWebpackPlugin } = require('@nx/webpack/app-plugin');
const { join } = require('path');

const isVercel = process.env.VERCEL === '1';

module.exports = {
  output: {
    path: join(__dirname, 'dist'),
    clean: true,
    // For Vercel serverless: export the handler function
    ...(isVercel && {
      libraryTarget: 'commonjs2',
      filename: 'main.js',
    }),
    ...(process.env.NODE_ENV !== 'production' && !isVercel && {
      devtoolModuleFilenameTemplate: '[absolute-resource-path]',
    }),
  },
  plugins: [
    new NxAppWebpackPlugin({
      target: 'node',
      compiler: 'tsc',
      // Use serverless entry point on Vercel, regular on other envs
      main: isVercel ? './src/main.serverless.ts' : './src/main.ts',
      tsConfig: './tsconfig.app.json',
      assets: ['./src/assets'],
      optimization: false,
      outputHashing: 'none',
      generatePackageJson: false,
      sourceMap: true,
    }),
  ],
};
