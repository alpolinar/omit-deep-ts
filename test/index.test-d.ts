import { describe, expectTypeOf, it } from "vitest";
import * as barrel from "../src/index";
import { omitDeep } from "../src/omit-deep";
import type { DeepKeys, KeySuggestion, OmitDeep } from "../src/types";

interface CircularNode {
  a: number;
  name: string;
  next?: CircularNode;
}

interface ExpectedCircularNode {
  name: string;
  next?: ExpectedCircularNode;
}

describe("OmitDeep", () => {
  it("omits single and multiple keys from flat objects", () => {
    expectTypeOf<OmitDeep<{ a: number; b: string; c: boolean }, "a">>().toEqualTypeOf<{
      b: string;
      c: boolean;
    }>();
    expectTypeOf<OmitDeep<{ a: number; b: string; c: boolean }, "a" | "c">>().toEqualTypeOf<{
      b: string;
    }>();
  });

  it("omits keys from deeply nested objects", () => {
    type Input = {
      a: number;
      nested: {
        a: string;
        keep: boolean;
        deeper: {
          a: bigint;
          value: number;
        };
      };
    };

    expectTypeOf<OmitDeep<Input, "a">>().toEqualTypeOf<{
      nested: {
        keep: boolean;
        deeper: {
          value: number;
        };
      };
    }>();
  });

  it("preserves readonly and optional modifiers under exactOptionalPropertyTypes", () => {
    expectTypeOf<OmitDeep<{ a: number; readonly b?: string }, "a">>().toEqualTypeOf<{
      readonly b?: string;
    }>();
    expectTypeOf<OmitDeep<{ a: number; c?: string | undefined }, "a">>().toEqualTypeOf<{
      c?: string | undefined;
    }>();
    expectTypeOf<OmitDeep<{ a: number; nested?: { a: number; b: string } }, "a">>().toEqualTypeOf<{
      nested?: { b: string };
    }>();
    expectTypeOf<OmitDeep<{ a: number; nested?: { a: number; b?: string } }, "a">>().toEqualTypeOf<{
      nested?: { b?: string };
    }>();

    const exactOptional: OmitDeep<{ a: number; readonly b?: string }, "a"> = {};
    // @ts-expect-error exact optional property must not widen to string | undefined
    const widenedOptional: OmitDeep<{ a: number; readonly b?: string }, "a"> = { b: undefined };
    const nestedWidened: OmitDeep<{ a: number; nested?: { a: number; b?: string } }, "a"> = {
      // @ts-expect-error nested exact optional property must not widen to string | undefined
      nested: { b: undefined },
    };
    const explicitUndefined: OmitDeep<{ a: number; c?: string | undefined }, "a"> = {
      c: undefined,
    };

    expectTypeOf(exactOptional).toEqualTypeOf<{ readonly b?: string }>();
    expectTypeOf(widenedOptional).toEqualTypeOf<{ readonly b?: string }>();
    expectTypeOf(nestedWidened).toEqualTypeOf<{ nested?: { b?: string } }>();
    expectTypeOf(explicitUndefined).toEqualTypeOf<{ c?: string | undefined }>();
  });

  it("handles mutable arrays, readonly arrays, nested arrays, and tuples", () => {
    expectTypeOf<OmitDeep<Array<{ a: number; b: string }>, "a">>().toEqualTypeOf<
      Array<{ b: string }>
    >();
    expectTypeOf<OmitDeep<readonly { a: number; b: string }[], "a">>().toEqualTypeOf<
      readonly { b: string }[]
    >();
    expectTypeOf<OmitDeep<Array<Array<{ a: number; b: string }>>, "a">>().toEqualTypeOf<
      Array<Array<{ b: string }>>
    >();
    expectTypeOf<
      OmitDeep<[{ a: number; b: string }, { a: boolean; c: number }], "a">
    >().toEqualTypeOf<[{ b: string }, { c: number }]>();
    expectTypeOf<OmitDeep<readonly [{ a: number; b: string }, string], "a">>().toEqualTypeOf<
      readonly [{ b: string }, string]
    >();
    expectTypeOf<
      OmitDeep<[{ a: number; b: string }, { a: number; c: boolean }?], "a">
    >().toEqualTypeOf<[{ b: string }, { c: boolean }?]>();
    expectTypeOf<OmitDeep<[string, ...Array<{ a: number; b: string }>], "a">>().toEqualTypeOf<
      [string, ...Array<{ b: string }>]
    >();
    expectTypeOf<OmitDeep<[], "a">>().toEqualTypeOf<[]>();
  });

  it("distributes over unions and nullable unions", () => {
    type Union = { a: number; b: string } | { a: number; c: boolean };
    expectTypeOf<OmitDeep<Union, "a">>().toEqualTypeOf<{ b: string } | { c: boolean }>();

    type Nullable = { a: number; b: string } | null | undefined;
    expectTypeOf<OmitDeep<Nullable, "a">>().toEqualTypeOf<{ b: string } | null | undefined>();
  });

  it("preserves index signatures", () => {
    expectTypeOf<OmitDeep<Record<string, unknown>, "a">>().toEqualTypeOf<Record<string, unknown>>();
    expectTypeOf<OmitDeep<Record<string, { a: number; b: string }>, "a">>().toEqualTypeOf<
      Record<string, { b: string }>
    >();
  });

  it("handles circular interfaces without TS2589", () => {
    type Omitted = OmitDeep<CircularNode, "a">;

    expectTypeOf<Omitted>().toEqualTypeOf<ExpectedCircularNode>();
    expectTypeOf<"a">().not.toExtend<keyof Omitted>();
    expectTypeOf<Omitted["name"]>().toEqualTypeOf<string>();
    expectTypeOf<Omitted["next"]>().toEqualTypeOf<ExpectedCircularNode | undefined>();
  });

  it("leaves NonTraversable types unchanged", () => {
    type Fn = (x: number) => string;
    type AbstractCtor = abstract new (x: number) => object;

    expectTypeOf<OmitDeep<string, "a">>().toEqualTypeOf<string>();
    expectTypeOf<OmitDeep<number, "a">>().toEqualTypeOf<number>();
    expectTypeOf<OmitDeep<boolean, "a">>().toEqualTypeOf<boolean>();
    expectTypeOf<OmitDeep<bigint, "a">>().toEqualTypeOf<bigint>();
    expectTypeOf<OmitDeep<symbol, "a">>().toEqualTypeOf<symbol>();
    expectTypeOf<OmitDeep<null, "a">>().toEqualTypeOf<null>();
    expectTypeOf<OmitDeep<undefined, "a">>().toEqualTypeOf<undefined>();
    expectTypeOf<OmitDeep<Fn, "a">>().toEqualTypeOf<Fn>();
    expectTypeOf<OmitDeep<AbstractCtor, "a">>().toEqualTypeOf<AbstractCtor>();
    expectTypeOf<OmitDeep<Date, "a">>().toEqualTypeOf<Date>();
    expectTypeOf<OmitDeep<RegExp, "a">>().toEqualTypeOf<RegExp>();
  });

  it("handles unknown and never", () => {
    expectTypeOf<OmitDeep<unknown, "a">>().toEqualTypeOf<unknown>();
    expectTypeOf<OmitDeep<never, "a">>().toEqualTypeOf<never>();
  });

  it("supports non-string PropertyKey values", () => {
    const sym = Symbol("secret");
    type Input = {
      [sym]: string;
      0: number;
      1: string;
      keep: boolean;
    };

    expectTypeOf<OmitDeep<Input, typeof sym | 0>>().toEqualTypeOf<{
      1: string;
      keep: boolean;
    }>();
  });

  it("handles no-op omissions and empty objects", () => {
    expectTypeOf<OmitDeep<{ a: number; b: string }, never>>().toEqualTypeOf<{
      a: number;
      b: string;
    }>();
    expectTypeOf<OmitDeep<{ a: number; b: string }, "missing">>().toEqualTypeOf<{
      a: number;
      b: string;
    }>();
    expectTypeOf<OmitDeep<Record<never, never>, "a">>().toEqualTypeOf<Record<never, never>>();
  });

  it("preserves nested NonTraversable fields and distinguishes class constructors from instances", () => {
    class Example {
      a = 1;
      b = "keep";
    }

    type Input = {
      a: number;
      date: Date;
      regex: RegExp;
      fn: (x: number) => void;
      Ctor: new (x: number) => object;
    };

    expectTypeOf<OmitDeep<Input, "a">>().toEqualTypeOf<{
      date: Date;
      regex: RegExp;
      fn: (x: number) => void;
      Ctor: new (x: number) => object;
    }>();
    expectTypeOf<OmitDeep<typeof Example, "a">>().toEqualTypeOf<typeof Example>();
    expectTypeOf<OmitDeep<Example, "a">>().toEqualTypeOf<{ b: string }>();
  });
});

