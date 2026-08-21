import "@testing-library/jest-dom/vitest";

const localValues = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => localValues.get(key) ?? null,
    setItem: (key: string, value: string) => { localValues.set(key, value); },
    removeItem: (key: string) => { localValues.delete(key); },
    clear: () => { localValues.clear(); },
    key: (index: number) => [...localValues.keys()][index] ?? null,
    get length() { return localValues.size; }
  } satisfies Storage
});

if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
}
