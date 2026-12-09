# 1.4 Arrays: methods, destructuring, spread/rest

- **Why:** almost every piece of app code turns one list into another: API data → filtered,
  sorted, summed. React state with lists only works if you **don't mutate** the array.
- **Read:** [`summary.md`](summary.md) in this folder (written by the agent from javascript.info:
  [Arrays](https://javascript.info/array), [Array methods](https://javascript.info/array-methods),
  [Destructuring](https://javascript.info/destructuring-assignment),
  [Rest parameters and spread](https://javascript.info/rest-parameters-spread))
- **Skip:** performance of `push`/`shift`, `arr.length` tricks, `new Array(n)`, `thisArg`,
  `arguments` (old-style rest), `reduceRight`, `copyWithin`.
- **Time box:** 30–45 min

## Must understand

- [ ] Arrays are objects: assignment copies the reference; spread copies only the first level
- [ ] Which methods **change** the array (`push`, `sort`, `splice`, `reverse`) and which return a
      **new** one (`map`, `filter`, `slice`, `toSorted`, spread)
- [ ] What each method returns: `map`, `filter`, `find`, `some`/`every`, `reduce`, `forEach`
- [ ] `sort()` without a compare function sorts as **strings**
- [ ] Destructuring arrays and objects: skipping, defaults, renaming, `...rest`
- [ ] Rest (collects into an array) vs. spread (expands an array or object)

## Done when

1. Quiz passed: every "Must understand" item answered correctly.
2. `arrays.spec.js` passes, and every test has a `// why:` comment in my own words that the agent
   accepted. The spec includes `totalsByCustomer(orders)`: from a list of orders
   `{ id, customer, amount, status }` it returns the total of the **paid** orders per customer,
   without changing `orders`.

---

## What surprised me

<!-- Optional. -->
