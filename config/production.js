const path = require('path')
const webpack = require('webpack')
const TerserPlugin = require('terser-webpack-plugin')

module.exports = {
  mode: 'production',
  output: {
    filename: '[chunkhash].[name].js',
    // A chunk that import() makes (the WebMCP polyfill). The suffix lets
    // `yarn clean` remove the chunks of an earlier build.
    chunkFilename: '[chunkhash].[name].chunk.js',
  },
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        cache: true,
        parallel: true,
        // TODO: terserOptions
      }),
    ],
  },
}
