# UI Binder / FairyGUI MVVM

## 目录

- `UI/Binder.ts`：基于 Vue 响应式系统的 MVVM 绑定器。
- `UI/UIView.ts`：生成的 UI 类运行时基类，负责 `Create` / `Wrap`。
- `UI/UIEvents.ts`：FairyGUI 事件常量。
- `UI/fairygui.d.ts`：FairyGUI for Godot TypeScript 声明。
- `Godot/UI/GodotFairyBinderHandler.ts`：Godot 端 Binder 处理器。
- `FairyGUIGen/ts/generate.mjs`：FairyGUI XML 项目导出 TypeScript UI 接口文件的生成器。

`Binder.handler` 已经在 `GodotAppComponent` 初始化时设置为 `GodotFairyBinderHandler`。

## Binder

### 常用绑定

```ts
const binder = window.GetBinder();

binder.BindText(textField, () => `分数：${score.value}`);
binder.BindVisible(button, () => isVisible.value);
binder.BindEnabled(button, () => canClick.value);
binder.BindClick(button, () => {
    score.value += 10;
});
```

### 双向文本输入

```ts
binder.BindTextInput(input, () => name.value, (value) => {
    name.value = value;
});
```

### 进度条 / 滑条 / 控制器

```ts
binder.BindProgress(bar, () => hp.value, () => 0, () => maxHp.value);
binder.BindSlider(slider, () => volume.value);
binder.BindController(controller, () => page.value);
```

### 通用属性与事件

```ts
binder.BindPropertyValue(loader, "url", () => iconUrl.value);
binder.BindEvent(button, UIEvent.RIGHTCLICK, () => {
    // 右键
});
```

## 列表与虚拟列表

列表项使用独立的子 Binder，列表被回收或刷新时会自动清理旧绑定。

```ts
binder.BindVirtualList(list, {
    data: () => mails.value,
    itemResource: (index, mail) => mail.fromMe ? "ui://Emoji/chatRight" : "ui://Emoji/chatLeft",
    itemClass: UI_Main.ITEMS.mailList,
    render: (index, item, itemBinder, mail) => {
        item.ctrl_IsRead.selectedIndex = index % 2;
        itemBinder.BindText(item._title, () => mail.title);
    },
    onClickItem: (index, mail, item) => {
        console.log(index, mail.title);
    },
});
```

- `BindList`：普通列表。
- `BindVirtualList`：虚拟列表。
- `BindLoopList`：循环虚拟列表。
- `version`：当数据内容变化但长度不变时，主动触发列表刷新。
- `scrollToBottom`：返回 `true` 时刷新后自动滚动到底部。
- 虚拟列表滚动结束后会自动清理不可见项的 Binder。

## FairyGUI 导出 TypeScript UI 接口

```powershell
node script/Fundation/FairyGUIGen/ts/generate.mjs <FairyGUI项目>/assets
```

默认输出到 `script/GenUI`，可用 `--out` / `--pkg-root` 调整。

每个组件生成一个 TS 文件，包含：

- `Create()`：加载包并创建实例。
- `Wrap(comp)`：包装已有子组件。
- 子对象字段：直接通过 `ui.xxx` 访问。
- 控制器字段：`ctrl_xxx`。
- 过渡字段：`trans_xxx`。
- 列表项类：`UI_XXX.ITEMS.xxx`。
- 子组件如果也有自己的 UI 文件，会自动使用对应类的 `Wrap()` 递归处理。

生成后：

```ts
import { UI_VirtualList_Main } from "./GenUI/VirtualList/Main";

const ui = UI_VirtualList_Main.Create();

ui?.n6.setTitle("按钮");          // 子组件及其原生方法
ui?.n6._title.setText("文本");    // 子组件自己的子对象

ui.GetBinder().BindList(ui.mailList, {
    data: () => mails.value,
    virtual: true,
    itemClass: UI_VirtualList_Main.ITEMS.mailList,
    render: (index, item, binder, mail) => {
        item.ctrl_IsRead.selectedIndex = index % 2;
        binder.BindText(item._title, () => mail.title);
    },
});
```

子对象名与 FairyGUI 内置属性冲突时（如 `title`、`icon`），生成器会加 `_` 前缀，例如 `_title`、`_icon`。

> 生成器读取 FairyGUI 编辑器 XML 工程（`package.xml` + 组件 XML），不直接解析 `.fui` 二进制文件。

## Demo

`UI/UIProject` 是一个可直接用 FairyGUI 编辑器打开的示例工程，包名为 `UIDemo`，包含：

- `Button` / `Toggle`
- `ProgressBar` / `Slider`
- `List` + 虚拟列表示例项 `MailItem`
- 嵌套组件 `Card`
- 文本、文本输入、控制器和过渡动画

发布后运行生成器：

```powershell
node script/Fundation/FairyGUIGen/ts/generate.mjs UI/UIProject/assets
```

发布路径由 `UI/UIProject/settings/Publish.json` 指定，默认输出 `Resources/UI/UIDemo.fui`。

Demo 脚本与场景：

- `script/GameScript/UI/UIDemo.ts`：使用 Binder 完成文本、双向输入、进度条、滑条、控制器、按钮事件和虚拟列表绑定。
- `script/GameScript/UI/UIDemoScene.ts`：继承 `GodotFairyScene`，负责创建 `GRoot` 并显示 Demo。
- `script/GameScript/UI/UIDemoScene.tscn`：完整 Demo 场景，已设置为项目主场景。
- `script/GameScript/UI/UIDemoCardScene.ts`：单独创建 `Card` 组件的场景脚本。
- `script/GameScript/UI/UIDemoCardScene.tscn`：单独使用子组件 UI 的示例场景。
- `script/Fundation/Godot/UI/GodotFairyScene.ts`：可复用的 FairyGUI 场景基类。
- `script/Fundation/Godot/UI/fgui-globals.ts`：GodotJS 运行时 FairyGUI 全局注册。

`project.godot` 已启用 GodotJS 的 camelCase 绑定。发布 `UIDemo.fui` 后即可直接运行项目。`

## TypeScript 编译

根目录 `tsconfig.json` 已配置：

- `script/**/*.ts` 编译到 `.godot/GodotJS`
- `typings/` 提供 `godot` 模块类型
- `gen/godot/**/*.gen.ts` 一并参与编译

```powershell
tsc -p tsconfig.json
```

修改 TS 后重新执行该命令，再运行 Godot。
