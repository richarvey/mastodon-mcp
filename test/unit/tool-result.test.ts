import { describe, expect, it } from "vitest";
import { errorResult, jsonResult, run, textResult } from "../../src/lib/tool-result.js";

describe("tool results", () => {
  it("wraps text", () => {
    expect(textResult("hi")).toEqual({ content: [{ type: "text", text: "hi" }] });
  });

  it("pretty-prints JSON", () => {
    expect(jsonResult({ a: [1] }).content[0].text).toBe('{\n  "a": [\n    1\n  ]\n}');
  });

  it("marks errors and includes the message", () => {
    expect(errorResult(new Error("boom"))).toEqual({
      content: [{ type: "text", text: "Error: boom" }],
      isError: true,
    });
    expect(errorResult("plain").content[0].text).toBe("Error: plain");
  });

  it("run returns strings as text and other values as JSON", async () => {
    expect((await run(async () => "done")).content[0].text).toBe("done");
    expect((await run(async () => ({ n: 1 }))).content[0].text).toBe('{\n  "n": 1\n}');
  });

  it("run converts thrown errors into error results instead of throwing", async () => {
    const result = await run(async () => {
      throw new Error("nope");
    });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe("Error: nope");
  });
});
