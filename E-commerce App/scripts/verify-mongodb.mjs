import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const platformDbName = process.env.PLATFORM_DB_NAME || "platform";

function fail(code) {
  console.error(JSON.stringify({ result: "failed", stage, error: code }));
  process.exitCode = 1;
}


function isPlaceholder(value) {
  return /<db_username>|<db_password>|<username>|<password>|<cluster>|mongodb:\/\/USER:|mongodb\+srv:\/\/USER:|:PASSWORD@|YOUR_PASSWORD|YOUR_USERNAME|replace-me/i.test(value);
}


let stage = "configuration";
let client;
let temporaryDbName;
let temporaryDatabaseCreated = false;
let failed = false;

if (!uri) {
  fail("MONGODB_URI_MISSING");
} else if (isPlaceholder(uri)) {
  fail("MONGODB_URI_IS_PLACEHOLDER");
} else {
  try {
    stage = "connect";
    client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
    await client.connect();

    stage = "platform_ping";
    await client.db(platformDbName).command({ ping: 1 });
    console.log(JSON.stringify({ result: "ok", stage, database: platformDbName }));

    stage = "tenant_database_provisioning";
    temporaryDbName = `t_verify_${randomUUID().replaceAll("-", "").slice(0, 20)}`;
    const tenantDb = client.db(temporaryDbName);
    await tenantDb.collection("_verification").insertOne({
      check: "tenant database write",
      createdAt: new Date(),
    });
    temporaryDatabaseCreated = true;

    await tenantDb.collection("settings").insertOne({
      tenantId: temporaryDbName.slice(2),
      name: "Temporary verification tenant",
      createdAt: new Date(),
    });
    await tenantDb.collection("staff").createIndex(
      { tenantId: 1, email: 1 },
      { unique: true },
    );
    await tenantDb.collection("products").createIndex({ active: 1, createdAt: -1 });
    await tenantDb.collection("orders").createIndex({ tenantId: 1, createdAt: -1 });
    await tenantDb.collection("customers").createIndex(
      { tenantId: 1, email: 1 },
      { unique: true },
    );
    const settings = await tenantDb.collection("settings").findOne({
      tenantId: temporaryDbName.slice(2),
    });
    if (!settings) throw new Error("TENANT_SETTINGS_READBACK_FAILED");

    console.log(JSON.stringify({
      result: "ok",
      stage,
      database: "temporary tenant write/read/indexes succeeded",
    }));
  } catch (error) {
    failed = true;
    const message = error instanceof Error ? error.message : "";
    console.error("MongoDB error details:", {
  name: error?.name,
  code: error?.code,
  codeName: error?.codeName,
  message: error?.message,
});
    const errorCode =
      message === "TENANT_SETTINGS_READBACK_FAILED"
        ? message
        : error?.code === 18
          ? "MONGODB_AUTHENTICATION_FAILED"
          : /ENOTFOUND|EAI_AGAIN|ENODATA/i.test(message)
            ? "MONGODB_DNS_LOOKUP_FAILED"
            : /ETIMEDOUT|ECONNREFUSED|network/i.test(message)
              ? "MONGODB_NETWORK_UNREACHABLE"
              : error instanceof Error
                ? error.name
                : "UNKNOWN_MONGODB_ERROR";
    fail(errorCode);
  } finally {
    if (client && temporaryDatabaseCreated && temporaryDbName) {
      try {
        await client.db(temporaryDbName).dropDatabase();
        console.log(JSON.stringify({
          result: "ok",
          stage: "cleanup",
          database: "temporary tenant database removed",
        }));
      } catch {
        failed = true;
        console.error(JSON.stringify({
          result: "failed",
          stage: "cleanup",
          error: "TEMPORARY_DATABASE_CLEANUP_FAILED",
        }));
      }
    }
    await client?.close().catch(() => undefined);
  }
}

if (failed || process.exitCode) process.exitCode = 1;
