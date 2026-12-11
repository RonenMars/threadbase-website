// The real createMDX() starts generating .source/ with esbuild as soon as
// next.config.ts is imported, and esbuild refuses to run under jsdom. Tests
// that import the config only read its redirects, so pass the config through.
export function createMDX(): <T>(config: T) => T {
  return (config) => config;
}
