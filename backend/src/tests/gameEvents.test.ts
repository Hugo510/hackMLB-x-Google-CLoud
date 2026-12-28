import { beforeEach, expect, jest, test } from "@jest/globals";
import { Timestamp } from "firebase-admin/firestore";
import { firestore } from "../config/database";
import { getGameEvents } from "../models/firestore/gameEventsModel";
import { publishGameEvent } from "../services/publishGameEvents";
import { watchGameEvents } from "../triggers/watchGameEvents";

jest.mock("../config/database", () => ({
  firestore: { collection: jest.fn() },
}));
jest.mock("../config/logger", () => ({ info: jest.fn(), error: jest.fn() }));
jest.mock("../services/publishGameEvents", () => ({
  publishGameEvent: jest.fn(),
}));

const get = jest.fn<() => Promise<unknown>>();
const query = {
  where: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  startAfter: jest.fn().mockReturnThis(),
  get,
  onSnapshot: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();

  jest.mocked(firestore.collection).mockReturnValue(
    query as unknown as ReturnType<typeof firestore.collection>
  );
});

const event = { userId: "fan", gameId: "42", eventType: "home_run" };

test("an empty game has no events or next cursor", async () => {
  get.mockResolvedValueOnce({ empty: true, docs: [] });
  await expect(getGameEvents("42")).resolves.toEqual({ events: [] });
  expect(firestore.collection).toHaveBeenCalledWith("gameEvents");
  expect(query.where).toHaveBeenCalledWith("gameId", "==", "42");
  expect(query.limit).toHaveBeenCalledWith(10);
  expect(query.startAfter).not.toHaveBeenCalled();
});

test("returns document IDs and the timestamp of the last event", async () => {
  const cursor = Timestamp.fromMillis(1000);
  const last = Timestamp.fromMillis(3000);
  const docs = [Timestamp.fromMillis(2000), last].map((timestamp, index) => ({
    id: String(index),
    data: () => ({ ...event, timestamp }),
    get: (field: string) => field === "timestamp" ? timestamp : undefined,
  }));
  get.mockResolvedValueOnce({ empty: false, docs });
  const page = await getGameEvents("42", 2, cursor);
  expect(query.startAfter).toHaveBeenCalledWith(cursor);
  expect(query.limit).toHaveBeenCalledWith(2);
  expect(page.events.map(item => item.id)).toEqual(["0", "1"]);
  expect(page.lastTimestamp).toEqual(last);
});

test("only new documents are published to the game event topic", async () => {
  await watchGameEvents();
  const listener = query.onSnapshot.mock.calls[0][0] as (snapshot: object) => void;
  listener({
    docChanges: () => ["added", "modified", "removed"].map(type => ({
      type,
      doc: { data: () => ({ ...event, type }) },
    })),
  });
  expect(publishGameEvent).toHaveBeenCalledTimes(1);
  expect(publishGameEvent).toHaveBeenCalledWith({ ...event, type: "added" });
});
