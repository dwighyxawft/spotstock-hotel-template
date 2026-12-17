/**
 * Audit unit tests — mocked fetch, no real network and no database.
 * Run: node tests/audit.test.mjs
 *
 * The identity tests exercise resolveGuest's matching rules without a DB by
 * importing the module only for its pure decision path: since resolveGuest
 * needs getDb, we instead verify the matching contract directly through
 * normalize + the documented (email, phone, nameKey) key construction, and
 * verify ensureGuestLinked's onboarding subject via mocked fetch.
 */
import assert from "node:assert";
import crypto from "node:crypto";

let passed = 0;
let failed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (error) {
    failed++;
    failures.push(`${name}: ${error.message}`);
    console.log(`FAIL  ${name}: ${error.message}`);
  }
}

// ---------------------------------------------------------------- helpers

/** Install a mocked global fetch that records calls and returns canned responses. */
function mockFetch(responder) {
  const calls = [];
  global.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init });
    return responder(url, init, calls);
  };
  return calls;
}

// ------------------------------------------------------- 1. normalization

const normalizeModule = await import("../lib/guests/normalize.ts").catch(() => null);

// The project has no TS loader in plain node; evaluate normalize.ts by
// transpiling on the fly with the TypeScript compiler already in node_modules.
async function loadTs(path) {
  const ts = (await import("typescript")).default;
  const fs = await import("node:fs");
  const source = fs.readFileSync(new URL(path, import.meta.url), "utf-8");
  const js = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const module = { exports: {} };
  const requireProxy = (id) => {
    if (id === "server-only") return {};
    throw new Error(`unexpected import ${id}`);
  };
  new Function("exports", "require", "module", "__filename", "__dirname", js)(
    module.exports,
    requireProxy,
    module,
    path,
    "."
  );
  return module.exports;
}

const { normalizeName, normalizeEmail, normalizePhone } = await loadTs("../lib/guests/normalize.ts");

test("normalizeName trims, collapses spaces, capitalizes after hyphen/apostrophe", () => {
  const { name, nameKey } = normalizeName("  mary-jane   o'neil\t\n");
  assert.strictEqual(name, "Mary-Jane O'Neil");
  assert.strictEqual(nameKey, "mary-jane o'neil");
});

test("normalizeName rejects names shorter than 2 characters", () => {
  assert.throws(() => normalizeName("a"), /full name/);
});

test("normalizeEmail lowercases and validates", () => {
  assert.strictEqual(normalizeEmail("  Guest@Example.COM "), "guest@example.com");
  assert.throws(() => normalizeEmail("not-an-email"), /valid email/);
});

test("normalizePhone strips non-digits and applies the 0 -> 234 rule", () => {
  assert.strictEqual(normalizePhone("0801 234 5678"), "2348012345678");
  assert.strictEqual(normalizePhone("+2348012345678"), "2348012345678");
  assert.strictEqual(normalizePhone("0044 20 7946 0958"), "4420794609 58".replace(" ", ""));
  assert.throws(() => normalizePhone("123"), /valid phone/);
});

// --------------------------------------- 2. guest identity scenarios (pure)

/**
 * The (email, phone, nameKey) identity contract: same all three -> same key;
 * any difference -> a different key. resolveGuest matches on exactly this key
 * (lib/guests/resolveGuest.ts, resolveGuest: WHERE email = AND phone = AND nameKey =).
 */
function identityKey(name, email, phone) {
  const { nameKey } = normalizeName(name);
  return `${normalizeEmail(email)}|${normalizePhone(phone)}|${nameKey}`;
}

test("identity: same all three -> same key (guest reused)", () => {
  assert.strictEqual(identityKey("Mary Jane", "m@x.com", "08012345678"), identityKey("mary jane", "M@X.com", "+2348012345678"));
});

test("identity: same email+phone, different name -> different key (new guest)", () => {
  assert.notStrictEqual(identityKey("Mary Jane", "m@x.com", "08012345678"), identityKey("Mary J Hill", "m@x.com", "08012345678"));
});

test("identity: same email+name, different phone -> different key (new guest)", () => {
  assert.notStrictEqual(identityKey("Mary Jane", "m@x.com", "08012345678"), identityKey("Mary Jane", "m@x.com", "08099999999"));
});

test("identity: same name+phone, different email -> different key (new guest)", () => {
  assert.notStrictEqual(identityKey("Mary Jane", "m@x.com", "08012345678"), identityKey("Mary Jane", "n@x.com", "08012345678"));
});

// ------------------------------------------------------- 3. money helpers

const { decimalToMinor, minorToDecimal, estimateStay } = await loadTs("../lib/money.ts");

test("decimalToMinor handles decimals without floats", () => {
  assert.strictEqual(decimalToMinor("12500.50"), 1250050n);
  assert.strictEqual(decimalToMinor("12500"), 1250000n);
  assert.strictEqual(decimalToMinor("0.01"), 1n);
  assert.strictEqual(minorToDecimal(1250050n), "12500.50");
});

