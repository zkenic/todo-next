import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TodoApp from "@/components/TodoApp";

// localStorage のモック
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    clear: () => {
      store = {};
    },
  };
})();
Object.defineProperty(window, "localStorage", { value: localStorageMock });

describe("TodoApp", () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  // -----------------------------------------------------------------------
  // 初期表示
  // -----------------------------------------------------------------------
  describe("初期表示", () => {
    it("タイトル「ToDo」が表示される", () => {
      render(<TodoApp />);
      expect(screen.getByRole("heading", { name: "ToDo" })).toBeInTheDocument();
    });

    it("タスクが0件のとき「タスクがありません」と表示される", () => {
      render(<TodoApp />);
      expect(screen.getByText("タスクがありません")).toBeInTheDocument();
    });

    it("残り件数が「残り 0 件」と表示される", () => {
      render(<TodoApp />);
      expect(screen.getByText("残り 0 件")).toBeInTheDocument();
    });

    it("フィルターボタン（すべて／未完了／完了）が表示される", () => {
      render(<TodoApp />);
      expect(screen.getByRole("button", { name: "すべて" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "未完了" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "完了" })).toBeInTheDocument();
    });

    it("localStorageに保存済みのタスクを読み込んで表示する", () => {
      localStorageMock.setItem(
        "todos-next-v1",
        JSON.stringify([{ id: 1, text: "保存済みタスク", done: false }])
      );
      render(<TodoApp />);
      expect(screen.getByText("保存済みタスク")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // タスクの追加
  // -----------------------------------------------------------------------
  describe("タスクの追加", () => {
    it("+ボタンをクリックするとタスクが追加される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "買い物");
      await user.click(screen.getByRole("button", { name: "+" }));
      expect(screen.getByText("買い物")).toBeInTheDocument();
    });

    it("Enterキーを押すとタスクが追加される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "掃除{Enter}");
      expect(screen.getByText("掃除")).toBeInTheDocument();
    });

    it("タスク追加後に入力フィールドが空になる", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      const input = screen.getByPlaceholderText("新しいタスクを入力...");
      await user.type(input, "洗濯{Enter}");
      expect(input).toHaveValue("");
    });

    it("空文字ではタスクが追加されない", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.click(screen.getByRole("button", { name: "+" }));
      expect(screen.getByText("タスクがありません")).toBeInTheDocument();
    });

    it("空白のみの入力ではタスクが追加されない", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "   {Enter}");
      expect(screen.getByText("タスクがありません")).toBeInTheDocument();
    });

    it("タスク追加時にlocalStorageへ保存される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "保存テスト{Enter}");
      const saved = JSON.parse(localStorageMock.getItem("todos-next-v1") ?? "[]");
      expect(saved).toHaveLength(1);
      expect(saved[0].text).toBe("保存テスト");
    });
  });

  // -----------------------------------------------------------------------
  // タスクの完了/未完了
  // -----------------------------------------------------------------------
  describe("タスクの完了/未完了切り替え", () => {
    it("チェックボタンをクリックするとタスクが完了になる", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "運動{Enter}");
      const listItem = screen.getByText("運動").closest("li")!;
      await user.click(listItem.querySelector("button")!);
      expect(screen.getByText("運動")).toHaveClass("line-through");
    });

    it("完了済みのタスクを再度クリックすると未完了に戻る", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "読書{Enter}");
      const listItem = screen.getByText("読書").closest("li")!;
      const checkBtn = listItem.querySelector("button")!;
      await user.click(checkBtn); // 完了
      await user.click(checkBtn); // 未完了に戻す
      expect(screen.getByText("読書")).not.toHaveClass("line-through");
    });
  });

  // -----------------------------------------------------------------------
  // 残り件数
  // -----------------------------------------------------------------------
  describe("残り件数", () => {
    it("未完了タスクの件数が正しく表示される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "タスク1{Enter}");
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "タスク2{Enter}");
      expect(screen.getByText("残り 2 件")).toBeInTheDocument();
    });

    it("タスクを完了にすると残り件数が減る", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "タスクA{Enter}");
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "タスクB{Enter}");
      const listItem = screen.getByText("タスクA").closest("li")!;
      await user.click(listItem.querySelector("button")!);
      expect(screen.getByText("残り 1 件")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // タスクの削除
  // -----------------------------------------------------------------------
  describe("タスクの削除", () => {
    it("✕ボタンをクリックするとタスクが削除される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "削除対象{Enter}");
      const listItem = screen.getByText("削除対象").closest("li")!;
      await user.click(listItem.querySelector("button:last-child")!);
      expect(screen.queryByText("削除対象")).not.toBeInTheDocument();
    });

    it("他のタスクは削除されない", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "残すタスク{Enter}");
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "消すタスク{Enter}");
      const listItem = screen.getByText("消すタスク").closest("li")!;
      await user.click(listItem.querySelector("button:last-child")!);
      expect(screen.getByText("残すタスク")).toBeInTheDocument();
      expect(screen.queryByText("消すタスク")).not.toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // タスクの編集
  // -----------------------------------------------------------------------
  describe("タスクの編集", () => {
    it("テキストをダブルクリックすると編集モードになる", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "編集前{Enter}");
      await user.dblClick(screen.getByText("編集前"));
      expect(screen.getByDisplayValue("編集前")).toBeInTheDocument();
    });

    it("Enterキーで編集内容が確定される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "旧テキスト{Enter}");
      await user.dblClick(screen.getByText("旧テキスト"));
      const editInput = screen.getByDisplayValue("旧テキスト");
      await user.clear(editInput);
      await user.type(editInput, "新テキスト{Enter}");
      expect(screen.getByText("新テキスト")).toBeInTheDocument();
      expect(screen.queryByText("旧テキスト")).not.toBeInTheDocument();
    });

    it("Escapeキーで編集がキャンセルされ元のテキストが残る", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "キャンセル前{Enter}");
      await user.dblClick(screen.getByText("キャンセル前"));
      const editInput = screen.getByDisplayValue("キャンセル前");
      await user.clear(editInput);
      await user.type(editInput, "途中入力{Escape}");
      expect(screen.getByText("キャンセル前")).toBeInTheDocument();
    });

    it("空文字で確定しようとしても元のテキストが変わらない", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "消えないはず{Enter}");
      await user.dblClick(screen.getByText("消えないはず"));
      const editInput = screen.getByDisplayValue("消えないはず");
      await user.clear(editInput);
      await user.type(editInput, "{Enter}");
      expect(screen.getByText("消えないはず")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // フィルター
  // -----------------------------------------------------------------------
  describe("フィルター", () => {
    const setup = async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "未完了タスク{Enter}");
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "完了タスク{Enter}");
      const listItem = screen.getByText("完了タスク").closest("li")!;
      await user.click(listItem.querySelector("button")!);
      return user;
    };

    it("「未完了」フィルターで未完了タスクのみ表示される", async () => {
      const user = await setup();
      await user.click(screen.getByRole("button", { name: "未完了" }));
      expect(screen.getByText("未完了タスク")).toBeInTheDocument();
      expect(screen.queryByText("完了タスク")).not.toBeInTheDocument();
    });

    it("「完了」フィルターで完了タスクのみ表示される", async () => {
      const user = await setup();
      await user.click(screen.getByRole("button", { name: "完了" }));
      expect(screen.getByText("完了タスク")).toBeInTheDocument();
      expect(screen.queryByText("未完了タスク")).not.toBeInTheDocument();
    });

    it("「すべて」フィルターで全タスクが表示される", async () => {
      const user = await setup();
      await user.click(screen.getByRole("button", { name: "未完了" }));
      await user.click(screen.getByRole("button", { name: "すべて" }));
      expect(screen.getByText("未完了タスク")).toBeInTheDocument();
      expect(screen.getByText("完了タスク")).toBeInTheDocument();
    });
  });

  // -----------------------------------------------------------------------
  // 完了済みを削除
  // -----------------------------------------------------------------------
  describe("完了済みを削除", () => {
    it("「完了済みを削除」ボタンで完了タスクのみ削除される", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "残るタスク{Enter}");
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "消えるタスク{Enter}");
      const listItem = screen.getByText("消えるタスク").closest("li")!;
      await user.click(listItem.querySelector("button")!);
      await user.click(screen.getByRole("button", { name: "完了済みを削除" }));
      expect(screen.getByText("残るタスク")).toBeInTheDocument();
      expect(screen.queryByText("消えるタスク")).not.toBeInTheDocument();
    });

    it("完了タスクが0件のとき「完了済みを削除」を押しても未完了タスクは残る", async () => {
      const user = userEvent.setup();
      render(<TodoApp />);
      await user.type(screen.getByPlaceholderText("新しいタスクを入力..."), "未完了のみ{Enter}");
      await user.click(screen.getByRole("button", { name: "完了済みを削除" }));
      expect(screen.getByText("未完了のみ")).toBeInTheDocument();
    });
  });
});