describe("DeepKeys", () => {
  it("extracts keys from flat, nested, and optional nested objects", () => {
    type Input = {
      a: number;
      nested: {
        b: string;
        deeper?: {
          c: boolean;
        };
      };
    };

    expectTypeOf<DeepKeys<Input>>().toEqualTypeOf<"a" | "nested" | "b" | "deeper" | "c">();
  });

  it("extracts keys from mutable arrays, readonly arrays, and tuples", () => {
    type ArrayInput = {
      items: Array<{ id: number; meta: { tag: string } }>;
    };
    type ReadonlyArrayInput = {
      items: readonly { id: number; label: string }[];
    };
    type TupleInput = [{ first: number }, { second: string }];

    expectTypeOf<DeepKeys<ArrayInput>>().toEqualTypeOf<"items" | "id" | "meta" | "tag">();
    expectTypeOf<DeepKeys<ReadonlyArrayInput>>().toEqualTypeOf<"items" | "id" | "label">();
    expectTypeOf<DeepKeys<TupleInput>>().toEqualTypeOf<"first" | "second">();
  });

  it("handles circular interfaces without TS2589 and respects depth parameter D", () => {
    expectTypeOf<DeepKeys<CircularNode>>().toEqualTypeOf<"a" | "name" | "next">();
    expectTypeOf<
      DeepKeys<{ a: number; nested: { b: string; deeper: { c: boolean } } }, 0>
    >().toEqualTypeOf<"a" | "nested">();
    expectTypeOf<
      DeepKeys<{ a: number; nested: { b: string; deeper: { c: boolean } } }, 1>
    >().toEqualTypeOf<"a" | "nested" | "b" | "deeper">();
  });

  it("clamps out-of-range depths cleanly to never without TS2589", () => {
    expectTypeOf<DeepKeys<{ a: number; nested: { b: string } }, 12>>().toEqualTypeOf<
      "a" | "nested"
    >();
    expectTypeOf<DeepKeys<{ a: number; nested: { b: string } }, -1>>().toEqualTypeOf<
      "a" | "nested"
    >();
    expectTypeOf<DeepKeys<{ a: number; nested: { b: string } }, number>>().toEqualTypeOf<
      "a" | "nested"
    >();
    expectTypeOf<DeepKeys<CircularNode, 12>>().toEqualTypeOf<"a" | "name" | "next">();
    expectTypeOf<DeepKeys<CircularNode, number>>().toEqualTypeOf<"a" | "name" | "next">();
    expectTypeOf<DeepKeys<Array<{ a: number }>, 12>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<{ a: { b: { c: number } } }, 11>>().toEqualTypeOf<"a" | "b" | "c">();
  });

  it("returns string for Record<string, unknown> and unknown", () => {
    expectTypeOf<DeepKeys<Record<string, unknown>>>().toEqualTypeOf<string>();
    expectTypeOf<DeepKeys<unknown>>().toEqualTypeOf<string>();
  });

  it("returns never for NonTraversable types and never", () => {
    type Fn = (x: number) => string;

    expectTypeOf<DeepKeys<string>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<number>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<boolean>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<null>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<undefined>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<Date>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<RegExp>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<Fn>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<never>>().toEqualTypeOf<never>();
  });

  it("extracts keys from object unions and nullable object unions", () => {
    type Union = { a: number; b: string } | { a: number; c: boolean };
    type NullableUnion = { a: number; nested: { b: string } } | null | undefined;

    expectTypeOf<DeepKeys<Union>>().toEqualTypeOf<"a" | "b" | "c">();
    expectTypeOf<DeepKeys<NullableUnion>>().toEqualTypeOf<"a" | "nested" | "b">();
  });

  it("keeps property names for NonTraversable fields without leaking prototype keys", () => {
    type Input = {
      a: number;
      date: Date;
      regex: RegExp;
      fn: (x: number) => void;
      Ctor: new (x: number) => object;
    };

    expectTypeOf<DeepKeys<Input>>().toEqualTypeOf<"a" | "date" | "regex" | "fn" | "Ctor">();
  });

  it("filters out non-string keys at all nesting levels", () => {
    const sym = Symbol("secret");
    type Input = {
      a: number;
      0: string;
      [sym]: boolean;
      nested: {
        b: string;
        1: number;
      };
    };

    expectTypeOf<DeepKeys<Input>>().toEqualTypeOf<"a" | "nested" | "b">();
  });

  it("returns never for empty tuples, empty objects, and depth-0 arrays", () => {
    expectTypeOf<DeepKeys<[]>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<Record<never, never>>>().toEqualTypeOf<never>();
    expectTypeOf<DeepKeys<Array<{ a: number }>, 0>>().toEqualTypeOf<never>();
  });
});

