// Written by the AI mentor (1.4 concept loop). Add a `// why:` comment on each test.
const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

describe("Arrays", () => {
  describe("References and copies", () => {
    it("assignment shares the array, spread makes a new one", () => {
      const a = [3, 1, 2];
      const b = a;      // makes a new reference to a
      const c = [...a]; // while this one makes a shallow copy of a

      b.push(4); // which means this also adds 4 to a = [3,1,2,4]

      assert.deepEqual(a, [3, 1, 2, 4]);
      assert.deepEqual(c, [3, 1, 2]); // while c remains the same since it has a different reference
    });

    it("spread is shallow: objects inside are still shared", () => {
      const users = [{ name: "Ana" }];
      const copy = [...users]; // use structuredClone() for a deeper copy

      copy[0].name = "Bob"; // also users[0].name is changed because users[0] is object and has the same reference

      assert.equal(users[0].name, "Bob");
      assert.equal(copy === users, false);
    });
  });

  describe("Mutating vs. non-mutating", () => {
    it("sort changes the array and returns the same array", () => {
      const c = [3, 1, 2];
      const d = c.sort(); // c is sorted in place and d is a reference to the same object array

      assert.deepEqual(c, [1, 2, 3]);
      assert.equal(d === c, true);
    });

    it("toSorted and [...arr].sort() leave the original alone", () => {
      const c = [3, 1, 2];

      assert.deepEqual(c.toSorted(), [1, 2, 3]);
      assert.deepEqual([...c].sort(), [1, 2, 3]); // because it creates a shallow copy first with [...c]
      assert.deepEqual(c, [3, 1, 2]);
    });

    it("splice removes from the original, slice copies a part", () => {
      const arr = [1, 2, 3, 4];

      assert.deepEqual(arr.slice(1, 3), [2, 3]); // returns a new object from element with pos.1 (2) up to pos.3 (3) but without it
      assert.deepEqual(arr, [1, 2, 3, 4]); // slice returns a new object -> original stays the same

      const removed = arr.splice(1, 2); // removes in place from pos.1 (2) - 2 elements [2, 3] and returns it to a new array
      assert.deepEqual(removed, [2, 3]); 
      assert.deepEqual(arr, [1, 4]); // the original also gets modified
    });
  });

  describe("What each method returns", () => {
    const nums = [5, 12, 8, 3];

    it("map returns one result per element", () => {
      assert.deepEqual(nums.map(n => n > 6), [false, true, true, false]); // executes a function for each element and returns function result - returns a new array - original stays the same
    });

    it("filter returns only the matching elements", () => {
      assert.deepEqual(nums.filter(n => n > 6), [12, 8]); // iterates over array elements and returns an array with only the elements where the function returned true
    });

    it("find returns the first match or undefined", () => {
      assert.equal(nums.find(n => n > 6), 12); // iterate and executes a function for each element - returns the first element where the function returns true
      assert.equal(nums.find(n => n > 20), undefined); // if the function returns false for all it will return undefined
    });

    it("some / every return a boolean", () => {
      assert.equal(nums.some(n => n > 10), true); // executes a functions for each element and returns true if any of the functions returns true
      assert.equal(nums.every(n => n > 10), false); // same but if all functions return true
    });

    it("forEach returns undefined", () => {
      assert.equal(nums.forEach(n => n * 2), undefined); // forEach must have return statement else will return undefined
    });
  });

  describe("reduce", () => {
    const orders = [
      { customer: "ana", amount: 10 },
      { customer: "bob", amount: 5 },
      { customer: "ana", amount: 7 },
    ];

    it("folds the array into one value, starting from the initial value", () => {
      const totals = orders.reduce((acc, o) => { // iterate over each array element (o) and updates the acc(umulator)
        acc[o.customer] = (acc[o.customer] || 0) + o.amount; // if acc(umulator) has key [o.customer] use that value - else use 0
        return acc; // must return the acc(umulator) so that next iteration knows it's values (otherwise it will be undefined
      }, {}); // this is the initial acc(umulator) value

      assert.deepEqual(totals, { ana: 17, bob: 5 });
    });

    it("breaks when the callback forgets to return acc", () => {
      assert.throws(
        () => orders.reduce((acc, o) => {
          acc[o.customer] = (acc[o.customer] || 0) + o.amount;
          // return acc is missing so acc is undefined
        }, {}),
        TypeError,
      );
    });

    it("throws on an empty array without an initial value", () => {
      assert.equal([].reduce((acc, x) => acc + x, 0), 0); // initial acc is 0 but no array is empty so nothing to accumulate
      assert.throws(() => [].reduce((acc, x) => acc + x), TypeError); // because initial value of acc is missing
    }); 
  });

  describe("sort compare function", () => {
    it("without a compare function, numbers are sorted as strings", () => {
      assert.deepEqual([100, 25, 3, 1000].toSorted(), [100, 1000, 25, 3]); // because "100"<"1000"<"25"<"3"
    });

    it("a - b sorts ascending, b - a sorts descending", () => {
      const orders = [
        { customer: "ana", amount: 10 },
        { customer: "bob", amount: 5 },
        { customer: "cris", amount: 7 },
      ];

      const asc = orders.toSorted((a, b) => a.amount - b.amount).map(o => o.customer); // for any pair of elements [a,b] if
      // a-b>0 (switch) else keep
      // 10 vs 5: 10 - 5 > 0 -> switch -> 5, 10
      // 5 vs 7: 5 - 7 < 0 -> keep -> 5,7
      // 10 vs 7: 10 - 7 > 0 -> switch -> 7, 10
      const desc = orders.toSorted((a, b) => b.amount - a.amount).map(o => o.customer); // for any pair of elements [a,b] if
      // b-a>0 (switch) else keep 
      // 10 vs 5: 5 - 10 < 0 -> keep -> 10, 5
      // 5 vs 7: 7 - 5 > 0 -> switch -> 7, 5
      // 7 vs 10: 10 - 7 > 0 -> switch -> 10, 7

      assert.deepEqual(asc, ["bob", "cris", "ana"]);
      assert.deepEqual(desc, ["ana", "cris", "bob"]);
    });
  });

  describe("Destructuring", () => {
    it("arrays are matched by position", () => {
      const [first, , third = "def", ...rest] = [1, 2];

      assert.equal(first, 1);
      assert.equal(third, "def");
      assert.deepEqual(rest, []);
    });

    it("objects are matched by key, can rename and use defaults", () => {
      const { name: userName, age = 30, ...others } = { name: "Ana", city: "Cluj", zip: 1 };

      assert.equal(userName, "Ana");
      assert.equal(age, 30);
      assert.deepEqual(others, { city: "Cluj", zip: 1 });
    });

    it("defaults apply to undefined, not to null", () => {
      const { a = 1, b = 1 } = { a: undefined, b: null };

      assert.equal(a, 1);
      assert.equal(b, null);
    });
  });

  describe("Rest vs. spread", () => {
    it("rest collects, in parameters and in destructuring", () => {
      function summarize({ customer, amount = 0, ...rest }, ...tags) {
        return [customer, amount, rest, tags];
      }

      assert.deepEqual(
        summarize({ customer: "ana", status: "paid" }, "vip", "eu"),
        ["ana", 0, { status: "paid" }, ["vip", "eu"]],
      );
    });

    it("spread expands, in calls and in literals", () => {
      const base = [1, 5, 3];

      assert.equal(Math.max(...base), 5);
      assert.deepEqual([...base, 9], [1, 5, 3, 9]);
      assert.deepEqual({ ...{ a: 1, b: 2 }, b: 3 }, { a: 1, b: 3 });
    });
  });

  describe("Done when: totalsByCustomer(orders)", () => {
    function totalsByCustomer(orders) {
      return orders
        .filter(o => o.status === "paid")
        .reduce((acc, o) => ({ ...acc, [o.customer]: (acc[o.customer] || 0) + o.amount }), {});
    }

    const makeOrders = () => [
      { id: 1, customer: "ana", amount: 10, status: "paid" },
      { id: 2, customer: "bob", amount: 5, status: "pending" },
      { id: 3, customer: "ana", amount: 7, status: "paid" },
      { id: 4, customer: "cris", amount: 20, status: "paid" },
      { id: 5, customer: "bob", amount: 8, status: "paid" },
    ];

    it("sums only paid orders, per customer", () => {
      assert.deepEqual(totalsByCustomer(makeOrders()), { ana: 17, cris: 20, bob: 8 });
    });

    it("returns an empty object for no orders", () => {
      assert.deepEqual(totalsByCustomer([]), {});
    });

    it("does not change the input", () => {
      const orders = makeOrders();
      totalsByCustomer(orders);
      assert.deepEqual(orders, makeOrders());
    });
  });
});
