declare module "bun:test" {
  type Matchers = {
    toBe(value: unknown): void;
    toEqual(value: unknown): void;
    toBeTruthy(): void;
    not: Pick<Matchers, "toBe">;
    rejects: { toMatchObject(value: object): Promise<void> };
  };
  export function expect(value: unknown): Matchers;
  export const mock: { module(name: string, factory: () => Record<string, unknown>): void };
  export function test(name: string, callback: () => void | Promise<void>): void;
}