describe("KeySuggestion", () => {
  it("accepts nested literal keys, arbitrary string literals, and dynamic strings", () => {
    type Sample = { a: number; nested: { secret: string } };
    type Suggestion = KeySuggestion<Sample>;

    const nestedKey: Suggestion = "secret";
    const arbitraryKey: Suggestion = "not-in-type";
    const dynamicKey: string = "dynamic";
    const fromDynamic: Suggestion = dynamicKey;

    expectTypeOf<Suggestion>().toEqualTypeOf<
      "a" | "nested" | "secret" | (string & Record<never, never>)
    >();
    expectTypeOf<"a">().toExtend<Suggestion>();
    expectTypeOf<"nested">().toExtend<Suggestion>();
    expectTypeOf<"secret">().toExtend<Suggestion>();
    expectTypeOf<string>().toExtend<Suggestion>();
    expectTypeOf(nestedKey).toExtend<Suggestion>();
    expectTypeOf(arbitraryKey).toExtend<Suggestion>();
    expectTypeOf(fromDynamic).toExtend<Suggestion>();
  });
});

describe("omitDeep 1.x call compatibility", () => {
  it("supports primitives, null, undefined, Date, RegExp, and functions", () => {
    const date = new Date();
    const regex = /abc/;
    const fn = () => 123;

    expectTypeOf(omitDeep(42, "a")).toEqualTypeOf<number>();
    expectTypeOf(omitDeep("hello", "a")).toEqualTypeOf<string>();
    expectTypeOf(omitDeep(false, "a")).toEqualTypeOf<boolean>();
    expectTypeOf(omitDeep(null, "a")).toEqualTypeOf<null>();
    expectTypeOf(omitDeep(undefined, "a")).toEqualTypeOf<undefined>();
    expectTypeOf(omitDeep(date, "a")).toEqualTypeOf<Date>();
    expectTypeOf(omitDeep(regex, "a")).toEqualTypeOf<RegExp>();
    expectTypeOf(omitDeep(fn, "a")).toEqualTypeOf<() => number>();
  });

  it("supports single, array, readonly tuple, variadic, mixed, and arbitrary keys", () => {
    const input = { a: 1, nested: { b: 2, c: 3 } };
    const readonlyKeys = ["a", "b"] as const;

    const single = omitDeep(input, "b");
    const arr = omitDeep(input, ["a", "b"]);
    const readonlyArr = omitDeep(input, readonlyKeys);
    const variadic = omitDeep(input, "a", "b");
    const mixed = omitDeep(input, ["a"], "b");
    const missing = omitDeep(input, "does-not-exist");

    expectTypeOf(single).toEqualTypeOf<typeof input>();
    expectTypeOf(arr).toEqualTypeOf<typeof input>();
    expectTypeOf(readonlyArr).toEqualTypeOf<typeof input>();
    expectTypeOf(variadic).toEqualTypeOf<typeof input>();
    expectTypeOf(mixed).toEqualTypeOf<typeof input>();
    expectTypeOf(missing).toEqualTypeOf<typeof input>();

    const assignedBack: typeof input = omitDeep(input, "a");
    expectTypeOf(assignedBack).toEqualTypeOf<typeof input>();
  });

  it("supports generic pass-through wrappers and dynamic string arguments", () => {
    function clean<T>(value: T): T {
      return omitDeep(value, "a", "b");
    }

    const input = { a: 1, b: 2 };
    const singleKey: string = "a";
    const mutableKeys: string[] = ["a", "b"];
    const readonlyKeys: readonly string[] = ["a", "b"];

    expectTypeOf(clean(input)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, singleKey)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, mutableKeys)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, readonlyKeys)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, singleKey, "b")).toEqualTypeOf<typeof input>();
  });

  it("supports circular inputs, empty props, spread rest args, unknown, Record, never, and readonly objects", () => {
    const node: CircularNode = { a: 1, name: "root" };
    const input = { a: 1, nested: { b: 2, c: 3 } };
    const mutableKeys: string[] = ["a", "b"];
    const readonlyKeys: readonly string[] = ["a", "b"];
    const unknownValue: unknown = input;
    const recordValue: Record<string, unknown> = input;
    const readonlyInput = { a: 1, nested: { b: 2 } } as const;
    function omitNever(value: never) {
      const result = omitDeep(value, "a");
      expectTypeOf(result).toEqualTypeOf<never>();
      return result;
    }

    expectTypeOf(omitDeep(node, "a")).toEqualTypeOf<CircularNode>();
    expectTypeOf(omitDeep(input, [])).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, "a", ...mutableKeys)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(input, "a", ...readonlyKeys)).toEqualTypeOf<typeof input>();
    expectTypeOf(omitDeep(unknownValue, "a")).toEqualTypeOf<unknown>();
    expectTypeOf(omitDeep(recordValue, "a")).toEqualTypeOf<Record<string, unknown>>();
    expectTypeOf(omitDeep(readonlyInput, "a")).toEqualTypeOf<typeof readonlyInput>();
    expectTypeOf(omitNever).toEqualTypeOf<(value: never) => never>();
  });

  it("supports annotating the result with OmitDeep<T, K> without a cast", () => {
    interface User {
      id: string;
      password: string;
      profile: {
        name: string;
        password: string;
      };
    }

    const user: User = {
      id: "1",
      password: "secret",
      profile: { name: "Ada", password: "nested-secret" },
    };

    const safeUser: OmitDeep<User, "password"> = omitDeep(user, "password");

    expectTypeOf(safeUser).toEqualTypeOf<{ id: string; profile: { name: string } }>();
    // @ts-expect-error omitted top-level key must not exist
    void safeUser.password;
    // @ts-expect-error omitted nested key must not exist
    void safeUser.profile.password;
  });
});

describe("barrel exports", () => {
  it("re-exports omitDeep and all public utility types from src/index.ts", () => {
    type Sample = { a: number; nested: { b: string } };

    expectTypeOf(barrel.omitDeep).toEqualTypeOf(omitDeep);
    expectTypeOf<barrel.DeepKeys<Sample>>().toEqualTypeOf<DeepKeys<Sample>>();
    expectTypeOf<barrel.KeySuggestion<Sample>>().toEqualTypeOf<KeySuggestion<Sample>>();
    expectTypeOf<barrel.OmitDeep<Sample, "a">>().toEqualTypeOf<OmitDeep<Sample, "a">>();
  });
});
