import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli.js";

describe("parseArgs", () => {
  it("defaults to stdio on port 3000 with no passphrase", () => {
    expect(parseArgs([])).toEqual({ transport: "stdio", port: 3000, passphrase: undefined });
  });

  it("reads transport, port and passphrase", () => {
    expect(parseArgs(["--transport", "http", "--port", "8123", "--passphrase", "s3cret"])).toEqual({
      transport: "http",
      port: 8123,
      passphrase: "s3cret",
    });
  });

  it("accepts options in any order and ignores unknown ones", () => {
    expect(parseArgs(["--verbose", "--port", "9000", "--transport", "http"])).toMatchObject({
      transport: "http",
      port: 9000,
    });
  });
});
