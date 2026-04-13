Object.defineProperty(globalThis, "structuredClone", {
  value: (value) => JSON.parse(JSON.stringify(value)),
  configurable: true,
  enumerable: false,
  writable: true,
});

Object.defineProperty(globalThis, "__ExpoImportMetaRegistry", {
  value: {
    url: "http://localhost/",
  },
  configurable: true,
  enumerable: false,
  writable: true,
});
