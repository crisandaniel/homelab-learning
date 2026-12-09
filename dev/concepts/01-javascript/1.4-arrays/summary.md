# 1.4 Arrays: summary

Written by the agent from javascript.info (Arrays, Array methods, Destructuring, Rest/spread).
Every snippet was run on Node 21.

## 1. An array is an object

```js
const a = [3, 1, 2];
const b = a;        // same array, not a copy
b.push(4);
a;                  // [3, 1, 2, 4]
typeof a;           // "object"  → use Array.isArray(a) to check for an array
```

Everything from 1.3 applies: `b = a` copies the reference, `[...a]` is a **shallow** copy
(objects inside the array are still shared), `structuredClone(a)` is a deep copy.

## 2. Mutating vs. non-mutating

| Changes the original | Returns a new array/value, original untouched |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `[...arr, x]` |
| `splice(start, count)` | `slice(start, end)` |
| `sort()`, `reverse()` | `toSorted()`, `toReversed()` |
| assigning `arr[i] = x` | `map`, `filter`, `concat`, `with(i, x)` |

```js
const sp = [1, 2, 3, 4];
const removed = sp.splice(1, 2);  // sp = [1, 4], removed = [2, 3]
[1, 2, 3, 4].slice(1, 3);         // [2, 3]  (end not included)
```

More examples: watch what each one **returns**, it is often not the array.

```js
const s = [1, 2, 3];
s.push(4);      // returns 4 (the new length)   s = [1, 2, 3, 4]
s.pop();        // returns 4 (the removed item) s = [1, 2, 3]
s.unshift(0);   // returns 4 (the new length)   s = [0, 1, 2, 3]
s.shift();      // returns 0 (the removed item) s = [1, 2, 3]

const r = [1, 2, 3];
r.reverse();            // [3, 2, 1] and r is now [3, 2, 1]
[1, 2, 3].toReversed(); // [3, 2, 1], original untouched
[1, 2, 3].with(1, 9);   // [1, 9, 3], like arr[1] = 9 but on a copy

const sp2 = [1, 2, 3, 4];
sp2.splice(1, 1, "x", "y"); // removes 1 item at index 1 and inserts "x", "y"
                            // returns [2], sp2 = [1, "x", "y", 3, 4]
```

So `const newArr = arr.push(x)` is a bug: `newArr` is a number.

**Why it matters:** React compares the old and new state by reference. `state.push(x)` keeps the
same array, so React does not see a change. Use `[...state, x]`, `filter`, `map`, `toSorted`.

## 3. The methods you will use every day

```js
const nums = [1, 2, 3, 4];
nums.map(x => x * 2);          // [2, 4, 6, 8]       one result per element
nums.filter(x => x % 2 === 0); // [2, 4]             only elements where the callback is true
nums.find(x => x > 2);         // 3                  first match, or undefined
nums.findIndex(x => x > 2);    // 2                  index of first match, or -1
nums.some(x => x > 3);         // true               at least one
nums.every(x => x > 0);        // true               all
nums.includes(2);              // true
nums.reduce((acc, x) => acc + x, 0); // 10           folds the array into one value
nums.forEach(x => x);          // undefined          only for side effects, returns nothing
```

### The callback parameters

Every method above calls your callback **once per element** and passes it three arguments.
You write only the ones you need:

```js
arr.map((element, index, array) => ...)
//        │        │      └─ the whole array (rarely used)
//        │        └─ position: 0, 1, 2 ...
//        └─ the current element

["a", "b"].map((el, i, arr) => `${i}:${el}/${arr.length}`); // ["0:a/2", "1:b/2"]
["ana", "bob"].map((name, i) => ({ id: i + 1, name }));     // [{ id: 1, name: "ana" }, { id: 2, name: "bob" }]
[5, 12, 8].filter((n, i) => i > 0);                         // [12, 8]  (skip the first)
```

`reduce` is the exception: it gets **four**, with the accumulator first:

```js
arr.reduce((acc, element, index, array) => newAcc, initial)
```

### `map` / `filter` step by step

```js
[5, 12, 8, 3].map(n => n > 6)
```

| Step | `n` | Callback returns | Result so far |
|---|---|---|---|
| 0 | 5 | `false` | `[false]` |
| 1 | 12 | `true` | `[false, true]` |
| 2 | 8 | `true` | `[false, true, true]` |
| 3 | 3 | `false` | `[false, true, true, false]` |

`filter` with the same callback keeps the **element** (not the `true`/`false`) when the callback
returns `true`: → `[12, 8]`.

### `find` / `some` / `every` stop early

They stop at the first element that decides the answer:

```js
[5, 12, 8, 3].find(n => n > 6);
// checks 5 → false, checks 12 → true → returns 12. 8 and 3 are never checked.

[5, 12, 8].some(n => n > 6);
// checks 5 → false, 12 → true → returns true (one is enough)

[5, 12, 8].every(n => n > 6);
// checks 5 → false → returns false (one failure is enough)
```

