import { MongoClient } from "mongodb";
import { getEnv } from "@/lib/env";

declare global {
  var mongoClientPromise: Promise<MongoClient> | undefined;
}

export function getMongoClient(): Promise<MongoClient> {
  if (!global.mongoClientPromise) {
    const client = new MongoClient(getEnv().MONGODB_URI);
    const connection = client.connect();
    const cachedConnection = connection.catch(async (error: unknown) => {
      await client.close().catch(() => undefined);
      if (global.mongoClientPromise === cachedConnection) {
        global.mongoClientPromise = undefined;
      }
      throw error;
    });
    global.mongoClientPromise = cachedConnection;
  }
  return global.mongoClientPromise;
}
