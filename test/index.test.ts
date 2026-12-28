import { describe, expect, it, vi } from "vitest";
import { omitDeep } from "../src/omit-deep";

describe("omitDeep", () => {
  it("omits a key from flat object", () => {
    expect(omitDeep({ a: 1, b: 2 }, "a")).toEqual({ b: 2 });
  });

  it("omits keys from nested objects", () => {
    expect(omitDeep({ a: 1, nested: { a: 2, b: 3 } }, "a")).toEqual({ nested: { b: 3 } });
  });

  it("omits keys from arrays of objects", () => {
    expect(
      omitDeep(
        [
          { a: 1, b: 2 },
          { a: 3, b: 4 },
        ],
        "a",
      ),
    ).toEqual([{ b: 2 }, { b: 4 }]);
  });

  it("handles null values without throwing", () => {
    expect(omitDeep({ a: null, b: 2 }, "b")).toEqual({ a: null });
  });

  it("accepts an array of props", () => {
    expect(omitDeep({ a: 1, b: 2, c: 3 }, ["a", "b"])).toEqual({ c: 3 });
  });

  it("accepts variadic props (drop-in compat)", () => {
    expect(omitDeep({ a: 1, b: 2, c: 3 }, "a", "b")).toEqual({ c: 3 });
  });

  it("handles deeply nested arrays", () => {
    expect(
      omitDeep(
        {
          list: [
            { a: 1, b: 2 },
            { a: 3, b: 4 },
          ],
        },
        "a",
      ),
    ).toEqual({ list: [{ b: 2 }, { b: 4 }] });
  });

  it("returns non-object primitives unchanged", () => {
    expect(omitDeep(42, "a")).toBe(42);
    expect(omitDeep("hello", "a")).toBe("hello");
    expect(omitDeep(false, "a")).toBe(false);
  });

  it("handles undefined input", () => {
    expect(omitDeep(undefined, "a")).toBeUndefined();
  });

  it("handles top-level null input", () => {
    expect(omitDeep(null, "a")).toBeNull();
  });

  it("does not mutate the input or nested structures", () => {
    const nested = { a: 2, b: 3 };
    const list = [{ a: 4, c: 5 }];
    const input = { a: 1, nested, list };

    const result = omitDeep(input, "a");

    expect(result).toEqual({ nested: { b: 3 }, list: [{ c: 5 }] });
    expect(result).not.toBe(input);
    expect(result.nested).not.toBe(nested);
    expect(result.list).not.toBe(list);
    expect(result.list[0]).not.toBe(list[0]);
    expect(input).toEqual({ a: 1, nested: { a: 2, b: 3 }, list: [{ a: 4, c: 5 }] });
  });

  it("leaves built-in non-plain objects and functions untouched", () => {
    const date = new Date("2026-01-01T00:00:00.000Z");
    const regex = /abc/gi;
    const map = new Map([["a", 1]]);
    const set = new Set([1, 2]);
    const fn = () => 123;

    const result = omitDeep({ a: 1, date, regex, map, set, fn, list: [date, fn] }, "a");

    expect(result.date).toBe(date);
    expect(result.regex).toBe(regex);
    expect(result.map).toBe(map);
    expect(result.set).toBe(set);
    expect(result.fn).toBe(fn);
    expect(result.list[0]).toBe(date);
    expect(result.list[1]).toBe(fn);
  });

  it("preserves 1.x class-instance behavior by omitting keys", () => {
    class Example {
      a = 1;
      b = 2;
    }

    const result = omitDeep(new Example(), "a");
    expect(result).toEqual({ b: 2 });
  });

  it("accepts readonly prop arrays", () => {
    const keys = ["a", "b"] as const;
    expect(omitDeep({ a: 1, b: 2, c: 3 }, keys)).toEqual({ c: 3 });
  });

  it("flattens mixed array and variadic props without dropping rest args", () => {
    expect(omitDeep({ a: 1, b: 2, c: 3 }, ["a"], "b")).toEqual({ c: 3 });
  });

  it("handles empty, non-existent, and duplicate props", () => {
    const input = { a: 1, nested: { b: 2 } };
    const cloned = omitDeep(input, []);

    expect(cloned).toEqual(input);
    expect(cloned).not.toBe(input);
    expect(cloned.nested).not.toBe(input.nested);

    expect(omitDeep({ a: 1, b: 2 }, "missing")).toEqual({ a: 1, b: 2 });
    expect(omitDeep({ a: 1, b: 2, c: 3 }, ["a", "a"], "b", "a")).toEqual({ c: 3 });
  });

  it("handles direct circular object references", () => {
    const obj: Record<string, unknown> = { a: 1, b: 2 };
    obj.self = obj;

    const result = omitDeep(obj, "a");

    expect(result.b).toBe(2);
    expect("a" in result).toBe(false);
    expect(result.self).toBe(result);
    expect(obj.a).toBe(1);
    expect(obj.self).toBe(obj);
  });

  it("handles indirect circular object references", () => {
    interface CircularNode {
      a?: number;
      name: string;
      next?: CircularNode;
      back?: CircularNode;
    }

    const first: CircularNode = { a: 1, name: "first" };
    const second: CircularNode = { a: 2, name: "second", back: first };
    first.next = second;

    const result = omitDeep(first, "a");

    expect(result.name).toBe("first");
    expect("a" in result).toBe(false);
    expect(result.next?.name).toBe("second");
    expect(result.next && "a" in result.next).toBe(false);
    expect(result.next?.back).toBe(result);
  });

  it("handles direct circular array references", () => {
    const arr: unknown[] = [{ a: 1, b: 2 }];
    arr.push(arr);

    const result = omitDeep(arr, "a");

    expect(result[0]).toEqual({ b: 2 });
    expect(result[1]).toBe(result);
    expect(arr[0]).toEqual({ a: 1, b: 2 });
    expect(arr[1]).toBe(arr);
  });

  it("skips circular references inside omitted keys without throwing", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;

    expect(omitDeep({ drop: cyclic, keep: 1 }, "drop")).toEqual({ keep: 1 });
  });

  it("produces independent clones for shared non-cyclic references (DAG)", () => {
    const shared = { a: 1, b: 2 };
    const result = omitDeep({ x: shared, y: shared }, "a");

    expect(result).toEqual({ x: { b: 2 }, y: { b: 2 } });
    expect(result.x).not.toBe(result.y);
    expect(result.x).not.toBe(shared);
    expect(result.y).not.toBe(shared);
  });

  it("preserves sparse array holes and explicit undefined elements differently", () => {
    const arr = new Array<{ a: number; b: number } | undefined>(3);
    arr[0] = undefined;
    arr[2] = { a: 3, b: 4 };

    const result = omitDeep(arr, "a");

    expect(result).toHaveLength(3);
    expect(0 in result).toBe(true);
    expect(result[0]).toBeUndefined();
    expect(1 in result).toBe(false);
    expect(result[2]).toEqual({ b: 4 });
  });

  it("does not evaluate getters on omitted keys", () => {
    const getter = vi.fn(() => "secret");
    const obj: Record<string, unknown> = { keep: 1 };
    Object.defineProperty(obj, "skip", {
      enumerable: true,
      get: getter,
    });

    expect(omitDeep(obj, "skip")).toEqual({ keep: 1 });
    expect(getter).not.toHaveBeenCalled();
  });

  it("handles Object.create(null) inputs without throwing", () => {
    const input: Record<string, unknown> = Object.create(null);
    input.a = 1;
    input.b = 2;

    const result = omitDeep(input, "a");

    expect(result).toEqual({ b: 2 });
    expect("a" in result).toBe(false);
  });

  it("handles keys matching Object.prototype names", () => {
    const input = { toString: "custom", constructor: "ctor", valueOf: 42, keep: true };

    expect(omitDeep(input, "missing")).toEqual({
      toString: "custom",
      constructor: "ctor",
      valueOf: 42,
      keep: true,
    });
    expect(omitDeep(input, "toString", "constructor", "valueOf")).toEqual({ keep: true });
  });

  it("handles nested arrays of arrays", () => {
    expect(omitDeep([[{ a: 1, b: 2 }], [{ a: 3, c: 4 }]], "a")).toEqual([[{ b: 2 }], [{ c: 4 }]]);
  });

  it("handles mutual object and array circular references", () => {
    interface CyclicBox {
      a?: number;
      list?: unknown[];
    }

    const obj: CyclicBox = { a: 1 };
    const arr: unknown[] = [{ a: 2, b: 3 }, obj];
    obj.list = arr;

    const result = omitDeep(obj, "a");

    expect("a" in result).toBe(false);
    expect(Array.isArray(result.list)).toBe(true);
    expect(result.list?.[0]).toEqual({ b: 3 });
    expect(result.list?.[1]).toBe(result);
  });

  it("safely preserves or omits own __proto__ properties", () => {
    const parsed: Record<string, unknown> = JSON.parse(
      '{"__proto__":{"polluted":true,"a":1},"a":2,"b":3}',
    );

    const keptProto = omitDeep(parsed, "a");
    expect(Object.getPrototypeOf(keptProto)).toBe(Object.prototype);
    expect("polluted" in keptProto).toBe(false);
    const protoDescriptor = Object.getOwnPropertyDescriptor(keptProto, "__proto__");
    expect(protoDescriptor).toBeDefined();
    expect(keptProto.b).toBe(3);
    expect("a" in keptProto).toBe(false);
    expect(protoDescriptor?.value).toEqual({ polluted: true });
    expect(protoDescriptor?.enumerable).toBe(true);

    const omittedProto = omitDeep(parsed, "__proto__");
    expect(Object.getOwnPropertyDescriptor(omittedProto, "__proto__")).toBeUndefined();
    expect(omittedProto).toEqual({ a: 2, b: 3 });
  });
});
