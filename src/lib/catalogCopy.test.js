import { describe, expect, test } from "bun:test";
import {
  categoryHeading,
  categorySearchPlaceholder,
  categoryTitle,
  dealerPasswordProblem,
  fullSeriesName,
  isBrandCategory,
  seriesDescription,
  seriesTitle,
} from "./catalogCopy";
import { isDefaultModel, modelTitle } from "../data/catalog.repository";

describe("danh mục hãng xe và danh mục chung", () => {
  test("Dùng chung mọi xe và Khác không phải hãng", () => {
    expect(isBrandCategory("toyota")).toBe(true);
    expect(isBrandCategory("dung-chung-moi-xe")).toBe(false);
    expect(isBrandCategory("khac")).toBe(false);
  });

  test("tiêu đề trang không còn 'Đời xe Dùng chung mọi xe'", () => {
    expect(categoryHeading("toyota", "Toyota")).toBe("Dòng xe Toyota");
    expect(categoryHeading("dung-chung-moi-xe", "Dùng chung mọi xe")).toBe("Dùng chung mọi xe");
    expect(categorySearchPlaceholder("khac", "Khác")).toBe("Tìm bộ đèn…");
    expect(categoryTitle("toyota", "Toyota")).toBe(
      "LED nội thất Toyota – báo giá theo dòng xe | SK Ambient Light",
    );
  });
});

describe("tiêu đề trang dòng xe", () => {
  test("thêm tên hãng khi tên dòng xe chưa có", () => {
    expect(fullSeriesName("toyota", "Toyota", "Camry 2019-2024")).toBe("Toyota Camry 2019-2024");
    expect(fullSeriesName("lexus", "Lexus", "Lexus ES")).toBe("Lexus ES");
    expect(fullSeriesName("dung-chung-moi-xe", "Dùng chung mọi xe", "S2Pro")).toBe("S2Pro");
    expect(seriesTitle("toyota", "Toyota", "Camry 19-24")).toBe(
      "LED nội thất Toyota Camry 19-24 – báo giá | SK Ambient Light",
    );
  });

  test("mô tả có tên hãng, VAT, công lắp, bảo hành", () => {
    const d = seriesDescription("toyota", "Toyota", "Camry 25");
    expect(d).toContain("Toyota Camry 25");
    expect(d).toContain("công lắp");
    expect(d).toContain("bảo hành 24 tháng");
  });
});

describe("mật khẩu đăng ký đại lý", () => {
  test("bắt buộc ít nhất 8 ký tự", () => {
    expect(dealerPasswordProblem("daily01", "")).not.toBe(null);
    expect(dealerPasswordProblem("daily01", "1234567")).not.toBe(null);
    expect(dealerPasswordProblem("daily01", "12345678")).toBe(null);
  });

  test("không được trùng tên đăng nhập", () => {
    expect(dealerPasswordProblem("dailyhanoi", "dailyhanoi")).toBe(
      "Mật khẩu phải khác tên đăng nhập.",
    );
    expect(dealerPasswordProblem("dailyhanoi", "DailyHanoi")).not.toBe(null);
  });
});

describe("tên năm sản xuất trong kết quả tìm", () => {
  test("không hiện đuôi '· —' khi năm để trống", () => {
    expect(modelTitle("Camry 19-24", "—")).toBe("Camry 19-24");
    expect(modelTitle("Camry 19-24", "")).toBe("Camry 19-24");
    expect(modelTitle("Camry", "2019-2024")).toBe("Camry · 2019-2024");
    expect(modelTitle("Camry 2019-2024", "2019-2024")).toBe("Camry 2019-2024");
    expect(isDefaultModel("—")).toBe(true);
    expect(isDefaultModel("")).toBe(true);
    expect(isDefaultModel(null)).toBe(true);
    expect(isDefaultModel("2019-2024")).toBe(false);
  });
});