### `reduce` step by step

`acc` starts as `initial`. For each element, whatever the callback **returns** becomes the new
`acc`. After the last element, `reduce` returns `acc`.

```js
[10, 20, 30].reduce((acc, x) => acc + x, 0);
```

| Step (index) | `acc` going in | `x` | Callback returns = next `acc` |
|---|---|---|---|
| 0 | `0` (initial) | 10 | 10 |
| 1 | 10 | 20 | 30 |
| 2 | 30 | 30 | 60 → final result |

**Without `initial`**, the first element becomes `acc` and the loop starts at index 1:

```js
[10, 20, 30].reduce((acc, x) => acc + x);
// step 1: acc = 10 (element 0), x = 20 → 30
// step 2: acc = 30, x = 30 → 60
```

Same result here, but on an empty array there is no first element, so it throws
`TypeError: Reduce of empty array with no initial value`. **Always pass `initial`.**

### `reduce` examples: one array → any kind of value

The type of `initial` tells you what you are building.

```js
// number: maximum
[3, 9, 4].reduce((max, x) => (x > max ? x : max), -Infinity);   // 9

// object: count occurrences
["a", "b", "a", "c", "a"].reduce((acc, x) => {
  acc[x] = (acc[x] || 0) + 1;
  return acc;                                                     // don't forget this
}, {});                                                           // { a: 3, b: 1, c: 1 }

// object: index a list by id (handy for lookups)
[{ id: 1, name: "Ana" }, { id: 2, name: "Bob" }]
  .reduce((acc, u) => ({ ...acc, [u.id]: u }), {});
// { 1: { id: 1, name: "Ana" }, 2: { id: 2, name: "Bob" } }

// array: flatten
[[1, 2], [3], [4, 5]].reduce((acc, x) => [...acc, ...x], []);    // [1, 2, 3, 4, 5]

// array: filter + map in one pass
[1, 2, 3, 4].reduce((acc, x) => (x % 2 === 0 ? [...acc, x * 10] : acc), []); // [20, 40]
```

Step by step for the "count occurrences" example:

| Step | `acc` going in | `x` | `acc` after |
|---|---|---|---|
| 0 | `{}` | "a" | `{ a: 1 }` |
| 1 | `{ a: 1 }` | "b" | `{ a: 1, b: 1 }` |
| 2 | `{ a: 1, b: 1 }` | "a" | `{ a: 2, b: 1 }` |
| 3 | `{ a: 2, b: 1 }` | "c" | `{ a: 2, b: 1, c: 1 }` |
| 4 | `{ a: 2, b: 1, c: 1 }` | "a" | `{ a: 3, b: 1, c: 1 }` |

When the code is easier to read as `filter` + `map`, prefer that. `reduce` is for when you need to
build something else (a total, an object, a grouped result).

Chaining is normal: `orders.filter(o => o.status === "paid").map(o => o.amount)`.

## 4. The `sort` trap

```js
[10, 1, 2].sort();                // [1, 10, 2]   compared as strings: "10" < "2"
[10, 1, 2].sort((a, b) => a - b); // [1, 2, 10]   negative → a first, positive → b first
```

`sort` also mutates. Use `toSorted(compare)` when you need a new array.

How the compare function decides, for one pair `(a, b)`:

| `compare(a, b)` returns | Order |
|---|---|
| negative | `a` before `b` |
| positive | `b` before `a` |
| `0` | keep as they are |

You don't need to trace the whole sort: the engine picks which pairs to compare. Just remember:
`a - b` → ascending, `b - a` → descending.

```js
const orders = [{ n: "ana", a: 10 }, { n: "bob", a: 5 }, { n: "cris", a: 7 }];
orders.toSorted((x, y) => x.a - y.a).map(o => o.n);  // ["bob", "cris", "ana"]   ascending
orders.toSorted((x, y) => y.a - x.a).map(o => o.n);  // ["ana", "cris", "bob"]   descending
// one pair: x = ana (10), y = bob (5) → y.a - x.a = -5 → negative → ana stays before bob
```

Strings: the default sort compares character codes, so uppercase comes before lowercase.
Use `localeCompare` for a human order:

```js
["bob", "ana", "Cris"].toSorted();                              // ["Cris", "ana", "bob"]
["bob", "ana", "Cris"].toSorted((a, b) => a.localeCompare(b));  // ["ana", "bob", "Cris"]
```

## 5. Destructuring

Destructuring = "take values out of an array or object and put them in variables", in one line.
The left side is a **pattern**; the right side is the data.

### Arrays: matched by **position**

Start simple:

```js
const [a, b] = [10, 20];
// same as: const a = arr[0]; const b = arr[1];
// a = 10, b = 20
```

Now all the features at once:

```js
const [first, , third = "def", ...rest] = [1, 2];
```

Line up the pattern with the array, position by position:

| Position | Pattern | Value in `[1, 2]` | Result |
|---|---|---|---|
| 0 | `first` | `1` | `first = 1` |
| 1 | *(empty, between the commas)* | `2` | skipped, no variable |
| 2 | `third = "def"` | nothing → `undefined` | default used: `third = "def"` |
| 3+ | `...rest` | nothing left | `rest = []` |

With a longer array, `const [first, , third = "def", ...rest] = [1, 2, 3, 4, 5]` gives
`first = 1`, `third = 3` (no default needed), `rest = [4, 5]`.

### Objects: matched by **key name**, not position

```js
const { name, city } = { name: "Ana", city: "Cluj" };
// same as: const name = obj.name; const city = obj.city;
```

All the features at once:

```js
const { name: userName, age = 30, ...others } = { name: "Ana", city: "Cluj", zip: 1 };
```

| Pattern | What it does | Result |
|---|---|---|
| `name: userName` | read key `name`, store it in a variable called `userName` | `userName = "Ana"` (there is **no** `name` variable) |
| `age = 30` | read key `age`; the object has none → `undefined` → default | `age = 30` |
| `...others` | every key not taken above | `others = { city: "Cluj", zip: 1 }` |

Read `name: userName` as "key `name` **goes into** `userName`".

### Swap two variables

```js
let x = 1, y = 2;
[x, y] = [y, x];
// right side is built first: [2, 1]
// then destructured by position: x = 2, y = 1
```

Defaults apply only when the value is `undefined` (not `null`).
In function parameters: `function show({ name, age = 30 }) { ... }`. You will see this in every
React component (`function Card({ title, children })`).

## 6. Rest vs. spread: same `...`, opposite jobs

Rule of thumb: `...` on the **receiving** side = rest (collects many → one);
on the **giving** side = spread (expands one → many).

### Rest in function parameters

Collects "all the remaining arguments" into a real array. It must be the **last** parameter.

```js
function f(a, b, ...others) {
  return [a, b, others];
}
f(1);           // [1, undefined, []]       others is always an array, empty if nothing is left
f(1, 2, 3, 4);  // [1, 2, [3, 4]]
```

How `f(1, 2, 3, 4)` is matched:

| Parameter | Gets |
|---|---|
| `a` | 1 |
| `b` | 2 |
| `...others` | everything left → `[3, 4]` |

```js
function sum(...nums) {
  return nums.reduce((acc, x) => acc + x, 0);
}
sum(1, 2, 3);   // 6   nums = [1, 2, 3]
sum();          // 0   nums = []  (initial value saves us)

function logAll(label, ...items) {
  return items.map(i => `${label}: ${i}`);
}
logAll("x", "a", "b");  // ["x: a", "x: b"]
```

### Rest in destructuring

Same idea, on the left of `=`:

```js
const [head, ...tail] = [1, 2, 3];        // head = 1, tail = [2, 3]

const { password, ...safe } = { id: 1, name: "Ana", password: "x" };
// safe = { id: 1, name: "Ana" }  → a common way to drop a field before sending an object
```

### Spread in function calls

Expands an array into separate arguments:

```js
function add(x, y, z) { return x + y + z; }
add(...[1, 2, 3]);          // 6   same as add(1, 2, 3)
Math.max(...[1, 5, 3]);     // 5   Math.max wants separate numbers, not an array
```

### Spread in array literals

```js
const a1 = [1, 2], a2 = [3];
[0, ...a1, ...a2, 4];       // [0, 1, 2, 3, 4]   combine
[...a1];                    // [1, 2]            shallow copy
[...a1, 5];                 // [1, 2, 5]         "push" without changing a1
[..."abc"];                 // ["a", "b", "c"]   works on anything iterable (strings too)
[...new Set([1, 1, 2])];    // [1, 2]            remove duplicates
```

### Spread in object literals

Copies the keys of one object into a new one. **Later keys win.**

```js
{ a: 1, ...{ a: 2 } };      // { a: 2 }   spread comes later, so its a wins
{ ...{ a: 2 }, a: 1 };      // { a: 1 }   a: 1 comes later, so it wins

const user = { name: "Ana", address: { city: "Cluj" } };
const u2 = { ...user, name: "Bob" };
// u2 = { name: "Bob", address: { city: "Cluj" } }
// u2.address === user.address → true (shallow: the nested object is shared)
```

Step by step for `{ ...user, name: "Bob" }`:

1. Start with an empty new object `{}`.
2. `...user` copies `name: "Ana"` and `address: <same reference>`.
3. `name: "Bob"` overwrites `name`.

This is the pattern for updating React state: copy, then overwrite what changed.

## Traps worth knowing

- `["1", "2", "3"].map(parseInt)` → `[1, NaN, NaN]`: `map` passes `(element, index)`, and
  `parseInt` takes the index as the radix. Use `map(Number)` or `map(s => parseInt(s, 10))`.
- `[NaN].includes(NaN)` is `true`, but `[NaN].indexOf(NaN)` is `-1`.
- `Object.groupBy(list, item => key)` (Node 21+) groups into an object of arrays. Nice to know;
  `reduce` does the same job.