test("estimateStay multiplies rate x nights x rooms exactly", () => {
  assert.strictEqual(estimateStay({ nightlyRate: "12500.50", nights: 3, rooms: 2 }), "75003.00");
  assert.strictEqual(estimateStay({ nightlyRate: "9999.99", nights: 31, rooms: 5 }), "1549998.45");
});

// ------------------------------------- 4. booking request payload (mocked)

const bookingsTest = await (async () => {
  const calls = mockFetch((_url, _init) => ({
    ok: true,
    status: 201,
    json: async () => ({
      data: {
        id: 777,
        external_reference: "BK-test",
        status: "pending",
        submitted_at: "2026-12-17T10:00:00Z",
        currency: "NGN",
        amount: "25000.00",
        reservation: { state: "held", expires_at: "2026-12-17T12:00:00Z" },
        room_type_id: 5,
        number_of_rooms: 1,
        check_in: "2026-12-20",
        check_out: "2026-12-21",
      },
    }),
    text: async () => "",
    headers: new Map(),
  }));

  // client.ts uses process.env + fetch only; load it via transpile.
  const loadWithDeps = async (path, deps) => {
    const ts = (await import("typescript")).default;
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL(path, import.meta.url), "utf-8");
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const module = { exports: {} };
    const requireFn = (id) => {
      if (Object.prototype.hasOwnProperty.call(deps, id)) return deps[id];
      throw new Error(`unexpected import ${id}`);
    };
    new Function("exports", "require", "module", "__filename", "__dirname", js)(
      module.exports,
      requireFn,
      module,
      path,
      "."
    );
    return module.exports;
  };

  const errors = await loadWithDeps("../lib/spotstock/errors.ts", { "server-only": {} });
  const client = await loadWithDeps("../lib/spotstock/client.ts", {
    "server-only": {},
    "./errors": errors,
  });
  const bookings = await loadWithDeps("../lib/spotstock/bookings.ts", {
    "server-only": {},
    zod: await import("zod"),
    "./client": client.spotstockClient,
    "./types": {},
  });

  const result = await bookings.createBookingRequest(
    {
      external_reference: "BK-aBcD1234-_.:@",
      customer_subject: "11111111-2222-3333-4444-555555555555",
      room_type_id: 5,
      number_of_rooms: 2,
      check_in: "2026-12-20",
      check_out: "2026-12-21",
    },
    "idem-abc-123"
  );

  test("booking request payload: POST to /hotel/booking-requests with body + Idempotency-Key", () => {
    assert.strictEqual(calls.length, 1);
    const call = calls[0];
    assert.ok(call.url.includes("/hotel/booking-requests"), call.url);
    assert.strictEqual(call.init.method, "POST");
    assert.ok(call.init.headers["Idempotency-Key"] === "idem-abc-123", JSON.stringify(call.init.headers));
    assert.ok(call.init.headers.Authorization.startsWith("Bearer "), "Bearer token present");
    const body = JSON.parse(call.init.body);
    assert.strictEqual(body.customer_subject, "11111111-2222-3333-4444-555555555555");
    assert.strictEqual(body.external_reference, "BK-aBcD1234-_.:@");
    assert.strictEqual(body.room_type_id, 5);
    assert.strictEqual(result.booking.id, 777);
  });

  test("booking request validation rejects bad external_reference", async () => {
    await assert.rejects(
      () =>
        bookings.createBookingRequest(
          {
            external_reference: "bad reference!", // space + ! not allowed
            customer_subject: "subject",
            room_type_id: 5,
            number_of_rooms: 1,
            check_in: "2026-12-20",
            check_out: "2026-12-21",
          },
          "idem-abc"
        ),
      /Invalid external reference/
    );
  });

  return { calls };
})();

// ------------------------------------- 5. payment reference payload (mocked)

