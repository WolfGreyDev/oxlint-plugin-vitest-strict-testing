import { vi } from "vitest";

const sampleName = "sample";

vi.mock("axios", () => ({}));
vi.mock("node:fs", () => ({}));
vi.doMock("stripe", () => ({}));
vi.importMock("react");

vi.mock("./sample.js", () => ({}));
vi.mock(import("./sample.js"), () => ({}));
vi.doMock("./sample.js", () => ({}));
vi.doMock(import("./sample.js"), () => ({}));
vi.importMock("./sample.js");
vi["mock"]("@/components/Button", () => ({}));
vi["doMock"]("~/services/logger", () => ({}));
vi.mock(`./${sampleName}.js`, () => ({}));
vi.mock(".", () => ({}));
vi.mock("src/sample.js", () => ({}));
