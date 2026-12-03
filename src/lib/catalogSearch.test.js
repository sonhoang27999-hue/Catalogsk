import { describe, expect, test } from "bun:test";
import { recentSearches, rememberSearch, searchTextParts } from "./catalogSearch";
describe("public recent search rules", () => {
  test("retains at most five valid unique searches", () => {
    expect(recentSearches(["a", " Toyota ", "toyota", "Camry", "Kia", "Mazda", "Ford", "Honda", null])).toEqual(["Toyota", "Camry", "Kia", "Mazda", "Ford"]);
  });
  test("Enter/selection cannot remember fewer than two characters", () => {
    expect(rememberSearch(["Camry"], " x ")).toEqual(["Camry"]);
    expect(rememberSearch(["Camry", "Toyota"], "toyota")).toEqual(["toyota", "Camry"]);
  });
  test("matches Vietnamese accents and case without altering original text", () => {
    expect(searchTextParts("Đèn CAMRY và đèn", "den").filter(p => p.match).map(p => p.text)).toEqual(["Đèn", "đèn"]);
    expect(searchTextParts("Corolla Cross", "cross")).toEqual([{text:"Corolla ",match:false},{text:"Cross",match:true}]);
  });
});
import { expandSearchTerm } from "./catalogSearch";
describe("vehicle search shorthand", () => {
  test("splits the year and expands letter/digit spellings", () => {
    const terms = expandSearchTerm("cx5 2020");
    expect(terms.years).toEqual(["2020"]);
    expect(terms.names).toEqual(expect.arrayContaining(["cx5", "cx 5", "cx-5"]));
  });
  test("joins separated model codes", () => {
    expect(expandSearchTerm("CX-5").names).toEqual(expect.arrayContaining(["CX-5", "CX5"]));
  });
  test("expands brand shorthand once", () => {
    expect(expandSearchTerm("mec c300").names).toContain("mercedes c300");
  });
  test("year-only and plain queries keep working", () => {
    expect(expandSearchTerm("2018")).toEqual({ names: [], years: ["2018"] });
    expect(expandSearchTerm("camry").names).toEqual(["camry"]);
    expect(expandSearchTerm("  ").names).toEqual([]);
  });
  test("variant count stays bounded", () => {
    expect(expandSearchTerm("mec c300 e200 s450").names.length).toBeLessThanOrEqual(5);
  });
});