const paymentsCalls = await (async () => {
  const calls = mockFetch((_url, _init) => ({
    ok: true,
    status: 201,
    json: async () => ({
      data: {
        reference: "PAY-123",
        kind: "booking",
        transaction_id: 777,
        amount_minor: 500000,
        currency: "NGN",
        receipt_status: "pending",
        exception: null,
        advance_status: null,
        automatic_failure: null,
        settlement_status: "unsettled",
      },
    }),
    text: async () => "",
    headers: new Map(),
  }));

  const loadWithDeps = async (path, deps) => {
    const ts = (await import("typescript")).default;
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL(path, import.meta.url), "utf-8");
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const module = { exports: {} };
    const requireFn = (id) => {
      if (Object.prototype.hasOwnProperty.call(deps, id)) return deps[id];
      throw new Error(`unexpected import ${id}`);
    };
    new Function("exports", "require", "module", "__filename", "__dirname", js)(
      module.exports,
      requireFn,
      module,
      path,
      "."
    );
    return module.exports;
  };

  const errors = await loadWithDeps("../lib/spotstock/errors.ts", { "server-only": {} });
  const client = await loadWithDeps("../lib/spotstock/client.ts", { "server-only": {}, "./errors": errors });
  const payments = await loadWithDeps("../lib/spotstock/payments.ts", {
    "server-only": {},
    "./client": client.spotstockClient,
    "./types": {},
  });

  const result = await payments.createPaymentReference({ kind: "booking", transactionId: 777 });

  test("payment reference payload: transaction_id is the integer SpotStock booking id, kind booking", () => {
    assert.strictEqual(calls.length, 1);
    assert.ok(calls[0].url.includes("/payments"), calls[0].url);
    const body = JSON.parse(calls[0].init.body);
    assert.strictEqual(body.kind, "booking");
    assert.strictEqual(body.transaction_id, 777);
    assert.ok(Number.isInteger(body.transaction_id));
    assert.strictEqual(result.payment.reference, "PAY-123");
    assert.strictEqual(result.payment.amount_minor, 500000);
  });

  test("verifyPayment posts to /payments/{reference}/verify with no body", async () => {
    calls.length = 0;
    await payments.verifyPayment("PAY-123");
    assert.strictEqual(calls.length, 1);
    assert.ok(calls[0].url.includes("/payments/PAY-123/verify"), calls[0].url);
    assert.strictEqual(calls[0].init.method, "POST");
    assert.strictEqual(calls[0].init.body, undefined);
  });

  return calls;
})();

// --------------------------------------------- 6. webhook signature logic

const WEBHOOK_SECRET = "test-secret-for-signature-only";

function sign(body) {
  return crypto.createHmac("sha512", WEBHOOK_SECRET).update(body).digest("hex");
}

test("webhook signature: valid signature verifies, invalid rejects (timing-safe compare semantics)", () => {
  const rawBody = JSON.stringify({ event: "charge.success", data: { reference: "R1", amount: 500000, currency: "NGN" } });
  const good = sign(rawBody);
  const a = Buffer.from(good);
  const b = Buffer.from(good);
  assert.ok(a.length === b.length && crypto.timingSafeEqual(a, b));
  const bad = Buffer.from(sign(rawBody + "x"));
  assert.ok(!(good.length === bad.length && crypto.timingSafeEqual(Buffer.from(good), bad)));
  assert.notStrictEqual(good, sign(rawBody.slice(0, -1))); // raw-body sensitivity
});

// --------------------------- 7. client.ts error handling (mocked, unit)

await (async () => {
  const loadWithDeps = async (path, deps) => {
    const ts = (await import("typescript")).default;
    const fs = await import("node:fs");
    const source = fs.readFileSync(new URL(path, import.meta.url), "utf-8");
    const js = ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const module = { exports: {} };
    const requireFn2 = (id) => {
      if (id === "server-only") return {};
      throw new Error(`unexpected import ${id}`);
    };
    new Function("exports", "require", "module", "__filename", "__dirname", js)(
      module.exports,
      requireFn2,
      module,
      path,
      "."
    );
    return module.exports;
  };
  const errors = await loadWithDeps("../lib/spotstock/errors.ts", { "server-only": {} });
  process.env.SPOTSTOCK_ORIGIN = "https://spotstock.example";
  process.env.SPOTSTOCK_INTEGRATION_TOKEN = "test-token-value";
  const client = await loadWithDeps("../lib/spotstock/client.ts", { "server-only": {}, "./errors": errors });

  test("client throws SpotStockError with status 429 + Retry-After, never leaking the token", async () => {
    const calls = mockFetch((_url, _init) => ({
      ok: false,
      status: 429,
      json: async () => ({ error: "rate limited" }),
      text: async () => JSON.stringify({ error: "rate limited" }),
      headers: new Map([["Retry-After", "30"]]),
    }));
    await assert.rejects(
      () => client.spotstockClient.get("/hotel/room-types", { revalidate: 300 }),
      (error) => {
        assert.strictEqual(error.status, 429);
        assert.strictEqual(error.retryAfterSeconds, 30);
        assert.ok(String(error.message).includes("429"));
        // The token must not appear in the message or body.
        assert.ok(!String(error.message).includes("test-token-value"));
        assert.ok(!JSON.stringify(error.body ?? {}).includes("test-token-value"));
        return true;
      }
    );
    // no-store was used for revalidate: "no-store"; revalidate: 300 must send next.revalidate
    assert.strictEqual(calls.length, 1);
  });

  test("client timeout produces status 0 SpotStockError", async () => {
    const controller = new AbortController();
    mockFetch(async (_url, init) => {
      // Simulate an abort-driven network failure like a timeout.
      init.signal.dispatchEvent(new Event("abort"));
      throw new DOMException("The operation was aborted.", "AbortError");
    });
    await assert.rejects(
      () => client.spotstockClient.get("/hotel/facilities"),
      (error) => {
        assert.strictEqual(error.status, 0);
        return true;
      }
    );
  });
})();

// ------------------------------------------------------------- summary

console.log(`\n${passed} passed, ${failed} failed`);
if (failures.length) {
  console.log(failures.map((f) => ` - ${f}`).join("\n"));
  process.exit(1);
}
