import {
  commandOf,
  localeFromLanguage,
  parseTelegramUpdate,
  splitTelegramText,
  startAppPath,
  text,
} from "@yuristim/bot";
import { describe, expect, it } from "vitest";

describe("Telegram bot contracts", () => {
  it("accepts only private human-user updates", () => {
    expect(
      parseTelegramUpdate({
        update_id: 100,
        message: {
          message_id: 1,
          chat: { id: 9001, type: "private" },
          from: { id: 9001, first_name: "User", language_code: "ru" },
          text: "/start",
        },
      }),
    ).toMatchObject({ type: "message", updateId: 100, chatId: "9001" });
    expect(
      parseTelegramUpdate({
        update_id: 101,
        message: {
          message_id: 2,
          chat: { id: -100, type: "group" },
          from: { id: 9001, first_name: "User" },
          text: "/start",
        },
      }),
    ).toBeNull();
  });

  it("normalizes commands, locales and approved startapp routes", () => {
    expect(commandOf("/new@YuristimBot Pro")).toEqual({ command: "new", argument: "Pro" });
    expect(localeFromLanguage("ru-RU")).toBe("ru");
    expect(localeFromLanguage("de")).toBe("uz");
    expect(startAppPath("research")).toBe("/research");
    expect(startAppPath("unknown")).toBe("/");
    expect(text("en", "modelChanged", { model: "Pro" })).toContain("Pro");
  });

  it("splits long Telegram messages below the safe limit", () => {
    const chunks = splitTelegramText(`${"a ".repeat(2_500)}tail`);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((chunk) => chunk.length <= 4_000)).toBe(true);
    expect(chunks.join(" ").replace(/\s+/gu, " ").trim()).toBe(
      `${"a ".repeat(2_500)}tail`.replace(/\s+/gu, " ").trim(),
    );
  });
});
